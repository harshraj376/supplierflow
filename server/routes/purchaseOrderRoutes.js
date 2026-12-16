
import express from "express";
import mongoose from "mongoose";
import PurchaseOrder from "../models/PurchaseOrder.js";
import Supplier from "../models/Supplier.js";

const router = express.Router();

// GET: Fetch all purchase orders
router.get("/", async (req, res) => {
  try {
    const orders = await PurchaseOrder.find()
      .populate("supplier", "companyName")
      .sort({ createdAt: -1 });

    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Fetch one purchase order
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid purchase order ID" });
    }

    const order = await PurchaseOrder.findById(req.params.id)
      .populate("supplier", "companyName");

    if (!order) {
      return res.status(404).json({ message: "Purchase order not found" });
    }

    res.status(200).json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Create a purchase order
router.post("/", async (req, res) => {
  try {
    const { supplier } = req.body;

    if (!mongoose.isValidObjectId(supplier)) {
      return res.status(400).json({ message: "Invalid supplier ID" });
    }

    const supplierExists = await Supplier.findById(supplier);

    if (!supplierExists) {
      return res.status(404).json({ message: "Supplier not found" });
    }

    const order = await PurchaseOrder.create(req.body);

    const populatedOrder = await order.populate("supplier", "companyName");

    res.status(201).json(populatedOrder);
  } catch (error) {
    const status = error.code === 11000 ? 409 : 400;
    res.status(status).json({ message: error.message });
  }
});

// PUT: Update a purchase order
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid purchase order ID" });
    }

    if (req.body.supplier !== undefined) {
      if (!mongoose.isValidObjectId(req.body.supplier)) {
        return res.status(400).json({ message: "Invalid supplier ID" });
      }

      const supplierExists = await Supplier.findById(req.body.supplier);

      if (!supplierExists) {
        return res.status(404).json({ message: "Supplier not found" });
      }
    }

    const order = await PurchaseOrder.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    ).populate("supplier", "companyName");

    if (!order) {
      return res.status(404).json({ message: "Purchase order not found" });
    }

    res.status(200).json(order);
  } catch (error) {
    const status = error.code === 11000 ? 409 : 400;
    res.status(status).json({ message: error.message });
  }
});

// DELETE: Delete a purchase order
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid purchase order ID" });
    }

    const order = await PurchaseOrder.findByIdAndDelete(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Purchase order not found" });
    }

    res.status(200).json({ message: "Purchase order deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
