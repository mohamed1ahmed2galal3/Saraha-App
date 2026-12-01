import { User } from "./../../common/db/user.model.js";
export async function findUserByEmail(email) {
  return User.findOne({ email });
}

export async function createUser(userData) {
  return User.create(userData);
}
export async function findUserById(userId) {
  return User.findById(userId);
}

export async function updateUser(userId, updateData) {
  return User.findByIdAndUpdate(userId, updateData, {
    returnDocument: "after",
  });
}
