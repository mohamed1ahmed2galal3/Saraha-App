import { Router } from "express";
import { uploadFile } from "../../common/multer/multer.js";
import { toBytes } from "../../common/utils/size.js";
import { fileValidation } from "../../middleware/file.validation.middleware.js";
import * as userController from "./user.controller.js";

export const userRouter = Router();

userRouter.post(
  "/upload-profile-pic/:userId",
  uploadFile("pp", toBytes(10, "MB")),
  fileValidation,
  userController.uploadProfilePic,
);
