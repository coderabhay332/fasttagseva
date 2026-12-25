import { Profile } from "./profile.schema";
import { IProfile } from "./profile.dto";
import { uploadImage } from "../common/services/cloudinary.services";
import createHttpError from "http-errors";

export const getProfile = async (userId: string) => {
  const profile = await Profile.findOne({ userId });
  return profile;
};

export const updateProfile = async (
    userId: string,
    profileData: Partial<IProfile>
) => {
  
    const updated = await Profile.findOneAndUpdate(
      { userId },
      { userId, ...profileData },
      { new: true, upsert: true }
    );

    return updated;     
};

export const uploadPanimage = async (file: Express.Multer.File, userId: string) => {
  if (!file) throw createHttpError(400, "No file provided for upload");

  try {
    const url: string = await uploadImage(file, `users/${userId}/`);
    return { url };
  } catch (error) {
    console.error("Cloudinary upload failed for profile image:", error);
    throw createHttpError(502, "Image upload failed. Please try again.");
  }
}