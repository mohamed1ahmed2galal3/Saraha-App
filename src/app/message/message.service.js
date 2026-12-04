import { userNotFoundError } from "../../common/error/error.js";
import * as userRepository from "../user/user.repository.js";
import * as messageRepository from "./message.repository.js";
export async function sendMessage(content, receiverId, senderId) {
  // check if receiver exists
  const receiver = await userRepository.findUserById(receiverId);
  // if no throw an error
  if (!receiver) {
    throw userNotFoundError;
  }
  // if yes create a new message document in the database
  await messageRepository.sendMessage(senderId, receiverId, content);
}

export async function getMessages(receiver, limit = 10, page = 1) {
  console.log(2);
  // check if user exists
  const user = await userRepository.findUserById(receiver);
  // if no throw an error
  if (!user) {
    throw userNotFoundError;
  }
  // if yes get all messages for the user
  const messages = await messageRepository.getMessages(receiver, limit, page);
  return messages;
}
