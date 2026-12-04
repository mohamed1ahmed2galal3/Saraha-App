import jwt from "jsonwebtoken";
export async function authGuard(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) throw new AppError("Authorization header is missing", 401);
    const token = authHeader.split(" ")[1];
    if (!token) throw new AppError("Token is missing", 401);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (error) {
    next(error);
  }
}
