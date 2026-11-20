import z from "zod";
import { AppError } from "../common/error/error.js";

export function validationMiddleware(dto) {
  return function (req, res, next) {
    const { success, data, error } = z.safeParse(dto, req.body);
    if (!success) {
      let messageArr = error.issues.map(
        (error) => `${error.path} : ${error.message}`,
      );
      throw new AppError(messageArr, 400);
    }
    req.body = data;
    next();
  };
}
