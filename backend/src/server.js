import "dotenv/config";
import http from "http";
import { Server } from "socket.io";
import app, { allowedOrigins } from "./app.js";
import { connectDB } from "./config/db.js";
import { initSocket } from "./sockets/index.js";

const PORT = process.env.PORT || 5000;


const bootstrap = async () => {
  await connectDB();
  const server = http.createServer(app);
  const io = new Server(server, {
    allowRequest: (req, done) => done(null, !req.headers.origin || allowedOrigins.has(req.headers.origin)),
    cors: {
      origin: Array.from(allowedOrigins),
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"]
    }
  });

  initSocket(io);

  server.listen(PORT, () => {
    console.log(`GoKart backend listening on ${PORT}`);
  });
};

bootstrap().catch((error) => {
  console.error("Failed to bootstrap app", error);
  process.exit(1);
});
