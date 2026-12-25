import mongoose from "mongoose";
import { type IUser } from "./user.dto";
import userSchema from "./user.schema";
import { Profile } from "../profile/profile.schema";
import bcrypt from "bcrypt";
import { createUserTokens } from "../common/services/passport-jwt.services";
import jwt from "jsonwebtoken";
import { loadConfig } from "../common/helper/config.helper";
import sendEmail from "../common/services/email.services";
import cloudinary from "../common/config/cloudinary.config";
import { uploadImage } from "../common/services/cloudinary.services";
import createHttpError from "http-errors";
loadConfig();

export const generateRefreshToken = (id: string, role: string): string => {
    return jwt.sign({ id, role }, process.env.JWT_REFRESH_SECRET as string, { expiresIn: "7d" });
  };  




export const createUser = async (data: IUser) => {
  const payload: Partial<IUser> & { active: boolean } = { ...data, active: true };
  // Email is optional; never store an empty string (it would collide on the
  // unique index).
  if (!payload.email) delete payload.email;
  const result = await userSchema.create(payload);

  // Persist the phone into the user's Profile so it is not lost after signup.
  // KYC fields (pancard, dateOfBirth) are filled in later from the Profile page.
  if (data.phone) {
    try {
      await Profile.findOneAndUpdate(
        { userId: result._id },
        { userId: result._id, phone: data.phone },
        { new: true, upsert: true }
      );
    } catch (err) {
      console.error("Failed to create profile for new user:", err);
    }
  }

  // Sign the user in right away so the client can go straight to the dashboard.
  const { password: _password, refreshToken: _rt, ...user } = result.toObject();
  const tokens = createUserTokens(result.toObject() as IUser);
  await userSchema.findByIdAndUpdate(result._id, { refreshToken: tokens.refreshToken });

  return { ...tokens, user };
};

export const updateUser = async (id: string, data: IUser) => {
  const result = await userSchema.findOneAndUpdate({ _id: id }, data, {
    new: true,
  });
  return result;
};

export const me = async (user: IUser) => {
  if (!user || !user._id) {
    throw createHttpError(401, 'User not authenticated');
  }
  const result = await userSchema.findById(user._id).select('-password').lean();
  if (!result) {
    throw createHttpError(404, 'User not found');
  }
  return result;
};

export const editUser = async (id: string, data: Partial<IUser>) => {
  const result = await userSchema.findOneAndUpdate({ _id: id }, data);
  return result;
};

export const deleteUser = async (id: string) => {
  const result = await userSchema.deleteOne({ _id: id });
  return result;
};

export const getUserById = async (id: string) => {
  const result = await userSchema.findById(id).lean();
  return result;
};

export const getAllUser = async () => {
  const result = await userSchema.find({}).lean();
  return result;
};

export const login = async (phone: string, password: string) => {
  const user = await userSchema.findOne({ phone });
  if (!user) {
    throw new Error('User not found');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new Error('Invalid password');
  }
  const refreshToken = jwt.sign(
    { id: user._id },
    process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
    { expiresIn: '7d' }
  );
  user.refreshToken = refreshToken;
  await user.save();

  return user;
};


export const getUserByEmail = async (email: string, withPassword = false) => {
  const query = userSchema.findOne({ email: email.trim() }).collation({ locale: 'en', strength: 2 });
  if (withPassword) query.select('+password');
  return await query.lean();
};

export const getUserByPhone = async (phone: string, withPassword = false) => {
  const query = userSchema.findOne({ phone: phone.trim() });
  if (withPassword) query.select('+password');
  return await query.lean();
};

export const updateUserToken = async (user: IUser, refreshToken: string) => {
  const result = await userSchema.findOneAndUpdate(
    { _id: user._id },
    { refreshToken },
    { new: true }
  );
  return result;
};

export const refreshToken = async (user: IUser, refreshToken: string) => {
  if (!refreshToken) throw new Error("No refresh token provided");

  // Identify the user by the presented refresh token rather than trusting
  // req.user (the access token may be missing or expired during refresh).
  const userData = await userSchema.findOne({ refreshToken });
  if (!userData) throw new Error("Invalid refresh token");

  const tokens = createUserTokens(userData as IUser);
  if (!tokens) throw new Error("Failed to create tokens");
  const newRefreshToken = tokens.refreshToken;

  // Rotate the refresh token on the token's actual owner.
  await userSchema.findByIdAndUpdate(userData._id, { refreshToken: newRefreshToken });

  return {
    accessToken: tokens.accessToken,
    refreshToken: newRefreshToken,
    user: {
      _id: userData._id,
      email: userData.email,
      phone: userData.phone,
      name: userData.name,
    },
  };
};


export const forgotPassword = async (email: string) => {
  // Case-insensitive: emails stored before the schema lowercased them may have capitals.
  const user = await userSchema
    .findOne({ email: email.trim() })
    .collation({ locale: 'en', strength: 2 });
  // Same response whether or not the account exists, so this endpoint can't
  // be used to discover which emails are registered.
  const genericResponse = { message: 'If an account exists for this email, a reset link has been sent.' };
  if (!user || !user.email) {
    return genericResponse;
  }

  try {
    const resetToken = jwt.sign({ id: user._id }, resetSecretFor(user.password), { expiresIn: '1h' });
    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(resetToken)}`;

    await sendEmail(
      user.email,
      "Reset your FASTagSeva password",
      `<p>Hi ${escapeHtml(user.name || '')},</p>
       <p>We received a request to reset your FASTagSeva password.</p>
       <p><a href="${resetLink}">Click here to set a new password</a>. This link expires in 1 hour and can be used once.</p>
       <p>If you did not ask for this, you can ignore this email.</p>`
    );

    return genericResponse;
  } catch (error) {
    console.error("Error sending password reset email:", error);
    throw createHttpError(502, 'Failed to send password reset email');
  }
};

// The reset token is signed with the secret plus the user's current password
// hash. Once the password changes, the hash changes and every earlier link
// stops working, so each link is single-use.
const resetSecretFor = (passwordHash: string) =>
  `${process.env.JWT_RESET_PASSWORD_SECRET as string}${passwordHash}`;

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

export const resetPassword = async (token: string, newPassword: string) => {
  const invalid = () => createHttpError(400, 'This reset link is invalid or has expired. Please request a new one.');

  // Read the user id first (unverified), then verify against that user's
  // current password hash.
  const unverified = jwt.decode(token) as { id?: string } | null;
  if (!unverified?.id || !mongoose.isValidObjectId(unverified.id)) throw invalid();

  const user = await userSchema.findById(unverified.id);
  if (!user) throw invalid();

  try {
    jwt.verify(token, resetSecretFor(user.password));
  } catch (error) {
    console.error('Invalid, expired or already-used password reset token');
    throw invalid();
  }

  user.password = newPassword;
  // Sign out other sessions on password reset.
  user.refreshToken = undefined as unknown as string;
  await user.save();
  return { message: 'Password reset successful' };
};

export const uploadUserImage = async (file: Express.Multer.File, userId: string) => {
  if (!file) throw createHttpError(400, "No file provided for upload");

  try {
    const url: string = await uploadImage(file, `users/${userId}/`);
    return { url };
  } catch (error) {
    console.error("Cloudinary upload failed for user image:", error);
    throw createHttpError(502, "Image upload failed. Please try again.");
  }
}