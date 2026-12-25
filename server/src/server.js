import "dotenv/config";
import app from "./app.js";

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || "development"}`);
});

// Unhandled Promise Rejection
process.on("unhandledRejection", (error) => {
  console.error("Unhandled Rejection:", error);

  server.close(() => {
    process.exit(1);
  });
});

// Graceful Shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received. Closing server...");

  server.close(() => {
    console.log("Server closed successfully.");
    process.exit(0);
  });
});
