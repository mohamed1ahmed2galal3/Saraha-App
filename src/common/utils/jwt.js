import jwt from "jsonwebtoken";

export function generateToken(payload, expiresIn) {
  const token = jwt.sign(payload, "abczxy123987mohgalmohamiwhbddmzmxxaz", {
    expiresIn: `${expiresIn}`,
  });
  return token;
}
