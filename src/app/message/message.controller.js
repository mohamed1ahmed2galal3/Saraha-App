import * as messageService from "./message.service.js";

export async function sendMessage(req, res, next) {
  try {
    const { receiverId, content } = req.body;
    const senderId = req.user?.sub;
    await messageService.sendMessage(content, receiverId, senderId);
    res
      .status(200)
      .json({ message: "Message sent successfully", success: true });
  } catch (error) {
    next(error);
  }
}

export async function getMessages(req, res, next) {
  try {
    console.log(1);
    const receiver = req.user?.sub;
    const { limit, page } = req.query;
    const messages = await messageService.getMessages(receiver, limit, page);
    res.status(200).json({ messages, success: true });
  } catch (error) {
    next(error);
  }
}
