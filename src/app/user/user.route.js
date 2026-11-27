import { Router } from "express";
import { uploadFile } from "../../common/multer/multer.js";
import { toBytes } from "../../common/utils/size.js";
import { fileValidation } from "../../middleware/file.validation.middleware.js";

export const userRouter = Router();

userRouter.post(
  "/upload-profile-pic",
  uploadFile("pp", toBytes(10, "MB")),
  fileValidation,
  (req, res, next) => {
    res.send("ok");
  },
);
