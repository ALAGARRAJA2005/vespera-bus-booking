import React, { useState } from 'react';
import { Banknote, Bus, CheckCircle2, Download, Search, Ticket, Trash2, X } from 'lucide-react';
import { BookingRecord, CABIN_META } from '../data/busData';

interface TicketModalProps {
  booking: BookingRecord;
  onClose: () => void;
  onNewTrip: () => void;
}

export const TicketModal: React.FC<TicketModalProps> = ({
  booking,
  onClose,
  onNewTrip,
}) => {
  const [downloaded, setDownloaded] = useState(false);
  const { route, seats, passengers } = booking;

  const handleDownload = () => {
    setDownloaded(true);
    const passText = [
      '==================================================',
      '       VESPERA — TAMIL NADU COACH M-TICKET        ',
      '==================================================',
      `PNR CODE     : ${booking.pnr}`,
      `TRAVEL DATE  : ${route.dateLabel}`,
      `ROUTE        : ${route.originCity} (${route.originTamil}) -> ${route.destCity} (${route.destTamil})`,
      `SERVICE      : ${route.code} • ${route.coachName}`,
      `BUS REG NO   : ${route.regNumber}`,
      `BOARDING     : ${booking.boardingPoint} (${route.departure}) • ${route.gate}`,
      `DROPPING     : ${booking.droppingPoint} (${route.arrival})`,
      `PASSENGERS   : ${passengers.map((p) => `${p.name} (${p.age}/${p.gender}) [Seat ${p.seatId}]`).join(', ')}`,
      `MOBILE       : ${booking.phone}`,
      `PAYMENT MODE : ${booking.paymentMethod.toUpperCase()} (${booking.paymentStatus})`,
      booking.cashDetails
        ? `CASH SLIP    : ${booking.cashDetails.collectionMode} @ ${booking.cashDetails.counterLocation}`
        : '',
      `BASE FARE    : INR ${booking.baseFare}`,
      `GST (5%)     : INR ${booking.gstAmount}`,
      booking.discountAmount ? `DISCOUNT     : -INR ${booking.discountAmount} (${booking.promoCode})` : '',
      `TOTAL AMOUNT : INR ${booking.totalAmount}`,
      '==================================================',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([passText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${booking.pnr}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md">
      <div className="glass-panel relative max-h-[92vh] w-full max-w-[440px] overflow-y-auto rounded-3xl p-6 text-[#0f0e17] shadow-2xl">
        <button
          onClick={onClose}
          aria-label="Close ticket modal"
          className="absolute right-4 top-4 rounded-full p-1.5 text-zinc-500 transition-colors hover:bg-violet-100 hover:text-[#0f0e17]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 flex flex-col items-center text-center">
          <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-violet-100 text-[#7c3aed] ring-1 ring-violet-300">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold tracking-tight text-[#0f0e17]">
            {booking.paymentStatus === 'Cash on Boarding'
              ? 'Seat Reserved — Cash Slip Ready'
              : 'Your M-Ticket is Confirmed'}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            {route.coachName} •{' '}
            <span className="font-mono-tech font-semibold text-[#7c3aed]">{route.regNumber}</span>
          </p>
        </div>

        <div className="rounded-2xl border border-violet-200 bg-violet-50/40 p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-extrabold tracking-tight text-[#0f0e17]">
                {route.originCode}
              </div>
              <div className="text-[11px] font-semibold text-[#0f0e17]">{route.originCity}</div>
              <div className="text-[10px] font-medium text-[#7c3aed]">{route.originTamil}</div>
            </div>

            <div className="flex flex-1 flex-col items-center px-3">
              <div className="font-mono-tech text-[10px] font-semibold tracking-widest text-[#7c3aed]">
                {route.duration}
              </div>
              <div className="relative my-1.5 flex w-full items-center justify-center">
                <div className="h-[1px] w-full border-t border-dashed border-violet-300" />
                <div className="absolute rounded-full bg-white p-1 text-[#7c3aed] ring-1 ring-violet-300">
                  <Bus className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="font-mono-tech text-[10px] text-zinc-500">{route.dateLabel}</div>
            </div>

            <div className="text-right">
              <div className="text-2xl font-extrabold tracking-tight text-[#0f0e17]">
                {route.destCode}
              </div>
              <div className="text-[11px] font-semibold text-[#0f0e17]">{route.destCity}</div>
              <div className="text-[10px] font-medium text-[#7c3aed]">{route.destTamil}</div>
            </div>
          </div>

          <div className="my-4 border-t border-dashed border-violet-200" />

          <div className="grid grid-cols-2 gap-y-3 text-xs">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Boarding
              </div>
              <div className="mt-0.5 font-semibold text-[#0f0e17]">{booking.boardingPoint}</div>
              <div className="font-mono-tech text-[10px] text-zinc-500">{route.departure}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Dropping
              </div>
              <div className="mt-0.5 font-semibold text-[#0f0e17]">{booking.droppingPoint}</div>
              <div className="font-mono-tech text-[10px] text-zinc-500">{route.arrival}</div>
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Berths / Seats
              </div>
              <div className="font-mono-tech mt-0.5 font-bold text-[#7c3aed]">
                {seats.map((s) => s.id).join(', ')}
              </div>
              <div className="text-[10px] text-zinc-500">
                {seats
                  .map((s) => CABIN_META[s.cabin].name)
                  .filter((v, i, a) => a.indexOf(v) === i)
                  .join(', ')}
              </div>
            </div>

            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Total Amount
              </div>
              <div className="font-mono-tech mt-0.5 text-sm font-extrabold text-[#0f0e17]">
                ₹{booking.totalAmount.toLocaleString('en-IN')}
              </div>
              <div className="text-[10px] font-semibold text-[#7c3aed]">
                {booking.paymentStatus}
              </div>
            </div>
          </div>

          <div className="mt-3.5 rounded-xl bg-white p-2.5 text-[11px] ring-1 ring-violet-100">
            <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Passengers
            </div>
            {passengers.map((p) => (
              <div key={p.seatId} className="flex items-center justify-between py-0.5">
                <span className="font-medium text-[#0f0e17]">
                  {p.name} ({p.age}/{p.gender[0]})
                </span>
                <span className="font-mono-tech font-bold text-[#7c3aed]">{p.seatId}</span>
              </div>
            ))}
          </div>

          {booking.cashDetails && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-violet-200 bg-white p-2.5 text-[11px]">
              <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-[#7c3aed]" />
              <div>
                <div className="font-bold text-[#0f0e17]">
                  {booking.cashDetails.collectionMode}
                </div>
                <div className="text-zinc-600">{booking.cashDetails.counterLocation}</div>
              </div>
            </div>
          )}

          <div className="mt-4 border-t border-dashed border-violet-200 pt-3.5">
            <div className="flex h-10 items-stretch justify-between gap-[2px] opacity-90">
              {[3, 1, 2, 1, 4, 1, 2, 3, 1, 1, 3, 2, 1, 4, 2, 1, 2, 1, 3, 1, 2, 3, 1, 2, 1, 3, 2, 1, 4, 1, 2].map(
                (w, idx) => (
                  <div
                    key={idx}
                    style={{ flexGrow: w }}
                    className={idx % 2 === 0 ? 'rounded-[1px] bg-[#0f0e17]' : 'bg-transparent'}
                  />
                )
              )}
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="font-mono-tech text-[10px] font-semibold tracking-widest text-zinc-500">
                PNR {booking.pnr}
              </span>
              <span className="font-mono-tech text-[10px] text-zinc-500">{booking.phone}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            onClick={handleDownload}
            className="white-btn flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5 text-[#7c3aed]" />
            {downloaded ? 'M-Ticket Saved' : 'Download Pass'}
          </button>
          <button
            onClick={onNewTrip}
            className="violet-btn flex-1 rounded-full px-4 py-2.5 text-xs font-semibold"
          >
            Book Another Trip
          </button>
        </div>
      </div>
    </div>
  );
};

interface BookingsListModalProps {
  bookings: BookingRecord[];
  onClose: () => void;
  onSelectBooking: (b: BookingRecord) => void;
  onCancelBooking: (pnr: string) => void;
  onClearAll: () => void;
}

export const BookingsListModal: React.FC<BookingsListModalProps> = ({
  bookings,
  onClose,
  onSelectBooking,
  onCancelBooking,
  onClearAll,
}) => {
  const [phoneQuery, setPhoneQuery] = useState('');

  const filtered = phoneQuery.trim()
    ? bookings.filter(
        (b) =>
          b.phone.toLowerCase().includes(phoneQuery.trim().toLowerCase()) ||
          b.pnr.toLowerCase().includes(phoneQuery.trim().toLowerCase())
      )
    : bookings;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md">
      <div className="glass-panel relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6 text-[#0f0e17]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Ticket className="h-5 w-5 text-[#7c3aed]" />
            <h2 className="text-base font-bold">My Bookings ({bookings.length})</h2>
          </div>
          <div className="flex items-center gap-2">
            {bookings.length > 0 && (
              <button
                onClick={onClearAll}
                title="Clear all bookings"
                className="rounded-full p-1.5 text-zinc-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded-full p-1.5 text-zinc-500 hover:bg-violet-100 hover:text-[#0f0e17]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {bookings.length > 0 && (
          <div className="relative mb-3">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="text"
              value={phoneQuery}
              onChange={(e) => setPhoneQuery(e.target.value)}
              placeholder="Search by PNR or mobile number..."
              className="w-full rounded-xl border border-violet-200 bg-white py-2 pl-8 pr-3 text-xs text-[#0f0e17] outline-none focus:border-[#7c3aed]"
            />
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-violet-100 bg-violet-50/40 p-8 text-center text-xs text-zinc-500">
            No bookings found. Search any Tamil Nadu district and select your 3D berth to get started.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => (
              <div
                key={b.pnr}
                className="flex items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-violet-50/40 p-4 transition-colors hover:border-[#7c3aed]/60"
              >
                <button onClick={() => onSelectBooking(b)} className="flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-xs font-bold text-[#7c3aed]">
                      {b.pnr}
                    </span>
                    <span className="rounded bg-[#0f0e17] px-1.5 py-0.5 text-[10px] font-medium text-white">
                      {b.paymentStatus}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-[#0f0e17]">
                    {b.route.originCity} → {b.route.destCity}
                  </div>
                  <div className="mt-0.5 font-mono-tech text-[11px] text-zinc-500">
                    {b.route.dateLabel} • Seats: {b.seats.map((s) => s.id).join(', ')}
                  </div>
                </button>
                <div className="flex flex-col items-end gap-1.5">
                  <div className="font-mono-tech text-sm font-extrabold text-[#0f0e17]">
                    ₹{b.totalAmount.toLocaleString('en-IN')}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onSelectBooking(b)}
                      className="text-[10px] font-bold text-[#7c3aed] hover:underline"
                    >
                      M-Ticket
                    </button>
                    <button
                      onClick={() => onCancelBooking(b.pnr)}
                      className="text-[10px] font-medium text-zinc-500 hover:text-red-600 hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
