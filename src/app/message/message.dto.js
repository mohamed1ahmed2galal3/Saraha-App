import { Types } from "mongoose";
import z from "zod";

export const sendMessageDto = z.object({
  content: z
    .string()
    .min(1, "Content is required")
    .max(200, "Content must be less than 200 characters")
    .trim(),
  receiverId: z.string().refine(
    (val) => {
      return Types.ObjectId.isValid(val);
    },
    { message: "Invalid receiverId" },
  ),
});
