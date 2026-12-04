import { Router } from "express";
import * as messageController from "./message.controller.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { sendMessageDto } from "./message.dto.js";
import { authGuard } from "../../middleware/auth.middleware.js";
export const messageRouter = Router();

messageRouter.post(
  "/send-anonymous",
  validationMiddleware(sendMessageDto),
  messageController.sendMessage,
);
messageRouter.post(
  "/send-public",
  authGuard,
  validationMiddleware(sendMessageDto),
  messageController.sendMessage,
);

messageRouter.get("/", authGuard, messageController.getMessages);
