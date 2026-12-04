import { Message } from "../../common/db/message.model.js";

export async function sendMessage(senderId, receiverId, content) {
  return Message.create({
    sender: senderId,
    receiver: receiverId,
    content: content,
  });
}

export async function getMessages(receiver, limit, page) {
  console.log(3);
  return Message.find(
    { receiver: receiver },
    { __v: 0, updatedAt: 0 },
    {
      sort: { createdAt: -1 },
      limit: limit,
      skip: (page - 1) * limit,
      populate: {
        path: "sender",
        select: "username email",
      },
    },
  );
}
