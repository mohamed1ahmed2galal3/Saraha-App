import express from "express";
import "./common/db/connection.js";
import mongoose from "mongoose";
import { router } from "./route.js";

const app = express();
// parse incoming request's body as JSON
app.use(express.json());

// Import and use the router
app.use("/api", router);

// global error handler
app.use((err, req, res, next) => {
  res.json({
    message: err.message,
    success: false,
  });
});

const server = app.listen(3000, () => {
  console.log("Server is running on port 3000");
});

async function shutdown() {
  console.log("Shutting down server...");

  server.close(async () => {
    try {
      await mongoose.disconnect();
      console.log("MongoDB disconnected successfully");
      process.exit(0);
    } catch (error) {
      console.error("Error disconnecting MongoDB:", error);
      process.exit(1);
    }
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
