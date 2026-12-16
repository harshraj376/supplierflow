
import express from "express";
import mongoose from "mongoose";
import Invoice from "../models/Invoice.js";
import PurchaseOrder from "../models/PurchaseOrder.js";

const router = express.Router();

// GET all invoices
router.get("/", async (req, res) => {
  try {
    const invoices = await Invoice.find()
      .populate({
        path: "purchaseOrder",
        select: "poNumber supplier",
        populate: {
          path: "supplier",
          select: "companyName",
        },
      })
      .sort({ dueDate: 1 });

    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET single invoice
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid invoice ID" });
    }

    const invoice = await Invoice.findById(req.params.id).populate({
      path: "purchaseOrder",
      select: "poNumber supplier",
      populate: {
        path: "supplier",
        select: "companyName",
      },
    });

    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    res.json(invoice);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CREATE invoice
router.post("/", async (req, res) => {
  try {
    const {
      invoiceNumber,
      purchaseOrder,
      issueDate,
      dueDate,
      amount,
      paymentStatus,
      paidDate,
      notes,
    } = req.body;

    if (
      !invoiceNumber ||
      !purchaseOrder ||
      !issueDate ||
      !dueDate ||
      amount === undefined ||
      amount === null ||
      amount === ""
    ) {
      return res.status(400).json({
        message: "Please provide all required invoice fields",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(purchaseOrder)) {
      return res.status(400).json({ message: "Invalid purchase order ID" });
    }

    const orderExists = await PurchaseOrder.findById(purchaseOrder);

    if (!orderExists) {
      return res.status(404).json({ message: "Purchase order not found" });
    }

    if (new Date(dueDate) < new Date(issueDate)) {
      return res.status(400).json({
        message: "Due date cannot be before issue date",
      });
    }

    const invoice = await Invoice.create({
      invoiceNumber,
      purchaseOrder,
      issueDate,
      dueDate,
      amount,
      paymentStatus,
      paidDate:
        paymentStatus === "Paid" ? paidDate || new Date() : null,
      notes,
    });

    const populatedInvoice = await Invoice.findById(invoice._id).populate({
      path: "purchaseOrder",
      select: "poNumber supplier",
      populate: {
        path: "supplier",
        select: "companyName",
      },
    });

    res.status(201).json(populatedInvoice);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Invoice number already exists",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: error.message });
  }
});

// UPDATE invoice
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid invoice ID" });
    }

    const {
      invoiceNumber,
      purchaseOrder,
      issueDate,
      dueDate,
      amount,
      paymentStatus,
      paidDate,
      notes,
    } = req.body;

    if (
      !invoiceNumber ||
      !purchaseOrder ||
      !issueDate ||
      !dueDate ||
      amount === undefined ||
      amount === null ||
      amount === ""
    ) {
      return res.status(400).json({
        message: "Please provide all required invoice fields",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(purchaseOrder)) {
      return res.status(400).json({ message: "Invalid purchase order ID" });
    }

    const orderExists = await PurchaseOrder.findById(purchaseOrder);

    if (!orderExists) {
      return res.status(404).json({ message: "Purchase order not found" });
    }

    if (new Date(dueDate) < new Date(issueDate)) {
      return res.status(400).json({
        message: "Due date cannot be before issue date",
      });
    }

    const invoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      {
        invoiceNumber,
        purchaseOrder,
        issueDate,
        dueDate,
        amount,
        paymentStatus,
        paidDate:
          paymentStatus === "Paid" ? paidDate || new Date() : null,
        notes,
      },
      { new: true, runValidators: true }
    ).populate({
      path: "purchaseOrder",
      select: "poNumber supplier",
      populate: {
        path: "supplier",
        select: "companyName",
      },
    });

    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    res.json(invoice);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Invoice number already exists",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: error.message });
  }
});

// DELETE invoice
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid invoice ID" });
    }

    const invoice = await Invoice.findByIdAndDelete(req.params.id);

    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    res.json({ message: "Invoice deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
