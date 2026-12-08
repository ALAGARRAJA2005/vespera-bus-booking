import mongoose from 'mongoose';

const StopTemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    offsetMin: { type: Number, required: true },
    landmark: { type: String, required: true },
  },
  { _id: false }
);

const DistrictSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    city: { type: String, required: true },
    tamil: { type: String, required: true },
    terminal: { type: String, required: true },
    highway: { type: String, required: true },
    lat: { type: Number, required: true },
    lon: { type: Number, required: true },
    boardingStops: { type: [StopTemplateSchema], required: true },
  },
  { timestamps: true }
);

export const DistrictModel =
  mongoose.models.District || mongoose.model('District', DistrictSchema);
