import { DistrictInfo, TAMIL_NADU_38_DISTRICTS } from './tnDistricts';

export type CabinId = 'first' | 'business' | 'economy';

export interface StopPoint {
  name: string;
  time: string;
  landmark: string;
}

export type CityInfo = DistrictInfo;
export const TAMIL_NADU_CITIES: DistrictInfo[] = TAMIL_NADU_38_DISTRICTS;

export type DepartureSlot = 'morning' | 'afternoon' | 'evening' | 'night';

export interface BusRoute {
  id: string;
  code: string;
  regNumber: string;
  operator: string;
  busTypeLabel: string;
  isPrimo: boolean;
  isAC: boolean;
  hasSleeper: boolean;
  hasSeater: boolean;
  rating: number;
  reviewCount: number;
  departureSlot: DepartureSlot;
  amenities: string[];
  originCode: string;
  originCity: string;
  originTamil: string;
  originTerminal: string;
  destCode: string;
  destCity: string;
  destTamil: string;
  destTerminal: string;
  departure: string;
  arrival: string;
  duration: string;
  durationMinutes: number;
  distance: string;
  highway: string;
  liveSpeedKmh: number;
  liveLocation: string;
  nextToll: string;
  gate: string;
  coachName: string;
  dateLabel: string;
  travelDateISO: string;
  priceMultiplier: number;
  boardingPoints: StopPoint[];
  droppingPoints: StopPoint[];
}

export interface CabinMeta {
  id: CabinId;
  name: string;
  subtitle: string;
  badge: string;
  priceFrom: number;
  zCenter: number;
  cameraOffset: { x: number; y: number; z: number };
  lookAtOffset: { x: number; y: number; z: number };
  labelPos: { x: number; y: number; z: number };
  pitch: string;
  width: string;
  recline: string;
  amenities: string[];
}

export interface SeatData {
  id: string;
  row: number;
  col: string;
  cabin: CabinId;
  berthType: 'Private Sleeper' | 'AC Sleeper Berth' | 'Semi-Sleeper Pushback';
  deck: 'Lower Deck' | 'Lounge Deck';
  position: { x: number; y: number; z: number };
  yaw: number;
  price: number;
  occupied: boolean;
  ladiesOnly?: boolean;
  windowSeat: boolean;
  legroom: string;
  recline: string;
  width: string;
  features: string[];
}

export interface PassengerForm {
  seatId: string;
  name: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
}

export type PaymentMethod = 'cash' | 'upi' | 'card' | 'netbanking';

export interface BookingRecord {
  pnr: string;
  createdAt: string;
  route: BusRoute;
  seats: SeatData[];
  passengers: PassengerForm[];
  phone: string;
  email: string;
  boardingPoint: string;
  droppingPoint: string;
  paymentMethod: PaymentMethod;
  paymentStatus: 'Paid' | 'Cash on Boarding';
  cashDetails?: {
    collectionMode: 'Pay Conductor on Bus' | 'Terminal Counter Cash';
    counterLocation: string;
    cashNote: string;
  };
  promoCode?: string;
  discountAmount?: number;
  baseFare: number;
  gstAmount: number;
  totalAmount: number;
}

