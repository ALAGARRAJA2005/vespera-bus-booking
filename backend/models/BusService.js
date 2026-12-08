import mongoose from 'mongoose';

const BusServiceSchema = new mongoose.Schema(
  {
    suffix: { type: String, required: true, unique: true },
    coachName: { type: String, required: true },
    operator: { type: String, required: true },
    busTypeLabel: { type: String, required: true },
    isPrimo: { type: Boolean, default: false },
    isAC: { type: Boolean, default: true },
    hasSleeper: { type: Boolean, default: true },
    hasSeater: { type: Boolean, default: true },
    rating: { type: Number, required: true },
    reviewCount: { type: Number, required: true },
    departureSlot: {
      type: String,
      enum: ['morning', 'afternoon', 'evening', 'night'],
      required: true,
    },
    amenities: { type: [String], default: [] },
    regNumber: { type: String, required: true },
    departure: { type: String, required: true },
    speed: { type: Number, required: true },
    gate: { type: String, required: true },
    mult: { type: Number, default: 1 },
  },
  { timestamps: true }
);

export const BusServiceModel =
  mongoose.models.BusService || mongoose.model('BusService', BusServiceSchema);
