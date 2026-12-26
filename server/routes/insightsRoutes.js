
import express from "express";

import Supplier from "../models/Supplier.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import Delivery from "../models/Delivery.js";
import Invoice from "../models/Invoice.js";
import { isOverdueDelivery } from "../utils/overdue.js";

const router = express.Router();

const startOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

router.get("/insights", async (req, res) => {
  try {
    const [suppliers, orders, deliveries, invoices] = await Promise.all([
      Supplier.find().lean(),

      PurchaseOrder.find()
        .populate("supplier", "companyName")
        .lean(),

      Delivery.find()
        .populate({
          path: "purchaseOrder",
          populate: {
            path: "supplier",
            select: "companyName",
          },
        })
        .lean(),

      Invoice.find()
        .populate({
          path: "purchaseOrder",
          populate: {
            path: "supplier",
            select: "companyName",
          },
        })
        .lean(),
    ]);

    const today = startOfToday();

        // Delayed deliveries (same rule as the AI chat)
    const delayedDeliveries = deliveries.filter(isOverdueDelivery);

    // Overdue unpaid invoices
    const overdueInvoices = invoices.filter((invoice) => {
      if (invoice.paymentStatus !== "Unpaid" || !invoice.dueDate) {
        return false;
      }

      const dueDate = new Date(invoice.dueDate);
      dueDate.setHours(0, 0, 0, 0);

      return dueDate < today;
    });

    // Other business metrics
    const pendingOrders = orders.filter(
      (order) => order.status === "Pending"
    );

    const unpaidInvoices = invoices.filter(
      (invoice) => invoice.paymentStatus === "Unpaid"
    );

    const activeSuppliers = suppliers.filter(
      (supplier) => supplier.status === "Active"
    );

    const outstandingAmount = unpaidInvoices.reduce(
      (total, invoice) => total + Number(invoice.amount || 0),
      0
    );

    // Convert delivery records into useful frontend details.
    const deliveryItems = delayedDeliveries.map((delivery) => {
      const order = delivery.purchaseOrder;

      return {
        id: delivery._id,
        title: order?.poNumber || "Unknown purchase order",
        subtitle: order?.supplier?.companyName || "Unknown supplier",
        status: delivery.status,
        expectedDate: formatDate(delivery.expectedDate),
        actualDate: formatDate(delivery.actualDate),
        description: delivery.notes || "No additional delivery notes.",
        amount: order?.amount || 0,
        path: "/deliveries",
      };
    });

    // Convert overdue invoices into useful frontend details.
    const invoiceItems = overdueInvoices.map((invoice) => {
      const order = invoice.purchaseOrder;

      return {
        id: invoice._id,
        title: invoice.invoiceNumber,
        subtitle: order?.supplier?.companyName || "Unknown supplier",
        status: invoice.paymentStatus,
        dueDate: formatDate(invoice.dueDate),
        amount: Number(invoice.amount || 0),
        purchaseOrder: order?.poNumber || "Not available",
        description: invoice.notes || "No additional invoice notes.",
        path: "/invoices",
      };
    });

    // Convert pending purchase orders into useful frontend details.
    const pendingOrderItems = pendingOrders.map((order) => ({
      id: order._id,
      title: order.poNumber,
      subtitle: order.supplier?.companyName || "Unknown supplier",
      status: order.status,
      date: formatDate(order.date),
      amount: Number(order.amount || 0),
      description: "This purchase order is awaiting processing.",
      path: "/purchase-orders",
    }));

    // Risk alerts
    const riskAlerts = [];

    if (deliveryItems.length > 0) {
      riskAlerts.push({
        id: "delayed-deliveries",
        type: "delivery",
        severity: "high",
        title: "Delayed deliveries",
        description: `${deliveryItems.length} delivery(s) need attention.`,
        count: deliveryItems.length,
        path: "/deliveries",
        items: deliveryItems,
      });
    }

    if (invoiceItems.length > 0) {
      riskAlerts.push({
        id: "overdue-invoices",
        type: "invoice",
        severity: "high",
        title: "Overdue invoices",
        description: `${invoiceItems.length} unpaid invoice(s) have passed their due date.`,
        count: invoiceItems.length,
        path: "/invoices",
        items: invoiceItems,
      });
    }

    if (pendingOrderItems.length > 0) {
      riskAlerts.push({
        id: "pending-orders",
        type: "orders",
        severity: "medium",
        title: "Pending purchase orders",
        description: `${pendingOrderItems.length} order(s) are awaiting processing.`,
        count: pendingOrderItems.length,
        path: "/purchase-orders",
        items: pendingOrderItems,
      });
    }

    if (riskAlerts.length === 0) {
      riskAlerts.push({
        id: "all-clear",
        type: "success",
        severity: "low",
        title: "No major risks detected",
        description: "There are currently no delayed deliveries or overdue invoices.",
        count: 0,
        items: [],
      });
    }

    // Smart recommendations
    const recommendations = [];

    if (deliveryItems.length > 0) {
      recommendations.push({
        id: "follow-up-deliveries",
        priority: "High",
        title: "Follow up on delayed deliveries",
        description:
          "Contact the relevant suppliers and confirm updated delivery dates.",
        count: deliveryItems.length,
        path: "/deliveries",
        items: deliveryItems,
      });
    }

    if (invoiceItems.length > 0) {
      recommendations.push({
        id: "collect-payments",
        priority: "High",
        title: "Review overdue invoices",
        description:
          "Follow up on overdue payments and confirm expected payment dates.",
        count: invoiceItems.length,
        path: "/invoices",
        items: invoiceItems,
      });
    }

    if (pendingOrderItems.length > 0) {
      recommendations.push({
        id: "review-orders",
        priority: "Medium",
        title: "Review pending purchase orders",
        description:
          "Check pending orders and confirm whether they are ready for processing.",
        count: pendingOrderItems.length,
        path: "/purchase-orders",
        items: pendingOrderItems,
      });
    }

    if (activeSuppliers.length > 0) {
      recommendations.push({
        id: "supplier-review",
        priority: "Low",
        title: "Monitor supplier performance",
        description:
          "Regularly review supplier delivery performance and outstanding invoices.",
        count: activeSuppliers.length,
        path: "/suppliers",
        items: activeSuppliers.map((supplier) => ({
          id: supplier._id,
          title: supplier.companyName,
          subtitle: supplier.contactPerson || "Supplier",
          status: supplier.status,
          description: supplier.email || "No email available.",
          path: "/suppliers",
        })),
      });
    }

    if (recommendations.length === 0) {
      recommendations.push({
        id: "maintain-performance",
        priority: "Low",
        title: "Maintain current performance",
        description:
          "Continue monitoring deliveries, purchase orders and invoice payments.",
        count: 0,
        items: [],
      });
    }

    res.json({
      generatedAt: new Date(),

      metrics: {
        totalSuppliers: suppliers.length,
        activeSuppliers: activeSuppliers.length,
        totalOrders: orders.length,
        pendingOrders: pendingOrders.length,
        delayedDeliveries: delayedDeliveries.length,
        overdueInvoices: overdueInvoices.length,
        unpaidInvoices: unpaidInvoices.length,
        outstandingAmount,
      },

      riskAlerts,
      recommendations,
    });
  } catch (error) {
    console.error("AI Insights Error:", error);

    res.status(500).json({
      message: "Failed to generate dashboard insights.",
    });
  }
});

export default router;