export const CABIN_META: Record<CabinId, CabinMeta> = {
  first: {
    id: 'first',
    name: 'VIP Sleeper Suite',
    subtitle: 'Private AC Cabin Berths',
    badge: '4 Enclosed Suites',
    priceFrom: 1650,
    zCenter: -6.4,
    cameraOffset: { x: 0, y: 11.2, z: -6.2 },
    lookAtOffset: { x: 0, y: 0.4, z: -6.4 },
    labelPos: { x: -3.2, y: 2.3, z: -6.4 },
    pitch: '76" Full Berth',
    width: '28" Memory Foam',
    recline: '180° Flat Bed',
    amenities: ['Privacy Curtain + Door', 'Warm Brass Lamp', '16" Route TV + Movies', 'Blanket & Water'],
  },
  business: {
    id: 'business',
    name: 'AC Sleeper Lounge',
    subtitle: '1+2 Luxury Semi-Bed Pods',
    badge: '12 Executive Pods',
    priceFrom: 1150,
    zCenter: 0.3,
    cameraOffset: { x: 0, y: 11.8, z: 0.5 },
    lookAtOffset: { x: 0, y: 0.4, z: 0.3 },
    labelPos: { x: 3.2, y: 2.3, z: 0.3 },
    pitch: '50" Calf Support',
    width: '22" Leather',
    recline: '155° Deep Sleep',
    amenities: ['Individual Reading Lamp', 'Live GPS Display', 'USB-C + 230V Socket', 'Fresh Pillow & Shawl'],
  },
  economy: {
    id: 'economy',
    name: 'AC Pushback',
    subtitle: '2+2 Multi-Axle Seating',
    badge: '24 Touring Seats',
    priceFrom: 650,
    zCenter: 7.4,
    cameraOffset: { x: 0, y: 12.6, z: 7.6 },
    lookAtOffset: { x: 0, y: 0.4, z: 7.4 },
    labelPos: { x: -3.2, y: 2.3, z: 7.4 },
    pitch: '36" Legroom',
    width: '19" Pushback',
    recline: '130° Recline',
    amenities: ['Seatback Entertainment', '5G Highway Wi-Fi', 'Charging Point', 'AC Louver + Track'],
  },
};

function addMinutesToTime(hhmm: string, deltaMin: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (((h * 60 + m + deltaMin) % 1440) + 1440) % 1440;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function calcDistanceKm(a: DistrictInfo, b: DistrictInfo): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * sinDLon * sinDLon;
  const straight = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.max(65, Math.round(straight * 1.24));
}

