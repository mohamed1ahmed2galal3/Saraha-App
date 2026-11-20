import { OAuth2Client } from "google-auth-library";

const client = new OAuth2Client();

export async function verifyGoogleToken(idToken) {
  const ticket = await client.verifyIdToken({
    idToken,
    audience:
      "315779274672-he4elti1po2jv3lg4g8utd3g7m8vss3s.apps.googleusercontent.com",
  });
  const payload = ticket.getPayload();
  return payload;
}
