import { AppError } from "../../common/error/error.js";
import * as userRepository from "./user.repository.js";
export async function uploadProfilePic(userId, profilePicture) {
  // check if profilePicture is provided
  if (!profilePicture) {
    throw new AppError("Profile picture is required", 400);
  }
  // check if user exists
  const user = await userRepository.findUserById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }
  // get the profile picture URL
  const profilePicUrl = `uploads/${profilePicture.filename}`;
  // update the user's profile picture
  const updatedUser = await userRepository.updateUser(userId, {
    profilePicture: profilePicUrl,
  });
  return {
    id: updatedUser._id,
    profilePicture: updatedUser.profilePicture,
  };
}