export function formatReadableDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function generateDynamicBuses(
  originCode: string,
  destCode: string,
  travelDateISO: string,
  districts: DistrictInfo[] = TAMIL_NADU_38_DISTRICTS
): BusRoute[] {
  const findDistrict = (key: string) => {
    const k = String(key || '').trim().toUpperCase();
    return (
      districts.find((c) => c.code.toUpperCase() === k) ||
      districts.find((c) => c.city.toUpperCase() === k)
    );
  };
  const origin = findDistrict(originCode) ?? districts[0];
  const dest = findDistrict(destCode) ?? districts[1];

  const distKm = calcDistanceKm(origin, dest);
  const baseMinutes = Math.max(60, Math.round((distKm / 58) * 60));
  const dateLabel = formatReadableDate(travelDateISO);
  const distanceRatio = Math.max(0.45, Math.min(1.55, distKm / 420));

  const services = [
    {
      suffix: '104',
      coachName: 'Vespera Primo Volvo 9600',
      operator: 'VESPERA PRIMO • VOLVO 9600 MULTI-AXLE',
      busTypeLabel: 'A/C Sleeper & Semi-Sleeper (2+1 / 2+2)',
      isPrimo: true,
      isAC: true,
      hasSleeper: true,
      hasSeater: true,
      rating: 4.8,
      reviewCount: 1480,
      departureSlot: 'evening' as DepartureSlot,
      amenities: ['Live Tracking', 'Blankets', 'Charging Point', 'Water Bottle', 'M-Ticket'],
      regNumber: 'TN 01 AN 4509',
      departure: '21:30',
      speed: 84,
      gate: 'Bay 04',
      mult: 1.0,
    },
    {
      suffix: '208',
      coachName: 'Vespera Pandiyan Scania',
      operator: 'VESPERA LUXURY • SCANIA METROLINK HD',
      busTypeLabel: 'Volvo Multi-Axle A/C Sleeper Suite',
      isPrimo: true,
      isAC: true,
      hasSleeper: true,
      hasSeater: false,
      rating: 4.7,
      reviewCount: 960,
      departureSlot: 'evening' as DepartureSlot,
      amenities: ['Live Tracking', 'Pillow + Shawl', 'Reading Lamp', 'CCTV', 'M-Ticket'],
      regNumber: 'TN 38 CQ 8821',
      departure: '22:15',
      speed: 88,
      gate: 'Bay 07',
      mult: 1.08,
    },
    {
      suffix: '312',
      coachName: 'Vespera Day Cruiser',
      operator: 'VESPERA EXPRESS • BHARATBENZ GLIDER',
      busTypeLabel: 'A/C Pushback Seater + Lounge',
      isPrimo: false,
      isAC: true,
      hasSleeper: false,
      hasSeater: true,
      rating: 4.4,
      reviewCount: 620,
      departureSlot: 'morning' as DepartureSlot,
      amenities: ['Live Tracking', 'USB-C Fast Charge', '5G Wi-Fi', 'M-Ticket'],
      regNumber: 'TN 45 BX 1904',
      departure: '06:45',
      speed: 79,
      gate: 'Bay 02',
      mult: 0.88,
    },
    {
      suffix: '419',
      coachName: 'Vespera Cauvery Afternoon',
      operator: 'VESPERA EXPRESS • VOLVO B11R',
      busTypeLabel: 'A/C Semi-Sleeper + Sleeper',
      isPrimo: false,
      isAC: true,
      hasSleeper: true,
      hasSeater: true,
      rating: 4.3,
      reviewCount: 415,
      departureSlot: 'afternoon' as DepartureSlot,
      amenities: ['Live Tracking', 'Charging Point', 'CCTV', 'M-Ticket'],
      regNumber: 'TN 58 DQ 7712',
      departure: '14:20',
      speed: 81,
      gate: 'Bay 09',
      mult: 0.94,
    },
    {
      suffix: '525',
      coachName: 'Vespera Midnight Sleeper',
      operator: 'VESPERA PRIMO • NIGHT SLEEPER',
      busTypeLabel: 'A/C Sleeper Suites (1+1 / 1+2)',
      isPrimo: true,
      isAC: true,
      hasSleeper: true,
      hasSeater: false,
      rating: 4.9,
      reviewCount: 2140,
      departureSlot: 'night' as DepartureSlot,
      amenities: ['Live Tracking', 'Private Curtain', 'Blankets', 'Water Bottle', 'M-Ticket'],
      regNumber: 'TN 01 CZ 9001',
      departure: '23:35',
      speed: 90,
      gate: 'Bay 01',
      mult: 1.12,
    },
  ];

  return services.map((svc, idx) => {
    const durMin = baseMinutes + (idx % 3) * 15;
    const hrs = Math.floor(durMin / 60);
    const mins = durMin % 60;
    const arrival = addMinutesToTime(svc.departure, durMin);
    const highwayText = `${origin.highway.split('•')[0].trim()} → ${dest.highway.split('•')[0].trim()}`;

    return {
      id: `${origin.code}-${dest.code}-${travelDateISO}-${svc.suffix}`,
      code: `TN-EXP ${svc.suffix}`,
      regNumber: svc.regNumber,
      operator: svc.operator,
      busTypeLabel: svc.busTypeLabel,
      isPrimo: svc.isPrimo,
      isAC: svc.isAC,
      hasSleeper: svc.hasSleeper,
      hasSeater: svc.hasSeater,
      rating: svc.rating,
      reviewCount: svc.reviewCount,
      departureSlot: svc.departureSlot,
      amenities: svc.amenities,
      originCode: origin.code,
      originCity: origin.city,
      originTamil: origin.tamil,
      originTerminal: origin.terminal,
      destCode: dest.code,
      destCity: dest.city,
      destTamil: dest.tamil,
      destTerminal: dest.terminal,
      departure: svc.departure,
      arrival,
      duration: `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`,
      durationMinutes: durMin,
      distance: `${distKm} km`,
      highway: highwayText,
      liveSpeedKmh: svc.speed,
      liveLocation: `Cruising ${origin.city} Highway`,
      nextToll: `${dest.city} Bypass Toll (26 min)`,
      gate: svc.gate,
      coachName: svc.coachName,
      dateLabel,
      travelDateISO,
      priceMultiplier: distanceRatio * svc.mult,
      boardingPoints: origin.boardingStops.map((s) => ({
        name: s.name,
        time: addMinutesToTime(svc.departure, s.offsetMin),
        landmark: s.landmark,
      })),
      droppingPoints: dest.boardingStops.map((s) => ({
        name: s.name,
        time: addMinutesToTime(arrival, s.offsetMin),
        landmark: s.landmark,
      })),
    };
  });
}

export const BUS_ROUTES: BusRoute[] = generateDynamicBuses(
  'MAA',
  'IXM',
  new Date().toISOString().slice(0, 10)
);

