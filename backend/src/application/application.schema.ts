import mongoose from "mongoose";

// Services offered by FASTagSeva. The simplified onboarding asks the customer
// to pick one of these; staff handle fulfilment afterwards.
export const SERVICE_TYPES = [
  "NEW_FASTAG",
  "REPLACEMENT_FASTAG",
  "COMMERCIAL_FASTAG",
  "KYC_KYV",
  "ANNUAL_PASS",
  "BLACKLIST_HOTLIST",
  "VRN_UPDATE",
  "E_NOTICE",
  "TAG_CLOSURE",
  "RECHARGE_ISSUE",
  "OTHER_SERVICE",
] as const;

// Dropdown options mirrored from fastagseva.in so both channels collect the
// same values.
export const VEHICLE_TYPES = [
  "Car, Jeep, Van, Tata ACE / Similar",
  "LCV, Bus, Truck, Lorry,Hcv",
] as const;

export const FASTAG_PROVIDERS = [
  "IDFC",
  "SBI",
  "BAJAJ",
  "AXIS",
  "BLACKBUCK BOSS",
  "ICICI",
  "LIVQUICK",
] as const;

const applicationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  // What the customer is asking for. Optional for backward compatibility with
  // applications created before the simplified flow existed.
  serviceType: { type: String, enum: SERVICE_TYPES, required: false },
  vehicle: { type: String, required: true },
  vehicleType: { type: String, enum: VEHICLE_TYPES, required: false },
  fastagProvider: { type: String, enum: FASTAG_PROVIDERS, required: false },
  // Engine/chassis are no longer collected (they come from the RC). The fields
  // stay in the schema only so legacy records keep what they already had.
  chasisNumber: { type: String, required: false },
  engineNumber: { type: String, required: false },
  // Free-text request detail (e.g. VRN to update, reason for closure).
  notes: { type: String, required: false },
  status: {
    type: String,
    enum: ["NOT SUBMITTED", "PENDING", "AGENT ASSIGNED", "REJECTED", "DONE"],
    default: "NOT SUBMITTED"
  },
  rcImage: { type: String, required: false },
  panImage: { type: String, required: false },
  vehicleFrontImage: { type: String, required: false },
  vehicleSideImage: { type: String, required: false }
}, { timestamps: true });

const Application = mongoose.model("Application", applicationSchema);

export { Application };