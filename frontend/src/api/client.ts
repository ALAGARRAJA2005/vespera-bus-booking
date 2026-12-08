import {
  BookingRecord,
  BusRoute,
  CityInfo,
  generateDynamicBuses,
  TAMIL_NADU_CITIES,
} from '../data/busData';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

function apiUrl(path: string): string {
  // In Vite dev, relative `/api/...` uses the proxy cleanly;
  // in separate production hosting, `VITE_API_URL` targets the deployed backend.
  return API_BASE && import.meta.env.PROD ? `${API_BASE}${path}` : path;
}

export interface DbStatus {
  engine: string;
  connected: boolean;
  atlas?: boolean;
  districtsCount?: number;
}

export async function fetchApiHealth(): Promise<DbStatus | null> {
  try {
    const res = await fetch(apiUrl('/api/health'));
    if (!res.ok) return null;
    const data = await res.json();
    return data.db ?? null;
  } catch {
    return null;
  }
}

export async function fetchDistricts(): Promise<CityInfo[]> {
  try {
    const res = await fetch(apiUrl('/api/districts'));
    if (!res.ok) throw new Error('Failed to load districts');
    const data = await res.json();
    if (Array.isArray(data.districts) && data.districts.length > 0) {
      return data.districts;
    }
    return TAMIL_NADU_CITIES;
  } catch {
    return TAMIL_NADU_CITIES;
  }
}

export async function fetchBuses(
  from: string,
  to: string,
  date: string
): Promise<{ buses: BusRoute[]; bookedSeatsByBus: Record<string, string[]>; db?: DbStatus }> {
  try {
    const params = new URLSearchParams({ from, to, date });
    const res = await fetch(apiUrl(`/api/buses?${params.toString()}`));
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    const firstBus = Array.isArray(data.buses) ? data.buses[0] : null;
    if (
      !firstBus ||
      firstBus.originCode !== from ||
      firstBus.destCode !== to
    ) {
      return {
        buses: generateDynamicBuses(from, to, date),
        bookedSeatsByBus: data.bookedSeatsByBus ?? {},
        db: data.db,
      };
    }
    return data;
  } catch {
    return {
      buses: generateDynamicBuses(from, to, date),
      bookedSeatsByBus: {},
    };
  }
}

export async function fetchBusBookedSeats(busId: string): Promise<string[]> {
  try {
    const res = await fetch(apiUrl(`/api/buses/${encodeURIComponent(busId)}/seats`));
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.bookedIds) ? data.bookedIds : [];
  } catch {
    return [];
  }
}

export async function fetchBookings(phone?: string): Promise<{
  bookings: BookingRecord[];
  bookedSeatsByBus: Record<string, string[]>;
}> {
  try {
    const path = phone ? `/api/bookings?phone=${encodeURIComponent(phone)}` : '/api/bookings';
    const res = await fetch(apiUrl(path));
    if (!res.ok) throw new Error('Failed to load bookings');
    return await res.json();
  } catch {
    return { bookings: [], bookedSeatsByBus: {} };
  }
}

export async function createBooking(record: BookingRecord): Promise<BookingRecord> {
  const res = await fetch(apiUrl('/api/bookings'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Booking failed');
  }
  return data.booking;
}

export async function cancelBookingByPnr(pnr: string): Promise<boolean> {
  try {
    const res = await fetch(apiUrl(`/api/bookings/${encodeURIComponent(pnr)}`), {
      method: 'DELETE',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function clearBookingsApi(): Promise<void> {
  try {
    await fetch(apiUrl('/api/bookings'), { method: 'DELETE' });
  } catch {
    // ignore offline fallback
  }
}