const DEFAULT_OCCUPIED: string[] = [];

const LADIES_RESERVED = new Set<string>();

function roundToTen(val: number): number {
  return Math.round(val / 10) * 10;
}

export function createBusSeats(
  route?: BusRoute,
  extraBookedIds: string[] = []
): SeatData[] {
  const mult = route?.priceMultiplier ?? 1;
  const occupiedSet = new Set([...DEFAULT_OCCUPIED, ...extraBookedIds]);

  const seats: SeatData[] = [];

  const firstRows = [-8.1, -4.7];
  firstRows.forEach((z, idx) => {
    const row = idx + 1;
    const configs: Array<{ id: string; col: string; x: number; yaw: number }> = [
      { id: `L${row}`, col: 'L', x: -1.32, yaw: -0.06 },
      { id: `U${row}`, col: 'U', x: 1.32, yaw: 0.06 },
    ];
    configs.forEach(({ id, col, x, yaw }) => {
      seats.push({
        id,
        row,
        col,
        cabin: 'first',
        berthType: 'Private Sleeper',
        deck: 'Lower Deck',
        position: { x, y: 0.55, z },
        yaw,
        price: roundToTen(1650 * mult),
        occupied: occupiedSet.has(id),
        ladiesOnly: LADIES_RESERVED.has(id),
        windowSeat: true,
        legroom: '76" Full Berth',
        recline: '180° Flat Bed',
        width: '28" Plush',
        features: ['Private Cabin', 'Warm Table Lamp', '16" Route OLED', 'Pillow + Blanket'],
      });
    });
  });

  const bizRows = [-2.1, -0.5, 1.1, 2.7];
  bizRows.forEach((z, idx) => {
    const row = idx + 3;
    const configs: Array<{ col: string; x: number; yaw: number; windowSeat: boolean }> = [
      { col: 'A', x: -1.48, yaw: -0.18, windowSeat: true },
      { col: 'D', x: 0.52, yaw: 0.14, windowSeat: false },
      { col: 'K', x: 1.56, yaw: 0.18, windowSeat: true },
    ];
    configs.forEach(({ col, x, yaw, windowSeat }) => {
      const id = `S${row}${col}`;
      seats.push({
        id,
        row,
        col,
        cabin: 'business',
        berthType: 'AC Sleeper Berth',
        deck: 'Lounge Deck',
        position: { x, y: 0.55, z },
        yaw,
        price: roundToTen((windowSeat ? 1250 : 1150) * mult),
        occupied: occupiedSet.has(id),
        ladiesOnly: LADIES_RESERVED.has(id),
        windowSeat,
        legroom: '50" Calf Rest',
        recline: '155° Deep Sleep',
        width: '22" Nappa',
        features: ['Privacy Shell', 'Reading Lamp', '13" Live Screen', '230V + USB-C'],
      });
    });
  });

  const econRows = [4.7, 5.85, 7.0, 8.15, 9.3, 10.45];
  econRows.forEach((z, idx) => {
    const row = idx + 7;
    const configs: Array<{ col: string; x: number; windowSeat: boolean }> = [
      { col: 'A', x: -1.62, windowSeat: true },
      { col: 'B', x: -0.82, windowSeat: false },
      { col: 'C', x: 0.82, windowSeat: false },
      { col: 'D', x: 1.62, windowSeat: true },
    ];
    configs.forEach(({ col, x, windowSeat }) => {
      const id = `${row}${col}`;
      seats.push({
        id,
        row,
        col,
        cabin: 'economy',
        berthType: 'Semi-Sleeper Pushback',
        deck: 'Lower Deck',
        position: { x, y: 0.55, z },
        yaw: 0,
        price: roundToTen((windowSeat ? 720 : 650) * mult),
        occupied: occupiedSet.has(id),
        ladiesOnly: LADIES_RESERVED.has(id),
        windowSeat,
        legroom: '36" Pushback',
        recline: '130° Comfort',
        width: '19" Ergonomic',
        features: ['Live GPS Display', '5G Highway Wi-Fi', 'USB Charging', windowSeat ? 'Highway Window' : 'Aisle Access'],
      });
    });
  });

  return seats;
}
