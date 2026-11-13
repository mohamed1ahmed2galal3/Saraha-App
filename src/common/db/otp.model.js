import { model, Schema } from "mongoose";

const schema = new Schema({
  code: {
    type: String,
    required: true,
    length: 6,
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 }, // This will automatically delete the document after the specified time
  },
});

export const OTP = model("OTP", schema);
