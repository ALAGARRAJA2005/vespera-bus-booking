import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  Award,
  Bus,
  Calendar,
  Clock,
  Filter,
  MapPin,
  Radio,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Ticket,
  Users,
} from 'lucide-react';
import {
  BookingRecord,
  BusRoute,
  CityInfo,
  createBusSeats,
  DepartureSlot,
  formatReadableDate,
} from '../data/busData';

interface SearchStepProps {
  districts: CityInfo[];
  originCode: string;
  destCode: string;
  travelDateISO: string;
  passengerCount: number;
  buses: BusRoute[];
  loadingBuses: boolean;
  bookings: BookingRecord[];
  bookedSeatsByBus: Record<string, string[]>;
  onChangeSearch: (params: {
    originCode: string;
    destCode: string;
    travelDateISO: string;
    passengerCount: number;
  }) => void;
  onSelectBus: (route: BusRoute) => void;
  onOpenBookings: () => void;
}

const MONTH_OPTIONS = [
  { value: '2026-12', label: 'December 2026' },
  { value: '2027-01', label: 'January 2027' },
  { value: '2027-02', label: 'February 2027' },
  { value: '2027-03', label: 'March 2027' },
  { value: '2027-04', label: 'April 2027' },
];

type SortKey = 'rating' | 'price' | 'departure' | 'duration';

