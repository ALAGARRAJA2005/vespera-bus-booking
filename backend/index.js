import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {
  clearAllBookings,
  connectDatabase,
  createBookingRecord,
  deleteBookingByPnr,
  getBookedSeatMap,
  getBookedSeatsForBus,
  getDbStatus,
  listBookings,
  listBusServices,
  listDistricts,
} from './db.js';
import { generateServerBuses } from './services/busGenerator.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '0.0.0.0';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

app.use(
  cors({
    origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',').map((s) => s.trim()),
  })
);
app.use(express.json());

// Root info
app.get('/', (_req, res) => {
  res.json({
    service: 'Vespera Tamil Nadu Bus Backend API',
    endpoints: ['/api/health', '/api/districts', '/api/buses', '/api/bookings'],
  });
});

// Health & MongoDB Atlas Status
app.get('/api/health', async (_req, res) => {
  const bookings = await listBookings();
  res.json({
    ok: true,
    service: 'Vespera Tamil Nadu Bus API',
    db: getDbStatus(),
    bookingsCount: bookings.length,
    timestamp: new Date().toISOString(),
  });
});

// All 38 Tamil Nadu Districts from MongoDB
app.get('/api/districts', async (_req, res) => {
  try {
    const districts = await listDistricts();
    res.json({ count: districts.length, districts });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load districts' });
  }
});

// Search Buses across any of the 38 districts
app.get('/api/buses', async (req, res) => {
  try {
    const from = String(req.query.from || 'MAA').toUpperCase();
    const to = String(req.query.to || 'IXM').toUpperCase();
    const date = String(req.query.date || new Date().toISOString().slice(0, 10));

    const [districts, services, bookedMap] = await Promise.all([
      listDistricts(),
      listBusServices(),
      getBookedSeatMap(),
    ]);

    const buses = generateServerBuses(from, to, date, districts, services);
    res.json({
      buses,
      bookedSeatsByBus: bookedMap,
      db: getDbStatus(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load buses' });
  }
});

// Booked seats for a specific bus
app.get('/api/buses/:busId/seats', async (req, res) => {
  try {
    const bookedIds = await getBookedSeatsForBus(req.params.busId);
    res.json({ busId: req.params.busId, bookedIds });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch seat status' });
  }
});

// List bookings (optionally filtered by phone)
app.get('/api/bookings', async (req, res) => {
  try {
    const phone = req.query.phone ? String(req.query.phone) : undefined;
    const bookings = await listBookings(phone);
    const bookedSeatsByBus = await getBookedSeatMap();
    res.json({ bookings, bookedSeatsByBus });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load bookings' });
  }
});

// Create a booking in MongoDB Atlas
app.post('/api/bookings', async (req, res) => {
  try {
    const payload = req.body;
    if (!payload?.route?.id || !Array.isArray(payload?.seats) || payload.seats.length === 0) {
      return res.status(400).json({ error: 'Route and at least one seat are required.' });
    }
    const created = await createBookingRecord(payload);
    res.status(201).json({ booking: created });
  } catch (err) {
    const code = err.statusCode || 500;
    res.status(code).json({ error: err.message || 'Failed to create booking' });
  }
});

// Cancel a booking by PNR
app.delete('/api/bookings/:pnr', async (req, res) => {
  try {
    const removed = await deleteBookingByPnr(req.params.pnr);
    if (!removed) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    res.json({ ok: true, pnr: req.params.pnr });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to cancel booking' });
  }
});

app.delete('/api/bookings', async (_req, res) => {
  try {
    await clearAllBookings();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to clear bookings' });
  }
});

connectDatabase().then(() => {
  const server = app.listen(PORT, HOST, () => {
    console.log(`[Backend API] Listening on http://${HOST}:${PORT}`);
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[Backend API] Port ${PORT} is already in use. Stop the existing server or change PORT in backend/.env.`
      );
      process.exit(1);
    }
    throw err;
  });
});
