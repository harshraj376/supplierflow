
import express from "express";
import mongoose from "mongoose";
import Delivery from "../models/Delivery.js";
import PurchaseOrder from "../models/PurchaseOrder.js";

const router = express.Router();

// Get all deliveries
router.get("/", async (req, res) => {
  try {
    const deliveries = await Delivery.find()
      .populate({
        path: "purchaseOrder",
        populate: {
          path: "supplier",
          select: "companyName",
        },
      })
      .sort({ expectedDate: 1 });

    res.status(200).json(deliveries);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get one delivery
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid delivery ID." });
    }

    const delivery = await Delivery.findById(req.params.id).populate({
      path: "purchaseOrder",
      populate: {
        path: "supplier",
        select: "companyName",
      },
    });

    if (!delivery) {
      return res.status(404).json({ message: "Delivery not found." });
    }

    res.status(200).json(delivery);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create delivery
router.post("/", async (req, res) => {
  try {
    const { purchaseOrder, expectedDate, actualDate, status, notes } = req.body;

    if (!purchaseOrder || !expectedDate) {
      return res.status(400).json({
        message: "Purchase order and expected date are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(purchaseOrder)) {
      return res.status(400).json({ message: "Invalid purchase order ID." });
    }

    const existingOrder = await PurchaseOrder.findById(purchaseOrder);

    if (!existingOrder) {
      return res.status(404).json({ message: "Purchase order not found." });
    }

    const existingDelivery = await Delivery.findOne({ purchaseOrder });

    if (existingDelivery) {
      return res.status(409).json({
        message: "A delivery already exists for this purchase order.",
      });
    }

    const delivery = await Delivery.create({
      purchaseOrder,
      expectedDate,
      actualDate: actualDate || null,
      status,
      notes,
    });

    const populatedDelivery = await Delivery.findById(delivery._id).populate({
      path: "purchaseOrder",
      populate: {
        path: "supplier",
        select: "companyName",
      },
    });

    res.status(201).json(populatedDelivery);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update delivery
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid delivery ID." });
    }

    const delivery = await Delivery.findById(req.params.id);

    if (!delivery) {
      return res.status(404).json({ message: "Delivery not found." });
    }

    const { expectedDate, actualDate, status, notes } = req.body;

    if (expectedDate !== undefined) delivery.expectedDate = expectedDate;
    if (actualDate !== undefined) delivery.actualDate = actualDate || null;
    if (status !== undefined) delivery.status = status;
    if (notes !== undefined) delivery.notes = notes;

    await delivery.save();

    const updatedDelivery = await Delivery.findById(delivery._id).populate({
      path: "purchaseOrder",
      populate: {
        path: "supplier",
        select: "companyName",
      },
    });

    res.status(200).json(updatedDelivery);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete delivery
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid delivery ID." });
    }

    const delivery = await Delivery.findByIdAndDelete(req.params.id);

    if (!delivery) {
      return res.status(404).json({ message: "Delivery not found." });
    }

    res.status(200).json({ message: "Delivery deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
