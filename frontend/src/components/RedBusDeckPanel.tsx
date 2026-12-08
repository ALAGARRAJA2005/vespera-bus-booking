import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, IndianRupee, Layers } from 'lucide-react';
import { CABIN_META, CabinId, SeatData } from '../data/busData';

interface RedBusDeckPanelProps {
  seats: SeatData[];
  selectedSeatIds: string[];
  focusedSeatId: string | null;
  onSelectSeat: (seatId: string) => void;
  onSelectCabin: (cabin: CabinId) => void;
}

export const RedBusDeckPanel: React.FC<RedBusDeckPanelProps> = ({
  seats,
  selectedSeatIds,
  focusedSeatId,
  onSelectSeat,
  onSelectCabin,
}) => {
  const [open, setOpen] = useState(true);
  const [priceFilter, setPriceFilter] = useState<number | null>(null);

  const uniquePrices = useMemo(
    () => Array.from(new Set(seats.map((s) => s.price))).sort((a, b) => a - b),
    [seats]
  );

  const groupedCabins: CabinId[] = ['first', 'business', 'economy'];

  return (
    <div className="pointer-events-auto w-56 select-none">
      <div className="glass-panel overflow-hidden rounded-2xl text-xs">
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between px-3 py-2 text-left transition-colors hover:bg-violet-50"
        >
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-[#7c3aed]" />
            <span className="text-[11px] font-bold text-[#0f0e17]">Coach 2D Seat Map</span>
          </div>
          {open ? (
            <ChevronUp className="h-3.5 w-3.5 text-zinc-500" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
          )}
        </button>

        {open && (
          <div className="border-t border-violet-100 px-3 pb-3 pt-2">
            {/* Price Filter Pills */}
            <div className="mb-2">
              <div className="mb-1 flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-zinc-500">
                <IndianRupee className="h-2.5 w-2.5 text-[#7c3aed]" />
                Price Filter
              </div>
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => setPriceFilter(null)}
                  className={`rounded-full px-2 py-0.5 font-mono-tech text-[10px] font-semibold transition-colors ${
                    priceFilter === null
                      ? 'bg-[#7c3aed] text-white'
                      : 'bg-violet-50 text-[#4c1d95] hover:bg-violet-100'
                  }`}
                >
                  All
                </button>
                {uniquePrices.map((p) => (
                  <button
                    key={p}
                    onClick={() => setPriceFilter(priceFilter === p ? null : p)}
                    className={`rounded-full px-2 py-0.5 font-mono-tech text-[10px] font-semibold transition-colors ${
                      priceFilter === p
                        ? 'bg-[#7c3aed] text-white'
                        : 'bg-violet-50 text-[#4c1d95] hover:bg-violet-100'
                    }`}
                  >
                    ₹{p}
                  </button>
                ))}
              </div>
            </div>

            {/* 2D Seat Grid Synced to 3D Coach */}
            <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
              {groupedCabins.map((cid) => {
                const cabinSeats = seats.filter((s) => s.cabin === cid);
                return (
                  <div key={cid}>
                    <button
                      onClick={() => onSelectCabin(cid)}
                      className="mb-1 flex w-full items-center justify-between text-[10px] font-bold text-[#0f0e17] hover:text-[#7c3aed]"
                    >
                      <span>{CABIN_META[cid].name}</span>
                      <span className="font-mono-tech text-zinc-500">
                        {cabinSeats.filter((s) => !s.occupied).length} open
                      </span>
                    </button>

                    <div
                      className={`grid gap-1 ${
                        cid === 'first'
                          ? 'grid-cols-2'
                          : cid === 'business'
                          ? 'grid-cols-3'
                          : 'grid-cols-4'
                      }`}
                    >
                      {cabinSeats.map((s) => {
                        const isSelected = selectedSeatIds.includes(s.id);
                        const isFocused = focusedSeatId === s.id;
                        const dimmed = priceFilter !== null && s.price !== priceFilter;

                        return (
                          <button
                            key={s.id}
                            disabled={s.occupied}
                            onClick={() => onSelectSeat(s.id)}
                            title={`${s.id} • ₹${s.price} • ${s.occupied ? 'Booked' : 'Click for 3D POV'}`}
                            className={`rounded-md py-1 font-mono-tech text-[10px] font-bold transition-all ${
                              dimmed ? 'opacity-25' : 'opacity-100'
                            } ${
                              s.occupied
                                ? 'cursor-not-allowed bg-zinc-200 text-zinc-400 line-through'
                                : isSelected
                                ? 'bg-[#7c3aed] text-white ring-1 ring-[#0f0e17]'
                                : isFocused
                                ? 'bg-[#0f0e17] text-white'
                                : s.ladiesOnly
                                ? 'border border-[#a855f7] bg-violet-100 text-[#5b21b6] hover:bg-violet-200'
                                : 'border border-violet-200 bg-white text-[#0f0e17] hover:border-[#7c3aed] hover:bg-violet-50'
                            }`}
                          >
                            {s.id}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-violet-100 pt-2 text-[9px] font-medium text-zinc-500">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs border border-violet-300 bg-white" />
                Open
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs bg-[#7c3aed]" />
                Picked
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs bg-zinc-300" />
                Booked
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
