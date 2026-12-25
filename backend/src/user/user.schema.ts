import mongoose, { model, Schema } from "mongoose";
import { type IUser } from "./user.dto";
import bcrypt from "bcrypt";


const hashPassword = async (password: string) => {
    const hash = await bcrypt.hash(password, 12);
    return hash;
  };

const userSchema = new Schema<IUser>({
    name: {
        type: String,
        required: true,
      },
      // Login identifier is the mobile number (10 digits, no country code).
      phone: {
        type: String,
        required: true,
        unique: true,
        sparse: true,
        trim: true,
      },
      // Email is optional contact info. sparse lets many users omit it
      // without colliding on the unique index.
      email: {
        type: String,
        unique: true,
        sparse: true,
        trim: true,
        lowercase: true,
      },
      password: {
        type: String,
        required: true,
      },
      role: {
        type: String,
        enum: ["USER", "ADMIN"],
        default: "USER",
      },

     payment: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment", // Assuming Payment is the model name for payments
     }],
        refreshToken: {
          type: String
       }
});
 

userSchema.pre("save", async function (next) {
    if (this.isModified("password")) {
      (this as any).password = await hashPassword((this as any).password);
    }
    next();
  });
  
  export default model<IUser>("User", userSchema);
  