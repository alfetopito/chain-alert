import express from "express";
import path from "path";
import cors from "cors";
import dotenv from "dotenv";
import walletBalanceRoutes from "./routes/wallet-balance-routes";
import walletRoutes from "./routes/walletRoutes";
import { bot } from "../bot/bot";
import { connectMongoDB } from "../config/database";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Connect to MongoDB
connectMongoDB()
  .then(() => {
    console.log("Connected to MongoDB successfully");
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error);
  });

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from the frontend directory
app.use(express.static(path.join(__dirname, "../frontend")));

// API routes
app.use("/api", walletBalanceRoutes);
app.use("/api/wallets", walletRoutes);

// Serve index.html for the root route
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log("Telegram bot is active and listening for commands");
});
