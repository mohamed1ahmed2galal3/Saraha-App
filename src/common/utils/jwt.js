import jwt from "jsonwebtoken";

export function generateToken(payload, expiresIn) {
  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: `${expiresIn}`,
  });
  return token;
}
