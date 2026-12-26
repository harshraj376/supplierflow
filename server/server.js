
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";

import supplierRoutes from "./routes/supplierRoutes.js";
import purchaseOrderRoutes from "./routes/purchaseOrderRoutes.js";
import deliveryRoutes from "./routes/deliveryRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import dataCoRoutes from "./routes/dataCoRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import insightsRoutes from "./routes/insightsRoutes.js";

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Existing application routes
app.use("/api/suppliers", supplierRoutes);
app.use("/api/purchase-orders", purchaseOrderRoutes);
app.use("/api/deliveries", deliveryRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/chats", chatRoutes);

// DataCo route MUST come before the existing AI chat route.
app.use("/api/ai", dataCoRoutes);

// Existing AI routes
app.use("/api/ai", aiRoutes);
app.use("/api/ai", insightsRoutes);

// Test route
app.get("/", (req, res) => {
  res.send("SupplierFlow API is running!");
});

// Main SupplierFlow MongoDB connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected successfully!");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

// Start server after database connection
const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 5050;

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);

    // Warm up Ollama
    fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "qwen3:1.7b",
        keep_alive: "30m",
        options: { num_ctx: 8192 }
      })
    }).catch(() => console.log("Ollama is not running."));
  });
};

startServer();
