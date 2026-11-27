import { fileTypeFromBuffer } from "file-type";
import fs from "fs";
import { AppError } from "../common/error/error.js";

// Middleware to validate file type by magic number (file signatures)
export const fileValidation = async (req, res, next) => {
  try {
    // get the file path
    const filePath = req.file.path;
    // read the file and return buffer
    const buffer = fs.readFileSync(filePath);
    // get the file type
    const type = await fileTypeFromBuffer(buffer);
    // validate
    const allowedTypes = ["image/jpeg", "image/png"];
    if (!type || !allowedTypes.includes(type.mime)) {
      fs.unlinkSync(filePath);
      return next(new AppError("invalid file type", 400));
    }

    return next();
  } catch (error) {
    next(error);
  }
};
