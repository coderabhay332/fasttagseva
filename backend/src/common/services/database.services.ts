import mongoose from "mongoose";

export const initDB = async (): Promise<boolean> => {
  return await new Promise((resolve, reject) => {
    const mongodbUri = process.env.MONGODB_URI ?? "";

    if (mongodbUri === "") throw new Error("mongod db uri not found!");
    // mongoose.set("debug", true);
    mongoose.set("strictQuery", false);
    mongoose
      .connect(mongodbUri)
      .then(async () => {
        console.log("DB Connected!");
        await ensureUserIndexes();
        resolve(true);
      })
      .catch(reject);
  });
};

// Login moved from email to mobile number, and email became optional. The old
// `email_1` index was unique but NOT sparse, so it would reject a second user
// without an email. Replace it with the sparse one declared on the schema.
// Best-effort and idempotent: failures are logged, never fatal.
const ensureUserIndexes = async () => {
  try {
    const { default: User } = await import("../../user/user.schema");
    const indexes = await User.collection.indexes();
    const legacyEmail = indexes.find((i) => i.name === "email_1" && !i.sparse);
    if (legacyEmail) {
      await User.collection.dropIndex("email_1");
      console.log("Dropped legacy non-sparse email index");
    }
    await User.createIndexes();
  } catch (err) {
    console.error("User index sync failed (check for duplicate phone numbers):", err);
  }
};
