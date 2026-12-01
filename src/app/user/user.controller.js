import * as userService from "./user.service.js";

export async function uploadProfilePic(req, res, next) {
  try {
    const userId = req.params.userId;
    const profilePicture = req.file;
    const updatedUser = await userService.uploadProfilePic(
      userId,
      profilePicture,
    );
    res.status(200).json(updatedUser);
  } catch (error) {
    next(error);
  }
}
