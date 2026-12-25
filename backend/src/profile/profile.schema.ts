import { model, Schema } from "mongoose";
import { IProfile } from "./profile.dto";

const profileSchema = new Schema<IProfile>({
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    phone: { type: String, required: true },
    pancard: { type: String },
    pancardNumber: { type: String },
    dateOfBirth: { type: String },
    // Customer's primary vehicle registration number (uppercase, no spaces).
    vehicleNumber: { type: String },
});

export const Profile = model<IProfile>("Profile", profileSchema);