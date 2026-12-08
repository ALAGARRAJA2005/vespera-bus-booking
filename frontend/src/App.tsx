import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bus,
  Check,
  Compass,
  Eye,
  Gauge,
  Lamp,
  Lightbulb,
  MapPin,
  Navigation,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Radio,
  RotateCcw,
  Sun,
  Ticket,
} from 'lucide-react';
import {
  cancelBookingByPnr,
  clearBookingsApi,
  createBooking,
  fetchBookings,
  fetchBusBookedSeats,
  fetchBuses,
  fetchDistricts,
} from './api/client';
import { BusScene3D, ViewMode } from './components/BusScene3D';
import { PaymentStep } from './components/PaymentStep';
import { RedBusDeckPanel } from './components/RedBusDeckPanel';
import { SearchStep } from './components/SearchStep';
import { BookingsListModal, TicketModal } from './components/TicketModal';
import {
  BookingRecord,
  BUS_ROUTES,
  BusRoute,
  CABIN_META,
  CabinId,
  CityInfo,
  createBusSeats,
  generateDynamicBuses,
  TAMIL_NADU_CITIES,
} from './data/busData';
import { BusLightSettings } from './three/buildBusScene';

type AppStep = 'search' | 'seats' | 'payment';

export function App() {
  const [step, setStep] = useState<AppStep>('search');

  const [districts, setDistricts] = useState<CityInfo[]>(TAMIL_NADU_CITIES);
  const [searchParams, setSearchParams] = useState({
    originCode: 'MAA',
    destCode: 'IXM',
    travelDateISO: '2026-12-08',
    passengerCount: 1,
  });

  const [buses, setBuses] = useState<BusRoute[]>(BUS_ROUTES);
  const [loadingBuses, setLoadingBuses] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<BusRoute>(BUS_ROUTES[0]);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [bookedSeatsByBus, setBookedSeatsByBus] = useState<Record<string, string[]>>({});
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('overview');
  const [activeCabin, setActiveCabin] = useState<CabinId | null>(null);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [focusedSeatId, setFocusedSeatId] = useState<string | null>(null);
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);

  const [showSideDetails, setShowSideDetails] = useState(true);
  const [stopTab, setStopTab] = useState<'boarding' | 'dropping'>('boarding');
  const [liveSpeedOffset, setLiveSpeedOffset] = useState(0);
  const [lightSettings, setLightSettings] = useState<BusLightSettings>({
    headlights: true,
    exteriorMarkers: true,
    cabinMood: true,
  });

  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [showBookingsList, setShowBookingsList] = useState(false);

  const refreshBookingsFromServer = useCallback(async () => {
    const data = await fetchBookings();
    setBookings(data.bookings);
    setBookedSeatsByBus(data.bookedSeatsByBus);
  }, []);

  useEffect(() => {
    fetchDistricts().then(setDistricts);
    refreshBookingsFromServer();
  }, [refreshBookingsFromServer]);

  useEffect(() => {
    let cancelled = false;
    // Immediately reflect selected origin/dest/date with zero stale route mismatch
    setBuses(
      generateDynamicBuses(
        searchParams.originCode,
        searchParams.destCode,
        searchParams.travelDateISO,
        districts
      )
    );
    setLoadingBuses(true);
    fetchBuses(
      searchParams.originCode,
      searchParams.destCode,
      searchParams.travelDateISO
    ).then((res) => {
      if (cancelled) return;
      setBuses(res.buses);
      setBookedSeatsByBus((prev) => ({ ...prev, ...res.bookedSeatsByBus }));
      setLoadingBuses(false);
    });
    return () => {
      cancelled = true;
    };
  }, [searchParams.originCode, searchParams.destCode, searchParams.travelDateISO, districts]);

  const seats = useMemo(
    () => createBusSeats(selectedRoute, bookedSeatsByBus[selectedRoute.id] ?? []),
    [selectedRoute, bookedSeatsByBus]
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveSpeedOffset(Math.floor(Math.random() * 5) - 2);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  const inspectedSeat = useMemo(() => {
    const targetId = hoveredSeatId ?? focusedSeatId;
    if (!targetId) return null;
    return seats.find((s) => s.id === targetId) ?? null;
  }, [hoveredSeatId, focusedSeatId, seats]);

  const selectedSeatsList = useMemo(
    () => seats.filter((s) => selectedSeatIds.includes(s.id)),
    [seats, selectedSeatIds]
  );

  const totalSelectedFare = useMemo(
    () => selectedSeatsList.reduce((sum, s) => sum + s.price, 0),
    [selectedSeatsList]
  );

  const availableCount = useMemo(() => seats.filter((s) => !s.occupied).length, [seats]);

  const handleSelectBusFromSearch = (bus: BusRoute) => {
    setSelectedRoute(bus);
    setSelectedSeatIds([]);
    setFocusedSeatId(null);
    setHoveredSeatId(null);
    setActiveCabin(null);
    setViewMode('overview');
    setApiError(null);
    setStep('seats');

    // Always pull live booked seats for this bus from MongoDB
    fetchBusBookedSeats(bus.id).then((bookedIds) => {
      setBookedSeatsByBus((prev) => ({
        ...prev,
        [bus.id]: bookedIds,
      }));
    });
  };

  const handleSelectCabin = (cabin: CabinId) => {
    setActiveCabin(cabin);
    setViewMode('cabin');
  };

  const handleSelectSeatFromScene = (seatId: string) => {
    const seat = seats.find((s) => s.id === seatId);
    if (!seat || seat.occupied) return;

    setFocusedSeatId(seatId);
    setActiveCabin(seat.cabin);
    setViewMode('seat');

    setSelectedSeatIds((prev) => {
      if (prev.includes(seatId)) return prev;
      if (searchParams.passengerCount <= 1) return [seatId];
      if (prev.length < searchParams.passengerCount) return [...prev, seatId];
      return [...prev.slice(1), seatId];
    });
  };

  const toggleSeatSelection = (seatId: string) => {
    const seat = seats.find((s) => s.id === seatId);
    if (!seat || seat.occupied) return;
    setSelectedSeatIds((prev) => {
      if (prev.includes(seatId)) return prev.filter((id) => id !== seatId);
      if (searchParams.passengerCount <= 1) return [seatId];
      if (prev.length >= searchParams.passengerCount) {
        return [...prev.slice(1), seatId];
      }
      return [...prev, seatId];
    });
  };

  const handleBackIn3D = () => {
    if (viewMode === 'seat') {
      setViewMode('cabin');
    } else if (viewMode === 'cabin') {
      setViewMode('overview');
      setActiveCabin(null);
      setFocusedSeatId(null);
    } else {
      setStep('search');
    }
  };

  const handleCompleteBooking = async (record: BookingRecord) => {
    setSubmittingBooking(true);
    setApiError(null);
    try {
      const saved = await createBooking(record);
      // Immediately lock booked seats locally + sync with MongoDB
      setBookedSeatsByBus((prev) => {
        const existing = prev[record.route.id] ?? [];
        const added = record.seats.map((s) => s.id);
        return {
          ...prev,
          [record.route.id]: Array.from(new Set([...existing, ...added])),
        };
      });
      await refreshBookingsFromServer();
      setConfirmedBooking(saved);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to save booking');
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleCancelBooking = async (pnr: string) => {
    const ok = await cancelBookingByPnr(pnr);
    if (ok) {
      await refreshBookingsFromServer();
    }
  };

  const handleClearAllBookings = async () => {
    await clearBookingsApi();
    await refreshBookingsFromServer();
  };

  useEffect(() => {
    if (step !== 'seats') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmedBooking || showBookingsList) return;
      if (e.key === 'Escape') {
        handleBackIn3D();
      } else if (viewMode === 'seat' && focusedSeatId) {
        const cur = seats.find((s) => s.id === focusedSeatId);
        if (!cur) return;
        const cabinSeats = seats.filter((s) => s.cabin === cur.cabin && !s.occupied);
        const idx = cabinSeats.findIndex((s) => s.id === cur.id);
        if (idx === -1 || cabinSeats.length <= 1) return;
        if (e.key === 'ArrowRight') {
          const next = cabinSeats[(idx + 1) % cabinSeats.length];
          setFocusedSeatId(next.id);
        } else if (e.key === 'ArrowLeft') {
          const prev = cabinSeats[(idx - 1 + cabinSeats.length) % cabinSeats.length];
          setFocusedSeatId(prev.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const liveSpeed = selectedRoute.liveSpeedKmh + liveSpeedOffset;

  return (
    <>
      {step === 'search' && (
        <SearchStep
          districts={districts}
          originCode={searchParams.originCode}
          destCode={searchParams.destCode}
          travelDateISO={searchParams.travelDateISO}
          passengerCount={searchParams.passengerCount}
          buses={buses}
          loadingBuses={loadingBuses}
          bookings={bookings}
          bookedSeatsByBus={bookedSeatsByBus}
          onChangeSearch={setSearchParams}
          onSelectBus={handleSelectBusFromSearch}
          onOpenBookings={() => setShowBookingsList(true)}
        />
      )}

      {step === 'seats' && (
        <div className="relative h-screen w-screen overflow-hidden bg-[#1a1830] text-[#0f0e17]">
          <BusScene3D
            seats={seats}
            route={selectedRoute}
            lightSettings={lightSettings}
            viewMode={viewMode}
            activeCabin={activeCabin}
            selectedSeatIds={selectedSeatIds}
            focusedSeatId={focusedSeatId}
            hoveredSeatId={hoveredSeatId}
            onHoverSeat={setHoveredSeatId}
            onSelectCabin={handleSelectCabin}
            onSelectSeat={handleSelectSeatFromScene}
          />

          {/* Top-Left Brand + Cabin Switcher + 2D Seat Map */}
          <header className="pointer-events-none absolute left-4 top-4 z-20 flex flex-col gap-2">
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <button
                onClick={() => setStep('search')}
                className="glass-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#0f0e17] transition-colors hover:border-[#7c3aed]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#7c3aed]" />
                All Buses
              </button>

              <div className="glass-pill flex items-center gap-2.5 rounded-full px-3.5 py-1.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#6d28d9] text-white">
                  <Bus className="h-3.5 w-3.5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tracking-wider text-[#0f0e17]">
                      {selectedRoute.originCode} → {selectedRoute.destCode}
                    </span>
                    <span className="rounded bg-violet-100 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-[#6d28d9]">
                      {selectedRoute.dateLabel}
                    </span>
                  </div>
                  <div className="font-mono-tech text-[9px] text-zinc-500">
                    {selectedRoute.coachName} • {selectedRoute.regNumber}
                  </div>
                </div>
              </div>

              {viewMode !== 'overview' && (
                <button
                  onClick={handleBackIn3D}
                  className="glass-pill flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#0f0e17] transition-colors hover:border-[#7c3aed]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#7c3aed]" />
                  {viewMode === 'seat' ? 'Cabin Map' : 'Full Coach'}
                </button>
              )}
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => {
                  setViewMode('overview');
                  setActiveCabin(null);
                  setFocusedSeatId(null);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                  viewMode === 'overview'
                    ? 'bg-[#0f0e17] text-white shadow'
                    : 'glass-pill text-[#0f0e17] hover:border-[#7c3aed]'
                }`}
              >
                Overview
              </button>
              {(['first', 'business', 'economy'] as CabinId[]).map((cid) => {
                const isActive = activeCabin === cid && viewMode !== 'overview';
                return (
                  <button
                    key={cid}
                    onClick={() => handleSelectCabin(cid)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                      isActive
                        ? 'bg-[#7c3aed] text-white shadow'
                        : 'glass-pill text-[#0f0e17] hover:border-[#7c3aed]'
                    }`}
                  >
                    {CABIN_META[cid].name}
                  </button>
                );
              })}
            </div>

            <div className="hidden md:block">
              <RedBusDeckPanel
                seats={seats}
                selectedSeatIds={selectedSeatIds}
                focusedSeatId={focusedSeatId}
                onSelectSeat={handleSelectSeatFromScene}
                onSelectCabin={handleSelectCabin}
              />
            </div>
          </header>

          {/* Top-Right: Bookings + 3-Card Live Side Details Stack */}
          <aside className="pointer-events-none absolute right-4 top-4 z-20 flex max-h-[calc(100vh-88px)] flex-col items-end gap-2">
            <div className="pointer-events-auto flex items-center gap-2">
              <div className="glass-pill hidden items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold sm:flex">
                <span className="font-mono-tech text-[#7c3aed]">{selectedRoute.departure}</span>
                <span className="text-zinc-400">•</span>
                <span className="text-[#0f0e17]">
                  Need {searchParams.passengerCount}{' '}
                  {searchParams.passengerCount === 1 ? 'Seat' : 'Seats'}
                </span>
              </div>

              <button
                onClick={() => setShowBookingsList(true)}
                className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold text-[#0f0e17] hover:border-[#7c3aed]"
              >
                <Ticket className="h-3.5 w-3.5 text-[#7c3aed]" />
                <span>{bookings.length}</span>
              </button>

              <button
                onClick={() => setShowSideDetails((v) => !v)}
                title={showSideDetails ? 'Hide Side Details' : 'Show Side Details'}
                className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[#0f0e17] transition-colors hover:border-[#7c3aed]"
              >
                {showSideDetails ? (
                  <PanelRightClose className="h-4 w-4" />
                ) : (
                  <PanelRightOpen className="h-4 w-4" />
                )}
              </button>
            </div>

            {showSideDetails && (
              <div className="pointer-events-auto flex w-64 flex-col gap-2 overflow-y-auto pr-0.5">
                {/* CARD 1: Live Tracking & Original Bus Lights */}
                <div className="glass-panel rounded-2xl p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-[#0f0e17]">
                      <Radio className="h-3.5 w-3.5 animate-pulse text-[#7c3aed]" />
                      <span>Live Bus Tracking</span>
                    </div>
                    <span className="flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#6d28d9]">
                      <Gauge className="h-3 w-3" />
                      {liveSpeed} km/h
                    </span>
                  </div>

                  <div className="mt-2 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="shrink-0 text-zinc-500">Location</span>
                      <span className="min-w-0 truncate text-right font-semibold text-[#0f0e17]">
                        {selectedRoute.liveLocation}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="shrink-0 text-zinc-500">Next Toll</span>
                      <span className="min-w-0 truncate font-mono-tech font-semibold text-[#7c3aed]">
                        {selectedRoute.nextToll}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="shrink-0 text-zinc-500">Highway</span>
                      <span className="min-w-0 truncate font-mono-tech text-zinc-600">
                        {selectedRoute.highway} • {selectedRoute.distance}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 border-t border-violet-100 pt-2">
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Original Bus Lights
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() =>
                          setLightSettings((s) => ({ ...s, headlights: !s.headlights }))
                        }
                        className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-semibold transition-colors ${
                          lightSettings.headlights
                            ? 'bg-[#0f0e17] text-white'
                            : 'bg-violet-50 text-zinc-500 hover:bg-violet-100'
                        }`}
                      >
                        <Sun className="h-3 w-3" />
                        Beam
                      </button>
                      <button
                        onClick={() =>
                          setLightSettings((s) => ({
                            ...s,
                            exteriorMarkers: !s.exteriorMarkers,
                          }))
                        }
                        className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-semibold transition-colors ${
                          lightSettings.exteriorMarkers
                            ? 'bg-[#7c3aed] text-white'
                            : 'bg-violet-50 text-zinc-500 hover:bg-violet-100'
                        }`}
                      >
                        <Lightbulb className="h-3 w-3" />
                        Markers
                      </button>
                      <button
                        onClick={() =>
                          setLightSettings((s) => ({ ...s, cabinMood: !s.cabinMood }))
                        }
                        className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-semibold transition-colors ${
                          lightSettings.cabinMood
                            ? 'bg-violet-200 text-[#4c1d95]'
                            : 'bg-violet-50 text-zinc-500 hover:bg-violet-100'
                        }`}
                      >
                        <Lamp className="h-3 w-3" />
                        Cabin
                      </button>
                    </div>
                  </div>
                </div>

                {/* CARD 2: Boarding & Dropping Points */}
                <div className="glass-panel rounded-2xl p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-[#0f0e17]">
                      <Navigation className="h-3.5 w-3.5 text-[#7c3aed]" />
                      <span>Stops &amp; Timings</span>
                    </div>
                    <div className="flex rounded-lg bg-violet-100 p-0.5 text-[10px]">
                      <button
                        onClick={() => setStopTab('boarding')}
                        className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                          stopTab === 'boarding'
                            ? 'bg-[#7c3aed] text-white'
                            : 'text-[#4c1d95]'
                        }`}
                      >
                        Pickup
                      </button>
                      <button
                        onClick={() => setStopTab('dropping')}
                        className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                          stopTab === 'dropping'
                            ? 'bg-[#7c3aed] text-white'
                            : 'text-[#4c1d95]'
                        }`}
                      >
                        Drop
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 space-y-2">
                    {(stopTab === 'boarding'
                      ? selectedRoute.boardingPoints
                      : selectedRoute.droppingPoints
                    ).map((pt, idx) => (
                      <div key={pt.name} className="flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-violet-100 font-mono-tech text-[9px] font-bold text-[#7c3aed]">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="font-semibold text-[#0f0e17]">{pt.name}</div>
                            <div className="text-[10px] text-zinc-500">{pt.landmark}</div>
                          </div>
                        </div>
                        <span className="font-mono-tech text-[11px] font-semibold text-[#0f0e17]">
                          {pt.time}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CARD 3: Seat / Berth Inspector */}
                {inspectedSeat ? (
                  <div className="glass-panel rounded-2xl p-3 text-xs">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tech text-xl font-extrabold tracking-tight text-[#0f0e17]">
                            {inspectedSeat.id}
                          </span>
                          <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#6d28d9]">
                            {inspectedSeat.berthType}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-zinc-500">
                          {CABIN_META[inspectedSeat.cabin].name} • {inspectedSeat.deck}
                        </div>
                      </div>
                      <div className="rounded-lg bg-violet-50 px-2.5 py-1 text-right ring-1 ring-violet-200">
                        <div className="text-[9px] font-bold uppercase text-zinc-500">Fare</div>
                        <div className="font-mono-tech text-sm font-extrabold text-[#7c3aed]">
                          ₹{inspectedSeat.price.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    <div className="my-2 border-t border-violet-100" />

                    <div className="space-y-1 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">Legroom / Length</span>
                        <span className="font-semibold text-[#0f0e17]">{inspectedSeat.legroom}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">Recline</span>
                        <span className="font-semibold text-[#0f0e17]">{inspectedSeat.recline}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">Position</span>
                        <span className="font-semibold text-[#0f0e17]">
                          {inspectedSeat.windowSeat ? 'Highway Window' : 'Aisle Side'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {inspectedSeat.features.map((feat) => (
                        <span
                          key={feat}
                          className="rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-medium text-[#4c1d95]"
                        >
                          {feat}
                        </span>
                      ))}
                    </div>

                    {viewMode === 'seat' && (
                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-violet-100 pt-2">
                        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                          <Compass className="h-3.5 w-3.5 text-[#7c3aed]" />
                          <span>Drag / Scroll</span>
                        </div>
                        <button
                          onClick={() => toggleSeatSelection(inspectedSeat.id)}
                          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            selectedSeatIds.includes(inspectedSeat.id)
                              ? 'bg-[#7c3aed] text-white'
                              : 'bg-violet-100 text-[#4c1d95] hover:bg-violet-200'
                          }`}
                        >
                          {selectedSeatIds.includes(inspectedSeat.id) ? (
                            <>
                              <Check className="h-3 w-3" /> Selected
                            </>
                          ) : (
                            <>
                              <Plus className="h-3 w-3" /> Add Seat
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="glass-panel rounded-2xl p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#0f0e17]">Coach Cabins &amp; Fares</span>
                      <span className="font-mono-tech text-[10px] font-bold text-[#7c3aed]">
                        {availableCount} Open
                      </span>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {(['first', 'business', 'economy'] as CabinId[]).map((cid) => (
                        <button
                          key={cid}
                          onClick={() => handleSelectCabin(cid)}
                          className="flex w-full items-center justify-between rounded-xl bg-violet-50/70 px-2.5 py-2 text-left transition-colors hover:bg-violet-100"
                        >
                          <div>
                            <div className="text-[11px] font-bold text-[#0f0e17]">
                              {CABIN_META[cid].name}
                            </div>
                            <div className="text-[10px] text-zinc-500">
                              {CABIN_META[cid].subtitle}
                            </div>
                          </div>
                          <span className="font-mono-tech text-xs font-bold text-[#7c3aed]">
                            ₹
                            {Math.round((CABIN_META[cid].priceFrom * selectedRoute.priceMultiplier) / 10) *
                              10}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>

          {/* Bottom-Center Floating Action Pill */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-4">
            <div className="glass-pill pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-full px-4 py-2">
              {selectedSeatIds.length > 0 ? (
                <>
                  <div className="flex items-center gap-2 pr-1">
                    <span className="flex h-2 w-2 rounded-full bg-[#7c3aed]" />
                    <span className="text-xs font-semibold text-[#0f0e17]">
                      Seats:{' '}
                      <strong className="font-mono-tech text-[#7c3aed]">
                        {selectedSeatIds.join(', ')}
                      </strong>
                      <span className="mx-1.5 text-zinc-400">•</span>
                      <span className="font-mono-tech text-[#0f0e17]">
                        ₹{totalSelectedFare.toLocaleString('en-IN')}
                      </span>
                    </span>
                  </div>

                  {viewMode === 'seat' && (
                    <button
                      onClick={() => setViewMode('cabin')}
                      className="white-btn flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
                    >
                      <RotateCcw className="h-3 w-3 text-[#7c3aed]" />
                      Cabin
                    </button>
                  )}

                  <button
                    onClick={() => setStep('payment')}
                    className="violet-btn flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
                  >
                    Proceed to Book (Cash / UPI)
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : inspectedSeat ? (
                <>
                  <div className="flex items-center gap-2 pr-1">
                    <span className="flex h-2 w-2 rounded-full bg-[#7c3aed]" />
                    <span className="text-xs font-semibold text-[#0f0e17]">
                      Seat <strong className="font-mono-tech text-[#7c3aed]">{inspectedSeat.id}</strong>
                      <span className="mx-1.5 text-zinc-400">•</span>
                      <span className="text-zinc-600">{inspectedSeat.berthType}</span>
                      <span className="mx-1.5 text-zinc-400">•</span>
                      <span className="font-mono-tech text-[#0f0e17]">
                        ₹{inspectedSeat.price.toLocaleString('en-IN')}
                      </span>
                    </span>
                  </div>
                  <button
                    onClick={() => handleSelectSeatFromScene(inspectedSeat.id)}
                    className="violet-btn flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Inspect &amp; Select
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2 text-xs font-medium text-[#0f0e17]">
                  <MapPin className="h-3.5 w-3.5 text-[#7c3aed]" />
                  <span>
                    Click any seat on the <strong>2D Seat Map</strong> or inside the{' '}
                    <strong>3D Coach</strong> to inspect &amp; book
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {step === 'payment' && (
        <PaymentStep
          route={selectedRoute}
          selectedSeats={selectedSeatsList}
          submitting={submittingBooking}
          apiError={apiError}
          onBackToSeats={() => setStep('seats')}
          onCompleteBooking={handleCompleteBooking}
        />
      )}

      {confirmedBooking && (
        <TicketModal
          booking={confirmedBooking}
          onClose={() => {
            setConfirmedBooking(null);
            setSelectedSeatIds([]);
            setFocusedSeatId(null);
            setStep('search');
          }}
          onNewTrip={() => {
            setConfirmedBooking(null);
            setSelectedSeatIds([]);
            setFocusedSeatId(null);
            setStep('search');
          }}
        />
      )}

      {showBookingsList && (
        <BookingsListModal
          bookings={bookings}
          onClose={() => setShowBookingsList(false)}
          onSelectBooking={(b) => {
            setShowBookingsList(false);
            setConfirmedBooking(b);
          }}
          onCancelBooking={handleCancelBooking}
          onClearAll={handleClearAllBookings}
        />
      )}
    </>
  );
}

export default App;
