import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Building2,
  Bus,
  CheckCircle2,
  CreditCard,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  Tag,
  User,
} from 'lucide-react';
import {
  BookingRecord,
  BusRoute,
  CABIN_META,
  PassengerForm,
  PaymentMethod,
  SeatData,
} from '../data/busData';

interface PaymentStepProps {
  route: BusRoute;
  selectedSeats: SeatData[];
  submitting: boolean;
  apiError: string | null;
  onBackToSeats: () => void;
  onCompleteBooking: (record: BookingRecord) => Promise<void>;
}

const PROMO_CODES: Record<string, number> = {
  VESPERA100: 100,
  TN150: 150,
  FIRST50: 50,
};

export const PaymentStep: React.FC<PaymentStepProps> = ({
  route,
  selectedSeats,
  submitting,
  apiError,
  onBackToSeats,
  onCompleteBooking,
}) => {
  const [boardingPoint, setBoardingPoint] = useState(
    route.boardingPoints[1]?.name ?? route.boardingPoints[0]?.name ?? route.originTerminal
  );
  const [droppingPoint, setDroppingPoint] = useState(
    route.droppingPoints[1]?.name ?? route.droppingPoints[0]?.name ?? route.destTerminal
  );

  const [passengers, setPassengers] = useState<PassengerForm[]>(() =>
    selectedSeats.map((s, idx) => ({
      seatId: s.id,
      name: idx === 0 ? 'Karthik Subramanian' : `Passenger ${idx + 1}`,
      age: idx === 0 ? '28' : '26',
      gender: 'Male',
    }))
  );

  const [phone, setPhone] = useState('+91 98401 45210');
  const [email, setEmail] = useState('karthik.tn@vespera.in');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashCollectionMode, setCashCollectionMode] = useState<
    'Pay Conductor on Bus' | 'Terminal Counter Cash'
  >('Pay Conductor on Bus');
  const [cashCounterLoc, setCashCounterLoc] = useState(`${route.originTerminal} • Counter 2`);
  const [cashNote, setCashNote] = useState('Exact cash ready at boarding');

  const [upiId, setUpiId] = useState('karthik@okhdfcbank');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8841');
  const [cardExpiry, setCardExpiry] = useState('08/29');
  const [cardCvv, setCardCvv] = useState('•••');
  const [selectedBank, setSelectedBank] = useState('State Bank of India');

  const [promoInput, setPromoInput] = useState('VESPERA100');
  const [appliedPromo, setAppliedPromo] = useState<string>('VESPERA100');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const baseFare = useMemo(
    () => selectedSeats.reduce((sum, s) => sum + s.price, 0),
    [selectedSeats]
  );
  const gstAmount = useMemo(() => Math.round(baseFare * 0.05), [baseFare]);
  const discountAmount = useMemo(() => {
    if (!appliedPromo) return 0;
    const val = PROMO_CODES[appliedPromo] ?? 0;
    return Math.min(val, baseFare);
  }, [appliedPromo, baseFare]);
  const totalAmount = Math.max(0, baseFare + gstAmount - discountAmount);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo('');
      setPromoError(null);
      return;
    }
    if (PROMO_CODES[code]) {
      setAppliedPromo(code);
      setPromoError(null);
    } else {
      setPromoError('Invalid coupon. Try VESPERA100 or TN150.');
    }
  };

  const updatePassenger = (idx: number, patch: Partial<PassengerForm>) => {
    setPassengers((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const invalidPax = passengers.find((p) => !p.name.trim() || !p.age.trim());
    if (invalidPax) {
      setErrorMsg(`Please enter valid name and age for Seat ${invalidPax.seatId}.`);
      return;
    }
    if (!phone.trim() || phone.trim().length < 8) {
      setErrorMsg('Please enter a valid mobile number for SMS & M-Ticket.');
      return;
    }
    if (paymentMethod === 'upi' && !upiId.includes('@')) {
      setErrorMsg('Please enter a valid UPI ID (example: name@okicici).');
      return;
    }

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const pnr = `VSP-${route.originCode}${route.destCode}-${randomNum}`;

    const record: BookingRecord = {
      pnr,
      createdAt: new Date().toISOString(),
      route,
      seats: selectedSeats,
      passengers,
      phone: phone.trim(),
      email: email.trim(),
      boardingPoint,
      droppingPoint,
      paymentMethod,
      paymentStatus: paymentMethod === 'cash' ? 'Cash on Boarding' : 'Paid',
      cashDetails:
        paymentMethod === 'cash'
          ? {
              collectionMode: cashCollectionMode,
              counterLocation: cashCounterLoc,
              cashNote: cashNote.trim() || 'Cash payment on boarding',
            }
          : undefined,
      promoCode: appliedPromo || undefined,
      discountAmount,
      baseFare,
      gstAmount,
      totalAmount,
    };

    await onCompleteBooking(record);
  };

  return (
    <div className="relative h-screen w-screen overflow-y-auto bg-[#f6f4ff] text-[#0f0e17]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/3 h-[420px] w-[720px] rounded-full bg-[#8b5cf6]/16 blur-[120px]" />
      </div>

      {/* Bright Top Bar */}
      <header className="sticky top-0 z-20 border-b border-violet-200/70 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToSeats}
              className="white-btn flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#7c3aed]" />
              Back to 3D Seats
            </button>
            <div>
              <div className="text-sm font-bold text-[#0f0e17]">
                Passenger &amp; Cash / Payment Details
              </div>
              <div className="font-mono-tech text-[11px] text-zinc-500">
                {route.originCity} → {route.destCity} • {route.dateLabel} • {route.departure}
              </div>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-violet-200 bg-violet-50/70 px-4 py-1.5 text-xs md:flex">
            <span className="text-zinc-500">1. Search &amp; Filter</span>
            <span className="text-zinc-400">→</span>
            <span className="text-zinc-500">2. 3D Seat Selection</span>
            <span className="text-zinc-400">→</span>
            <span className="flex items-center gap-1.5 font-semibold text-[#0f0e17]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#7c3aed] text-[10px] font-bold text-white">
                3
              </span>
              Cash / Payment
            </span>
          </div>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 gap-6 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-12"
      >
        <div className="space-y-5 lg:col-span-8">
          {/* 1. Boarding & Dropping */}
          <section className="glass-panel rounded-3xl p-5">
            <h2 className="mb-3.5 flex items-center gap-2 text-sm font-bold text-[#0f0e17]">
              <MapPin className="h-4 w-4 text-[#7c3aed]" />
              Boarding &amp; Dropping Points
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Pickup Stop ({route.originCity})
                </label>
                <select
                  value={boardingPoint}
                  onChange={(e) => setBoardingPoint(e.target.value)}
                  className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                >
                  {route.boardingPoints.map((bp) => (
                    <option key={bp.name} value={bp.name}>
                      {bp.name} — {bp.time} ({bp.landmark})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Drop Stop ({route.destCity})
                </label>
                <select
                  value={droppingPoint}
                  onChange={(e) => setDroppingPoint(e.target.value)}
                  className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                >
                  {route.droppingPoints.map((dp) => (
                    <option key={dp.name} value={dp.name}>
                      {dp.name} — {dp.time} ({dp.landmark})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* 2. Passenger Details */}
          <section className="glass-panel rounded-3xl p-5">
            <h2 className="mb-3.5 flex items-center gap-2 text-sm font-bold text-[#0f0e17]">
              <User className="h-4 w-4 text-[#7c3aed]" />
              Passenger Information ({selectedSeats.length}{' '}
              {selectedSeats.length === 1 ? 'Seat' : 'Seats'})
            </h2>

            <div className="space-y-3">
              {passengers.map((pax, idx) => {
                const seatObj = selectedSeats[idx];
                return (
                  <div
                    key={pax.seatId}
                    className="rounded-2xl border border-violet-100 bg-violet-50/40 p-4"
                  >
                    <div className="mb-2.5 flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0f0e17]">
                        Passenger {idx + 1} •{' '}
                        <span className="font-mono-tech text-[#7c3aed]">
                          Seat {pax.seatId}
                        </span>
                      </span>
                      <span className="text-[11px] font-medium text-zinc-600">
                        {seatObj ? `${CABIN_META[seatObj.cabin].name} • ₹${seatObj.price}` : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-6">
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={pax.name}
                          onChange={(e) => updatePassenger(idx, { name: e.target.value })}
                          placeholder="Enter passenger name"
                          className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-medium text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Age
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          required
                          value={pax.age}
                          onChange={(e) => updatePassenger(idx, { age: e.target.value })}
                          className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2 font-mono-tech text-xs font-semibold text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Gender
                        </label>
                        <div className="grid grid-cols-3 gap-1">
                          {(['Male', 'Female', 'Other'] as const).map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => updatePassenger(idx, { gender: g })}
                              className={`rounded-lg py-2 text-[11px] font-semibold transition-colors ${
                                pax.gender === g
                                  ? 'bg-[#7c3aed] text-white'
                                  : 'border border-violet-200 bg-white text-zinc-700 hover:bg-violet-50'
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-violet-100 pt-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  <Phone className="h-3 w-3 text-[#7c3aed]" />
                  Mobile Number (WhatsApp / M-Ticket)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 font-mono-tech text-xs font-semibold text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Email (For E-Ticket Copy)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-xs font-medium text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                />
              </div>
            </div>
          </section>

          {/* 3. Cash & Payment Collection */}
          <section className="glass-panel rounded-3xl p-5">
            <h2 className="mb-3.5 flex items-center gap-2 text-sm font-bold text-[#0f0e17]">
              <Banknote className="h-4 w-4 text-[#7c3aed]" />
              Cash &amp; Payment Options
            </h2>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { id: 'cash' as const, label: 'Cash Payment', icon: Banknote },
                { id: 'upi' as const, label: 'UPI / GPay', icon: Smartphone },
                { id: 'card' as const, label: 'Debit / Credit', icon: CreditCard },
                { id: 'netbanking' as const, label: 'Net Banking', icon: Building2 },
              ].map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-xs font-bold transition-all ${
                      active
                        ? 'border-[#7c3aed] bg-[#7c3aed] text-white shadow-md shadow-violet-500/25'
                        : 'border-violet-200 bg-white text-[#0f0e17] hover:bg-violet-50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 rounded-2xl border border-violet-100 bg-violet-50/40 p-4">
              {paymentMethod === 'cash' && (
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-violet-200">
                    <div>
                      <div className="text-xs font-bold text-[#0f0e17]">
                        Cash Slip — ₹{totalAmount.toLocaleString('en-IN')}
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-600">
                        Reserve your 3D seats immediately and pay cash directly to the conductor or at the terminal counter.
                      </p>
                    </div>
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#7c3aed]" />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Cash Collection Mode
                      </label>
                      <select
                        value={cashCollectionMode}
                        onChange={(e) =>
                          setCashCollectionMode(
                            e.target.value as 'Pay Conductor on Bus' | 'Terminal Counter Cash'
                          )
                        }
                        className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                      >
                        <option value="Pay Conductor on Bus">Pay Conductor on Bus</option>
                        <option value="Terminal Counter Cash">Terminal Counter Cash</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Counter / Boarding Desk
                      </label>
                      <input
                        type="text"
                        value={cashCounterLoc}
                        onChange={(e) => setCashCounterLoc(e.target.value)}
                        className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-xs font-medium text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      Cash Handover Note
                    </label>
                    <input
                      type="text"
                      value={cashNote}
                      onChange={(e) => setCashNote(e.target.value)}
                      className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-xs font-medium text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'upi' && (
                <div className="space-y-3">
                  <div className="text-xs font-medium text-zinc-600">
                    Pay instantly via Google Pay, PhonePe, Paytm, or BHIM.
                  </div>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="username@okicici"
                    className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 font-mono-tech text-xs font-semibold text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                  />
                </div>
              )}

              {paymentMethod === 'card' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      Card Number
                    </label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 font-mono-tech text-xs text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      Expiry
                    </label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 font-mono-tech text-xs text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      CVV
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 font-mono-tech text-xs text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'netbanking' && (
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                >
                  <option>State Bank of India</option>
                  <option>HDFC Bank</option>
                  <option>ICICI Bank</option>
                  <option>Indian Bank</option>
                  <option>Indian Overseas Bank (IOB)</option>
                </select>
              )}
            </div>

            {(errorMsg || apiError) && (
              <div className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                {errorMsg || apiError}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Coupon + Fare Summary */}
        <aside className="lg:col-span-4">
          <div className="glass-panel sticky top-20 rounded-3xl p-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8b5cf6] to-[#6d28d9] text-white">
                <Bus className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#0f0e17]">{route.coachName}</div>
                <div className="font-mono-tech text-[10px] text-zinc-500">
                  {route.code} • {route.regNumber}
                </div>
              </div>
            </div>

            <div className="my-4 rounded-2xl border border-violet-100 bg-violet-50/50 p-3.5 text-xs">
              <div className="flex items-center justify-between font-bold text-[#0f0e17]">
                <span>
                  {route.originCity} ({route.originCode})
                </span>
                <span className="text-[#7c3aed]">→</span>
                <span>
                  {route.destCity} ({route.destCode})
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between font-mono-tech text-[11px] text-zinc-500">
                <span>{route.dateLabel}</span>
                <span>
                  {route.departure} – {route.arrival}
                </span>
              </div>
            </div>

            {/* Coupon Input */}
            <div className="mb-4 rounded-2xl border border-violet-100 bg-violet-50/40 p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                <Tag className="h-3 w-3 text-[#7c3aed]" />
                Apply Offer Code
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="VESPERA100"
                  className="flex-1 rounded-xl border border-violet-200 bg-white px-2.5 py-1.5 font-mono-tech text-xs font-semibold uppercase text-[#0f0e17] outline-none focus:border-[#7c3aed]"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="violet-btn rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  Apply
                </button>
              </div>
              {promoError && <div className="mt-1 text-[10px] text-red-600">{promoError}</div>}
              {appliedPromo && discountAmount > 0 && (
                <div className="mt-1.5 text-[10px] font-semibold text-[#7c3aed]">
                  ✓ {appliedPromo} applied — saving ₹{discountAmount}
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Selected 3D Berths / Seats
              </div>
              {selectedSeats.map((s) => (
                <div key={s.id} className="flex items-center justify-between">
                  <span className="text-zinc-700">
                    <strong className="font-mono-tech text-[#7c3aed]">{s.id}</strong> •{' '}
                    {CABIN_META[s.cabin].name}
                  </span>
                  <span className="font-mono-tech font-semibold text-[#0f0e17]">
                    ₹{s.price.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            <div className="my-4 space-y-2 border-t border-dashed border-violet-200 pt-3 text-xs">
              <div className="flex items-center justify-between text-zinc-500">
                <span>Base Fare</span>
                <span className="font-mono-tech font-semibold text-[#0f0e17]">
                  ₹{baseFare.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex items-center justify-between text-zinc-500">
                <span>GST (5%)</span>
                <span className="font-mono-tech font-semibold text-[#0f0e17]">
                  ₹{gstAmount.toLocaleString('en-IN')}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex items-center justify-between font-semibold text-[#7c3aed]">
                  <span>Offer ({appliedPromo})</span>
                  <span className="font-mono-tech">-₹{discountAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-violet-200 pt-2 text-sm font-bold text-[#0f0e17]">
                <span>{paymentMethod === 'cash' ? 'Cash Payable' : 'Total Payable'}</span>
                <span className="font-mono-tech text-lg text-[#7c3aed]">
                  ₹{totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="violet-btn flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-bold uppercase tracking-wider disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              {submitting
                ? 'Confirming Reservation...'
                : paymentMethod === 'cash'
                ? `Confirm Cash Booking • ₹${totalAmount.toLocaleString('en-IN')}`
                : `Pay & Confirm • ₹${totalAmount.toLocaleString('en-IN')}`}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
};
