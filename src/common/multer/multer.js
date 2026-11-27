import multer, { diskStorage } from "multer";
import { toBytes } from "../utils/size.js";
import { AppError } from "../error/error.js";

export function multerUpload(fileSize = toBytes(5, "MB")) {
  return multer({
    limits: fileSize,
    fileFilter: function (req, file, cb) {
      let allowedTypes = ["image/png", "image/jpg", "image/jpeg"];
      if (allowedTypes.includes(file.mimetype) === false) {
        return cb(new AppError("invalid file format", 400), false);
      }
      cb(null, true);
    },
    storage: diskStorage({
      destination: "uploads",
      filename: function (req, file, cb) {
        cb(null, file.originalname);
      },
    }),
  });
}

export function uploadFile(fieldName, fileSize) {
  return multerUpload(fileSize).single(fieldName);
}

export function uploadFiles(fieldName, maxCount = 5) {
  return multerUpload().array(fieldName, maxCount);
}
