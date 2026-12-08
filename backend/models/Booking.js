import mongoose from 'mongoose';

const PassengerSchema = new mongoose.Schema(
  {
    seatId: { type: String, required: true },
    name: { type: String, required: true },
    age: { type: String, required: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male' },
  },
  { _id: false }
);

const CashDetailsSchema = new mongoose.Schema(
  {
    collectionMode: { type: String },
    counterLocation: { type: String },
    cashNote: { type: String },
  },
  { _id: false }
);

const BookingSchema = new mongoose.Schema(
  {
    pnr: { type: String, required: true, unique: true, index: true },
    busId: { type: String, required: true, index: true },
    route: { type: mongoose.Schema.Types.Mixed, required: true },
    seats: { type: [mongoose.Schema.Types.Mixed], required: true },
    seatIds: { type: [String], required: true },
    passengers: { type: [PassengerSchema], required: true },
    phone: { type: String, required: true },
    email: { type: String, default: '' },
    boardingPoint: { type: String, required: true },
    droppingPoint: { type: String, required: true },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'card', 'netbanking'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Cash on Boarding'],
      required: true,
    },
    cashDetails: { type: CashDetailsSchema },
    promoCode: { type: String },
    discountAmount: { type: Number, default: 0 },
    baseFare: { type: Number, required: true },
    gstAmount: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
  },
  { timestamps: true }
);

export const BookingModel =
  mongoose.models.Booking ||
  mongoose.model('Booking', BookingSchema, 'booking details');
