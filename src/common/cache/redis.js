import Redis from "ioredis";

// TODO : add the key in .env file and use it instead of this server url
const client = new Redis(process.env.REDIS_URL);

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
