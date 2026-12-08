import dns from 'node:dns';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { TN_38_DISTRICTS } from './data/tnDistricts.js';
import { BookingModel } from './models/Booking.js';
import { BusServiceModel } from './models/BusService.js';
import { DistrictModel } from './models/District.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(STORE_DIR, 'store.json');

export const DEFAULT_FLEET_SERVICES = [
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
    departureSlot: 'evening',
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
    departureSlot: 'evening',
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
    departureSlot: 'morning',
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
    departureSlot: 'afternoon',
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
    departureSlot: 'night',
    amenities: ['Live Tracking', 'Private Curtain', 'Blankets', 'Water Bottle', 'M-Ticket'],
    regNumber: 'TN 01 CZ 9001',
    departure: '23:35',
    speed: 90,
    gate: 'Bay 01',
    mult: 1.12,
  },
];

let usingMongo = false;
let isAtlas = false;

function readJsonStore() {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { bookings: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return { bookings: [] };
  }
}

function writeJsonStore(data) {
  if (!fs.existsSync(STORE_DIR)) {
    fs.mkdirSync(STORE_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

async function seedMongoCollections() {
  // Upsert all 38 Tamil Nadu districts
  const districtOps = TN_38_DISTRICTS.map((d) => ({
    updateOne: {
      filter: { code: d.code },
      update: { $set: d },
      upsert: true,
    },
  }));
  await DistrictModel.bulkWrite(districtOps);

  // Upsert fleet services
  const serviceOps = DEFAULT_FLEET_SERVICES.map((s) => ({
    updateOne: {
      filter: { suffix: s.suffix },
      update: { $set: s },
      upsert: true,
    },
  }));
  await BusServiceModel.bulkWrite(serviceOps);

  console.log(
    `[DB Seed] Synced ${TN_38_DISTRICTS.length} Tamil Nadu districts & ${DEFAULT_FLEET_SERVICES.length} fleet services.`
  );
}

export async function connectDatabase() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/busbooking';
  isAtlas = mongoUri.startsWith('mongodb+srv://');
  if (isAtlas) {
    // Fix Windows/ISP Node c-ares SRV lookup failures (querySrv ECONNREFUSED)
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch {
      // ignore if DNS override unavailable
    }
  }
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
    usingMongo = true;
    console.log(
      `[DB] Connected to ${isAtlas ? 'MongoDB Atlas' : 'MongoDB'} (${mongoose.connection.name})`
    );
    await seedMongoCollections();
  } catch (err) {
    usingMongo = false;
    if (!fs.existsSync(STORE_PATH)) {
      writeJsonStore({ bookings: [] });
    }
    console.log(
      `[DB] Could not reach MongoDB (${err.message}). Using local JSON store until MONGO_URI is configured.`
    );
  }
}

export function getDbStatus() {
  return {
    engine: usingMongo
      ? isAtlas
        ? 'MongoDB Atlas'
        : 'MongoDB Local'
      : 'Local Store (Set MONGO_URI for Atlas)',
    connected: true,
    atlas: isAtlas && usingMongo,
    districtsCount: TN_38_DISTRICTS.length,
  };
}

export async function listDistricts() {
  if (usingMongo) {
    const docs = await DistrictModel.find().sort({ city: 1 }).lean();
    if (docs.length === 38) return docs;
  }
  return [...TN_38_DISTRICTS].sort((a, b) => a.city.localeCompare(b.city));
}

export async function listBusServices() {
  if (usingMongo) {
    const docs = await BusServiceModel.find().sort({ suffix: 1 }).lean();
    if (docs.length > 0) return docs;
  }
  return DEFAULT_FLEET_SERVICES;
}

export async function listBookings(phoneFilter) {
  if (usingMongo) {
    const query = phoneFilter
      ? { phone: { $regex: phoneFilter.replace(/[^\d+]/g, ''), $options: 'i' } }
      : {};
    return BookingModel.find(query).sort({ createdAt: -1 }).lean();
  }
  const store = readJsonStore();
  let rows = [...store.bookings];
  if (phoneFilter) {
    const clean = phoneFilter.replace(/\D/g, '');
    rows = rows.filter((b) => String(b.phone || '').replace(/\D/g, '').includes(clean));
  }
  return rows.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getBookedSeatsForBus(busId) {
  if (usingMongo) {
    const docs = await BookingModel.find({ busId }, { seatIds: 1 }).lean();
    return docs.flatMap((d) => d.seatIds || []);
  }
  const store = readJsonStore();
  return store.bookings
    .filter((b) => b.busId === busId)
    .flatMap((b) => b.seatIds || b.seats.map((s) => s.id));
}

export async function getBookedSeatMap() {
  const all = await listBookings();
  const map = {};
  for (const b of all) {
    const id = b.busId || b.route?.id;
    if (!id) continue;
    const ids = b.seatIds || (b.seats || []).map((s) => s.id);
    if (!map[id]) map[id] = [];
    map[id].push(...ids);
  }
  return map;
}

export async function createBookingRecord(payload) {
  const busId = payload.route.id;
  const seatIds = payload.seats.map((s) => s.id);

  const alreadyBooked = new Set(await getBookedSeatsForBus(busId));
  const conflict = seatIds.find((id) => alreadyBooked.has(id));
  if (conflict) {
    const err = new Error(`Seat ${conflict} was just booked by another passenger.`);
    err.statusCode = 409;
    throw err;
  }

  const record = {
    ...payload,
    busId,
    seatIds,
    createdAt: payload.createdAt || new Date().toISOString(),
  };

  if (usingMongo) {
    const doc = await BookingModel.create(record);
    return doc.toObject();
  }

  const store = readJsonStore();
  store.bookings.unshift(record);
  writeJsonStore(store);
  return record;
}

export async function deleteBookingByPnr(pnr) {
  if (usingMongo) {
    const res = await BookingModel.findOneAndDelete({ pnr }).lean();
    return Boolean(res);
  }
  const store = readJsonStore();
  const before = store.bookings.length;
  store.bookings = store.bookings.filter((b) => b.pnr !== pnr);
  if (store.bookings.length === before) return false;
  writeJsonStore(store);
  return true;
}

export async function clearAllBookings() {
  if (usingMongo) {
    await BookingModel.deleteMany({});
    return;
  }
  writeJsonStore({ bookings: [] });
}