export const SearchStep: React.FC<SearchStepProps> = ({
  districts,
  originCode,
  destCode,
  travelDateISO,
  passengerCount,
  buses,
  loadingBuses,
  bookings,
  bookedSeatsByBus,
  onChangeSearch,
  onSelectBus,
  onOpenBookings,
}) => {
  const [onlyPrimo, setOnlyPrimo] = useState(false);
  const [onlySleeper, setOnlySleeper] = useState(false);
  const [onlySeater, setOnlySeater] = useState(false);
  const [selectedSlots, setSelectedSlots] = useState<DepartureSlot[]>([]);
  const [sortBy, setSortBy] = useState<SortKey>('rating');
  const [districtFilter, setDistrictFilter] = useState('');

  const selectedMonth = travelDateISO.slice(0, 7);
  const selectedDay = travelDateISO.slice(8, 10) || '08';

  const daysInMonth = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const total = new Date(y, m, 0).getDate();
    return Array.from({ length: total }, (_, i) => String(i + 1).padStart(2, '0'));
  }, [selectedMonth]);

  const sortedDistricts = useMemo(
    () => [...districts].sort((a, b) => a.city.localeCompare(b.city)),
    [districts]
  );

  const originInfo = districts.find((c) => c.code === originCode) ?? districts[0];
  const destInfo = districts.find((c) => c.code === destCode) ?? districts[1];

  const handleSwap = () => {
    onChangeSearch({
      originCode: destCode,
      destCode: originCode,
      travelDateISO,
      passengerCount,
    });
  };

  const handleMonthChange = (newMonth: string) => {
    const [y, m] = newMonth.split('-').map(Number);
    const maxDay = new Date(y, m, 0).getDate();
    const clampedDay = String(Math.min(Number(selectedDay), maxDay)).padStart(2, '0');
    onChangeSearch({
      originCode,
      destCode,
      travelDateISO: `${newMonth}-${clampedDay}`,
      passengerCount,
    });
  };

  const handleDayChange = (newDay: string) => {
    onChangeSearch({
      originCode,
      destCode,
      travelDateISO: `${selectedMonth}-${newDay}`,
      passengerCount,
    });
  };

  const toggleSlot = (slot: DepartureSlot) => {
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const resetFilters = () => {
    setOnlyPrimo(false);
    setOnlySleeper(false);
    setOnlySeater(false);
    setSelectedSlots([]);
  };

  const filteredBuses = useMemo(() => {
    const withSeats = buses.map((bus) => {
      const seats = createBusSeats(bus, bookedSeatsByBus[bus.id] ?? []);
      const available = seats.filter((s) => !s.occupied);
      const minPrice = Math.min(...seats.map((s) => s.price));
      const maxPrice = Math.max(...seats.map((s) => s.price));
      return { bus, availableCount: available.length, minPrice, maxPrice };
    });

    const filtered = withSeats.filter(({ bus }) => {
      if (onlyPrimo && !bus.isPrimo) return false;
      if (onlySleeper && !bus.hasSleeper) return false;
      if (onlySeater && !bus.hasSeater) return false;
      if (selectedSlots.length > 0 && !selectedSlots.includes(bus.departureSlot)) return false;
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'rating') return b.bus.rating - a.bus.rating;
      if (sortBy === 'price') return a.minPrice - b.minPrice;
      if (sortBy === 'duration') return a.bus.durationMinutes - b.bus.durationMinutes;
      return a.bus.departure.localeCompare(b.bus.departure);
    });
  }, [buses, bookedSeatsByBus, onlyPrimo, onlySleeper, onlySeater, selectedSlots, sortBy]);

  const activeFilterCount =
    (onlyPrimo ? 1 : 0) +
    (onlySleeper ? 1 : 0) +
    (onlySeater ? 1 : 0) +
    selectedSlots.length;

  const quickFilteredDistricts = useMemo(() => {
    const q = districtFilter.trim().toLowerCase();
    if (!q) return sortedDistricts;
    return sortedDistricts.filter(
      (d) =>
        d.city.toLowerCase().includes(q) ||
        d.tamil.includes(q) ||
        d.code.toLowerCase().includes(q)
    );
  }, [sortedDistricts, districtFilter]);

  return (
    <div className="relative h-screen w-screen overflow-y-auto bg-[#f6f4ff] text-[#0f0e17]">
      {/* Bright Violet-White Ambient Header Wash */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-48 left-1/2 h-[460px] w-[960px] -translate-x-1/2 rounded-full bg-[#8b5cf6]/18 blur-[120px]" />
        <div className="absolute bottom-0 right-0 h-[360px] w-[520px] rounded-full bg-[#c4b5fd]/25 blur-[120px]" />
      </div>

      {/* Bright Top Navbar */}
      <nav className="sticky top-0 z-20 border-b border-violet-200/70 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8b5cf6] to-[#6d28d9] text-white shadow-md shadow-violet-500/30">
              <Bus className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-[0.2em] text-[#0f0e17]">
                VESPERA
              </div>
              <div className="font-mono-tech text-[10px] font-medium tracking-[0.12em] text-[#7c3aed]">
                ALL {districts.length} TAMIL NADU DISTRICTS
              </div>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-violet-200 bg-violet-50/70 px-4 py-1.5 text-xs lg:flex">
            <span className="flex items-center gap-1.5 font-semibold text-[#0f0e17]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#7c3aed] text-[10px] font-bold text-white">
                1
              </span>
              Search District &amp; Date
            </span>
            <span className="text-zinc-400">→</span>
            <span className="text-zinc-500">2. 3D Coach Seat View</span>
            <span className="text-zinc-400">→</span>
            <span className="text-zinc-500">3. Cash / UPI &amp; M-Ticket</span>
          </div>

          <button
            onClick={onOpenBookings}
            className="black-btn flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Ticket className="h-3.5 w-3.5 text-[#c084fc]" />
            <span>My Bookings</span>
            {bookings.length > 0 && (
              <span className="rounded-full bg-[#7c3aed] px-1.5 py-0.5 font-mono-tech text-[10px] font-bold text-white">
                {bookings.length}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-7xl px-5 pb-16 pt-6 sm:px-8">
        {/* Bright Search Card */}
        <section className="glass-panel rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#0f0e17] sm:text-2xl">
                Travel Across All{' '}
                <span className="text-[#7c3aed]">38 Tamil Nadu Districts</span> in 3D
              </h1>
              <p className="mt-0.5 text-xs text-zinc-600">
                Select any origin &amp; destination district, pick month &amp; date, explore our 3D coach, and pay via Cash or UPI.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              <button
                onClick={() =>
                  onChangeSearch({
                    originCode,
                    destCode,
                    travelDateISO: '2026-12-08',
                    passengerCount,
                  })
                }
                className={`rounded-full px-3 py-1 font-semibold transition-colors ${
                  travelDateISO === '2026-12-08'
                    ? 'bg-[#0f0e17] text-white'
                    : 'bg-violet-100 text-[#5b21b6] hover:bg-violet-200'
                }`}
              >
                Today (08 Dec)
              </button>
              <button
                onClick={() =>
                  onChangeSearch({
                    originCode,
                    destCode,
                    travelDateISO: '2026-12-09',
                    passengerCount,
                  })
                }
                className={`rounded-full px-3 py-1 font-semibold transition-colors ${
                  travelDateISO === '2026-12-09'
                    ? 'bg-[#0f0e17] text-white'
                    : 'bg-violet-100 text-[#5b21b6] hover:bg-violet-200'
                }`}
              >
                Tomorrow (09 Dec)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
            {/* From District (38 options) */}
            <div className="lg:col-span-3">
              <label className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                <MapPin className="h-3.5 w-3.5 text-[#7c3aed]" />
                From District ({districts.length})
              </label>
              <select
                value={originCode}
                onChange={(e) => {
                  const next = e.target.value;
                  onChangeSearch({
                    originCode: next,
                    destCode: next === destCode ? originCode : destCode,
                    travelDateISO,
                    passengerCount,
                  });
                }}
                className="w-full rounded-2xl border border-violet-200 bg-white px-3.5 py-3 text-sm font-semibold text-[#0f0e17] outline-none transition-colors focus:border-[#7c3aed] focus:ring-2 focus:ring-violet-200"
              >
                {sortedDistricts.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.city} ({c.tamil})
                  </option>
                ))}
              </select>
            </div>

            {/* Swap */}
            <div className="flex justify-center lg:col-span-1">
              <button
                type="button"
                onClick={handleSwap}
                title="Swap Districts"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-violet-200 bg-violet-50 text-[#7c3aed] transition-all hover:rotate-180 hover:bg-[#7c3aed] hover:text-white"
              >
                <ArrowRightLeft className="h-4 w-4" />
              </button>
            </div>

            {/* To District (38 options) */}
            <div className="lg:col-span-3">
              <label className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                <MapPin className="h-3.5 w-3.5 text-[#0f0e17]" />
                To District ({districts.length})
              </label>
              <select
                value={destCode}
                onChange={(e) => {
                  const next = e.target.value;
                  onChangeSearch({
                    originCode: next === originCode ? destCode : originCode,
                    destCode: next,
                    travelDateISO,
                    passengerCount,
                  });
                }}
                className="w-full rounded-2xl border border-violet-200 bg-white px-3.5 py-3 text-sm font-semibold text-[#0f0e17] outline-none transition-colors focus:border-[#7c3aed] focus:ring-2 focus:ring-violet-200"
              >
                {sortedDistricts.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.city} ({c.tamil})
                  </option>
                ))}
              </select>
            </div>

            {/* Month + Date */}
            <div className="grid grid-cols-2 gap-2 lg:col-span-3">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                  <Calendar className="h-3.5 w-3.5 text-[#7c3aed]" />
                  Month
                </label>
                <select
                  value={
                    MONTH_OPTIONS.some((m) => m.value === selectedMonth)
                      ? selectedMonth
                      : MONTH_OPTIONS[0].value
                  }
                  onChange={(e) => handleMonthChange(e.target.value)}
                  className="w-full rounded-2xl border border-violet-200 bg-white px-3 py-3 text-xs font-semibold text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                >
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                  Date
                </label>
                <select
                  value={selectedDay}
                  onChange={(e) => handleDayChange(e.target.value)}
                  className="w-full rounded-2xl border border-violet-200 bg-white px-3 py-3 font-mono-tech text-xs font-semibold text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                >
                  {daysInMonth.map((d) => (
                    <option key={d} value={d}>
                      {d} {MONTH_OPTIONS.find((m) => m.value === selectedMonth)?.label.slice(0, 3) ?? ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Passengers + Search */}
            <div className="flex items-end gap-2 lg:col-span-2">
              <div className="w-20">
                <label className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                  <Users className="h-3 w-3 text-[#7c3aed]" />
                  Pax
                </label>
                <select
                  value={passengerCount}
                  onChange={(e) =>
                    onChangeSearch({
                      originCode,
                      destCode,
                      travelDateISO,
                      passengerCount: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-2xl border border-violet-200 bg-white px-2.5 py-3 font-mono-tech text-xs font-bold text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() =>
                  onChangeSearch({ originCode, destCode, travelDateISO, passengerCount })
                }
                className="violet-btn flex h-[44px] flex-1 items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-bold uppercase tracking-wider"
              >
                <Search className="h-3.5 w-3.5" />
                Search
              </button>
            </div>
          </div>

          {/* Popular Routes & Promo Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-violet-100 pt-3.5 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-zinc-500">Popular:</span>
              {[
                { from: 'MAA', to: 'IXM', label: 'Chennai → Madurai' },
                { from: 'MAA', to: 'TSI', label: 'Chennai → Tenkasi' },
                { from: 'MAA', to: 'THN', label: 'Chennai → Theni' },
                { from: 'MAA', to: 'CBE', label: 'Chennai → Coimbatore' },
                { from: 'MAA', to: 'NLG', label: 'Chennai → Ooty' },
                { from: 'IXM', to: 'CAP', label: 'Madurai → Kanyakumari' },
              ].map((qr) => (
                <button
                  key={qr.label}
                  onClick={() =>
                    onChangeSearch({
                      originCode: qr.from,
                      destCode: qr.to,
                      travelDateISO,
                      passengerCount,
                    })
                  }
                  className={`rounded-full px-3 py-1 font-medium transition-colors ${
                    originCode === qr.from && destCode === qr.to
                      ? 'bg-[#7c3aed] text-white'
                      : 'bg-violet-50 text-[#4c1d95] hover:bg-violet-100'
                  }`}
                >
                  {qr.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 font-mono-tech text-[10px] font-semibold text-[#6d28d9]">
                <Tag className="h-3 w-3" />
                VESPERA100 (₹100 OFF)
              </span>
              <span className="flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-1 font-mono-tech text-[10px] font-semibold text-[#0f0e17]">
                <Tag className="h-3 w-3 text-[#7c3aed]" />
                TN150 (₹150 OFF)
              </span>
            </div>
          </div>
        </section>

        {/* Split Layout: Left Filters + Right Bus Results */}
        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Filter Sidebar + Quick 38-District Explorer */}
          <aside className="space-y-4 lg:col-span-3">
            <div className="glass-panel rounded-3xl p-4 text-xs">
              <div className="flex items-center justify-between border-b border-violet-100 pb-3">
                <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#0f0e17]">
                  <Filter className="h-3.5 w-3.5 text-[#7c3aed]" />
                  Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
                </div>
                {activeFilterCount > 0 && (
                  <button
                    onClick={resetFilters}
                    className="flex items-center gap-1 text-[11px] font-semibold text-[#7c3aed] hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              <div className="mt-4 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Coach Class &amp; Type
                </div>
                <label className="flex cursor-pointer items-center justify-between rounded-xl bg-violet-50/70 px-3 py-2 hover:bg-violet-100/70">
                  <span className="flex items-center gap-2 font-medium text-[#0f0e17]">
                    <Award className="h-3.5 w-3.5 text-[#7c3aed]" />
                    Primo Certified (4.7★+)
                  </span>
                  <input
                    type="checkbox"
                    checked={onlyPrimo}
                    onChange={(e) => setOnlyPrimo(e.target.checked)}
                    className="accent-[#7c3aed]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-xl bg-violet-50/70 px-3 py-2 hover:bg-violet-100/70">
                  <span className="font-medium text-[#0f0e17]">A/C Sleeper Suites</span>
                  <input
                    type="checkbox"
                    checked={onlySleeper}
                    onChange={(e) => setOnlySleeper(e.target.checked)}
                    className="accent-[#7c3aed]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-xl bg-violet-50/70 px-3 py-2 hover:bg-violet-100/70">
                  <span className="font-medium text-[#0f0e17]">A/C Pushback Seater</span>
                  <input
                    type="checkbox"
                    checked={onlySeater}
                    onChange={(e) => setOnlySeater(e.target.checked)}
                    className="accent-[#7c3aed]"
                  />
                </label>
              </div>

              <div className="mt-5 space-y-2 border-t border-violet-100 pt-4">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Departure Time
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'morning' as const, label: '6 AM – 12 PM' },
                    { id: 'afternoon' as const, label: '12 PM – 6 PM' },
                    { id: 'evening' as const, label: '6 PM – 11 PM' },
                    { id: 'night' as const, label: 'After 11 PM' },
                  ].map((slot) => {
                    const active = selectedSlots.includes(slot.id);
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => toggleSlot(slot.id)}
                        className={`rounded-xl border px-2.5 py-2 text-[10px] font-semibold transition-colors ${
                          active
                            ? 'border-[#7c3aed] bg-[#7c3aed] text-white'
                            : 'border-violet-200 bg-white text-zinc-700 hover:bg-violet-50'
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 space-y-2 border-t border-violet-100 pt-4 text-[11px] text-zinc-700">
                <div className="flex items-center gap-2 font-medium">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#7c3aed]" />
                  <span>Zero Fee on Cash Booking</span>
                </div>
                <div className="flex items-center gap-2 font-medium">
                  <Radio className="h-3.5 w-3.5 text-[#0f0e17]" />
                  <span>Live GPS + 3D Berth View</span>
                </div>
              </div>
            </div>

            {/* 38 Tamil Nadu Districts Quick Destination Jump */}
            <div className="glass-panel rounded-3xl p-4 text-xs">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-bold text-[#0f0e17]">All {districts.length} Districts</span>
                <span className="font-mono-tech text-[10px] font-semibold text-[#7c3aed]">
                  Click to set To
                </span>
              </div>
              <input
                type="text"
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                placeholder="Search district..."
                className="mb-2.5 w-full rounded-xl border border-violet-200 bg-white px-3 py-1.5 text-xs text-[#0f0e17] outline-none focus:border-[#7c3aed]"
              />
              <div className="flex max-h-52 flex-wrap gap-1 overflow-y-auto pr-1">
                {quickFilteredDistricts.map((d) => {
                  const isDest = d.code === destCode;
                  const isOrig = d.code === originCode;
                  return (
                    <button
                      key={d.code}
                      type="button"
                      disabled={isOrig}
                      onClick={() =>
                        onChangeSearch({
                          originCode,
                          destCode: d.code,
                          travelDateISO,
                          passengerCount,
                        })
                      }
                      className={`rounded-lg px-2 py-1 text-[10px] font-medium transition-colors ${
                        isOrig
                          ? 'cursor-not-allowed bg-zinc-200 text-zinc-500'
                          : isDest
                          ? 'bg-[#7c3aed] text-white'
                          : 'bg-violet-50 text-[#0f0e17] hover:bg-violet-100'
                      }`}
                    >
                      {d.city}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Bus Results */}
          <div className="lg:col-span-9">
            <div className="glass-panel mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-[#0f0e17]">
                  <span>
                    {originInfo?.city} ({originInfo?.tamil})
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#7c3aed]" />
                  <span>
                    {destInfo?.city} ({destInfo?.tamil})
                  </span>
                  <span className="ml-2 rounded-full bg-violet-100 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#6d28d9]">
                    {filteredBuses.length} Coaches
                  </span>
                </div>
                <div className="mt-0.5 font-mono-tech text-[11px] text-zinc-500">
                  {formatReadableDate(travelDateISO)} • {passengerCount}{' '}
                  {passengerCount === 1 ? 'Passenger' : 'Passengers'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="mr-1 font-medium text-zinc-500">Sort by:</span>
                {[
                  { id: 'rating' as const, label: 'Top Rated' },
                  { id: 'price' as const, label: 'Cheapest' },
                  { id: 'departure' as const, label: 'Earliest' },
                  { id: 'duration' as const, label: 'Fastest' },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSortBy(s.id)}
                    className={`rounded-full px-3 py-1 font-semibold transition-colors ${
                      sortBy === s.id
                        ? 'bg-[#0f0e17] text-white'
                        : 'bg-violet-50 text-[#4c1d95] hover:bg-violet-100'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {loadingBuses ? (
              <div className="glass-panel rounded-3xl p-10 text-center text-xs font-medium text-zinc-600">
                Loading Tamil Nadu coaches...
              </div>
            ) : filteredBuses.length === 0 ? (
              <div className="glass-panel rounded-3xl p-10 text-center">
                <p className="text-sm font-semibold text-[#0f0e17]">
                  No coaches match these filters.
                </p>
                <button
                  onClick={resetFilters}
                  className="violet-btn mt-3 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBuses.map(({ bus, availableCount, minPrice, maxPrice }) => (
                  <article
                    key={bus.id}
                    className="glass-panel group rounded-3xl p-5 transition-all hover:border-[#7c3aed]/50 hover:shadow-xl"
                  >
                    <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                      <div className="space-y-1.5 md:w-[36%]">
                        <div className="flex flex-wrap items-center gap-2">
                          {bus.isPrimo && (
                            <span className="flex items-center gap-1 rounded bg-[#0f0e17] px-2 py-0.5 text-[10px] font-bold tracking-wider text-white">
                              <Award className="h-3 w-3 text-[#c084fc]" />
                              PRIMO
                            </span>
                          )}
                          <span className="flex items-center gap-1 rounded bg-[#7c3aed] px-1.5 py-0.5 font-mono-tech text-[11px] font-bold text-white">
                            <Star className="h-3 w-3 fill-white" />
                            {bus.rating.toFixed(1)}
                          </span>
                          <span className="font-mono-tech text-[10px] text-zinc-500">
                            ({bus.reviewCount})
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-[#0f0e17]">{bus.coachName}</h3>
                        <p className="text-[11px] font-medium text-zinc-600">{bus.busTypeLabel}</p>
                        <div className="font-mono-tech text-[10px] text-zinc-500">
                          {bus.regNumber} • {bus.code}
                        </div>
                      </div>

                      <div className="flex flex-1 items-center justify-between gap-4 border-y border-violet-100 py-3 md:border-y-0 md:border-x md:px-5 md:py-0">
                        <div className="min-w-[100px]">
                          <div className="font-mono-tech text-xl font-bold text-[#0f0e17]">
                            {bus.departure}
                          </div>
                          <div className="text-xs font-semibold text-[#0f0e17]">{bus.originCity}</div>
                          <div className="truncate text-[10px] text-zinc-500">{bus.originTerminal}</div>
                        </div>

                        <div className="flex min-w-[155px] flex-1 flex-col items-center text-center">
                          <div className="flex items-center gap-1 whitespace-nowrap font-mono-tech text-[11px] font-semibold text-[#7c3aed]">
                            <Clock className="h-3 w-3 shrink-0" />
                            <span>{bus.duration}</span>
                          </div>
                          <div className="my-1.5 h-[1px] w-full border-t border-dashed border-violet-300" />
                          <div className="whitespace-nowrap font-mono-tech text-[10px] text-zinc-500">
                            {bus.highway} • {bus.distance}
                          </div>
                        </div>

                        <div className="min-w-[100px] text-right">
                          <div className="font-mono-tech text-xl font-bold text-[#0f0e17]">
                            {bus.arrival}
                          </div>
                          <div className="text-xs font-semibold text-[#0f0e17]">{bus.destCity}</div>
                          <div className="truncate text-[10px] text-zinc-500">{bus.destTerminal}</div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 md:w-52 md:flex-col md:items-end md:justify-center">
                        <div className="md:text-right">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                            Starts from
                          </div>
                          <div className="font-mono-tech text-xl font-extrabold text-[#0f0e17]">
                            ₹{minPrice.toLocaleString('en-IN')}
                            <span className="ml-1 text-xs font-normal text-zinc-500">
                              – ₹{maxPrice.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="mt-0.5 font-mono-tech text-[11px] font-semibold text-[#7c3aed]">
                            {availableCount} Seats available
                          </div>
                        </div>

                        <button
                          onClick={() => onSelectBus(bus)}
                          className="violet-btn flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          View Seats (3D)
                        </button>
                      </div>
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-violet-100 pt-3">
                      <div className="flex flex-wrap gap-1.5">
                        {bus.amenities.map((a) => (
                          <span
                            key={a}
                            className="rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-medium text-[#4c1d95]"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                      <span className="text-[10px] font-semibold text-[#7c3aed]">
                        {bus.boardingPoints.length} Pickup &amp; {bus.droppingPoints.length} Drop Points
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
