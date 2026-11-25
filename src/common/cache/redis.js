import Redis from "ioredis";

// TODO : add the key in .env file and use it instead of this server url
const client = new Redis(
  "rediss://default:gQAAAAAAA1jrAAIgcDJkMTk5ZTBhNjAzZDQ0OTkwYTlkYzk4MjUyMTA3MDY3OQ@stunning-urchin-219371.upstash.io:6379",
);

client.on("error", () => {
  console.log("Redis Connection Error ");
});

export async function set(key, value, ttl) {
  if (ttl) {
    await client.set(key, value, "EX", ttl);
  } else {
    await client.set(key, value);
  }
}

export async function get(key) {
  return await client.get(key);
}

export async function del(key) {
  return await client.del(key);
}
