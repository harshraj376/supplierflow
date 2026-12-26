import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  FileText,
  CircleCheck,
  Clock,
  AlertTriangle,
} from "lucide-react";
import {
  PageHeader,
  StatCards,
  Breakdown,
  Tabs,
  Company,
  Modal,
} from "../components/ui";

const API_URL = "http://localhost:5050/api";

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    invoiceNumber: "",
    purchaseOrder: "",
    issueDate: getToday(),
    dueDate: "",
    amount: "",
    paymentStatus: "Unpaid",
    paidDate: "",
    notes: "",
  });

  const fetchData = async () => {
    try {
      setError("");

      const [invoiceResponse, orderResponse] = await Promise.all([
        fetch(`${API_URL}/invoices`),
        fetch(`${API_URL}/purchase-orders`),
      ]);

      if (!invoiceResponse.ok || !orderResponse.ok) {
        throw new Error("Failed to fetch invoice data");
      }

      const invoiceData = await invoiceResponse.json();
      const orderData = await orderResponse.json();

      setInvoices(invoiceData);
      setPurchaseOrders(orderData);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const isOverdue = (invoice) => {
    if (invoice.paymentStatus === "Paid" || !invoice.dueDate) {
      return false;
    }

    return new Date(invoice.dueDate) < new Date(`${getToday()}T00:00:00`);
  };

  const getInvoiceStatus = (invoice) => {
    if (invoice.paymentStatus === "Paid") return "Paid";
    if (isOverdue(invoice)) return "Overdue";
    return "Unpaid";
  };

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const search = searchTerm.toLowerCase();

      const invoiceNumber =
        invoice.invoiceNumber?.toLowerCase() || "";

      const poNumber =
        invoice.purchaseOrder?.poNumber?.toLowerCase() || "";

      const supplierName =
        invoice.purchaseOrder?.supplier?.companyName?.toLowerCase() || "";

      const matchesSearch =
        invoiceNumber.includes(search) ||
        poNumber.includes(search) ||
        supplierName.includes(search);

      const status = getInvoiceStatus(invoice);

      const matchesStatus =
        statusFilter === "All" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [invoices, searchTerm, statusFilter]);

  const totalAmount = invoices.reduce(
    (total, invoice) => total + Number(invoice.amount || 0),
    0
  );

  const paidAmount = invoices
    .filter((invoice) => invoice.paymentStatus === "Paid")
    .reduce((total, invoice) => total + Number(invoice.amount || 0), 0);

  const unpaidAmount = invoices
    .filter((invoice) => invoice.paymentStatus === "Unpaid")
    .reduce((total, invoice) => total + Number(invoice.amount || 0), 0);

  const overdueCount = invoices.filter(isOverdue).length;

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const openAddModal = () => {
    setEditingInvoice(null);

    setFormData({
      invoiceNumber: "",
      purchaseOrder: "",
      issueDate: getToday(),
      dueDate: "",
      amount: "",
      paymentStatus: "Unpaid",
      paidDate: "",
      notes: "",
    });

    setShowModal(true);
  };

  const openEditModal = (invoice) => {
    setEditingInvoice(invoice);

    setFormData({
      invoiceNumber: invoice.invoiceNumber || "",
      purchaseOrder: invoice.purchaseOrder?._id || "",
      issueDate: invoice.issueDate?.slice(0, 10) || "",
      dueDate: invoice.dueDate?.slice(0, 10) || "",
      amount: String(invoice.amount || ""),
      paymentStatus: invoice.paymentStatus || "Unpaid",
      paidDate: invoice.paidDate?.slice(0, 10) || "",
      notes: invoice.notes || "",
    });

    setShowModal(true);
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSaveInvoice = async (event) => {
    event.preventDefault();

    if (formData.dueDate < formData.issueDate) {
      alert("Due date cannot be before issue date.");
      return;
    }

    if (Number(formData.amount) <= 0) {
      alert("Invoice amount must be greater than zero.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...formData,
        amount: Number(formData.amount),
        paidDate:
          formData.paymentStatus === "Paid"
            ? formData.paidDate || getToday()
            : null,
      };

      const url = editingInvoice
        ? `${API_URL}/invoices/${editingInvoice._id}`
        : `${API_URL}/invoices`;

      const response = await fetch(url, {
        method: editingInvoice ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to save invoice");
      }

      setShowModal(false);
      setEditingInvoice(null);
      await fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteInvoice = async (invoice) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete invoice ${invoice.invoiceNumber}?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/invoices/${invoice._id}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete invoice");
      }

      await fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePaymentStatus = async (invoice, newStatus) => {
    try {
      const response = await fetch(
        `${API_URL}/invoices/${invoice._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            invoiceNumber: invoice.invoiceNumber,
            purchaseOrder: invoice.purchaseOrder?._id,
            issueDate: invoice.issueDate,
            dueDate: invoice.dueDate,
            amount: invoice.amount,
            paymentStatus: newStatus,
            paidDate: newStatus === "Paid" ? getToday() : null,
            notes: invoice.notes || "",
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to update payment status");
      }

      await fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Amounts for the collection bar, each invoice counted once
  const amountByStatus = (status) =>
    invoices
      .filter((invoice) => getInvoiceStatus(invoice) === status)
      .reduce((total, invoice) => total + Number(invoice.amount || 0), 0);

  return (
    <div className="ui-page">
      <PageHeader title="Invoices" subtitle="Manage supplier invoices and track payments.">
        <button className="ui-btn light" onClick={fetchData}>
          <RefreshCw size={16} />
          Refresh
        </button>
        <button className="ui-btn" onClick={openAddModal}>
          <Plus size={17} />
          Add Invoice
        </button>
      </PageHeader>

      <StatCards
        items={[
          { label: "Total invoices", value: invoices.length, note: `Total value ${formatCurrency(totalAmount)}`, icon: FileText },
          { label: "Paid amount", value: formatCurrency(paidAmount), note: "Successfully paid", icon: CircleCheck, tone: "green" },
          { label: "Unpaid amount", value: formatCurrency(unpaidAmount), note: "Awaiting payment", icon: Clock, tone: "amber" },
          { label: "Overdue invoices", value: overdueCount, note: "Past their due date", icon: AlertTriangle, tone: "red" },
        ]}
      />

      <Breakdown
        title="Payment collection"
        format={formatCurrency}
        segments={[
          { label: "Paid", value: amountByStatus("Paid"), tone: "green" },
          { label: "Unpaid", value: amountByStatus("Unpaid"), tone: "amber" },
          { label: "Overdue", value: amountByStatus("Overdue"), tone: "red" },
        ]}
      />

      <section className="ui-card">
        <div className="ui-toolbar">
          <h2>All invoices</h2>
          <label className="ui-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search invoice, PO or supplier..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </label>
        </div>

        <Tabs options={["All", "Paid", "Unpaid", "Overdue"]} value={statusFilter} onChange={setStatusFilter} />

        {error && <div className="ui-error">{error}</div>}

        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Purchase order</th>
                <th>Supplier</th>
                <th>Issued</th>
                <th>Due</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="ui-empty">Loading invoices...</td></tr>
              ) : filteredInvoices.length === 0 ? (
                <tr><td colSpan="8" className="ui-empty">No invoices found.</td></tr>
              ) : (
                filteredInvoices.map((invoice) => {
                  const status = getInvoiceStatus(invoice);

                  return (
                    <tr key={invoice._id}>
                      <td className="ui-id">{invoice.invoiceNumber}</td>
                      <td>{invoice.purchaseOrder?.poNumber || "—"}</td>
                      <td><Company name={invoice.purchaseOrder?.supplier?.companyName} /></td>
                      <td>{formatDate(invoice.issueDate)}</td>
                      <td>{formatDate(invoice.dueDate)}</td>
                      <td><strong>{formatCurrency(invoice.amount)}</strong></td>
                      <td>
                        <select
                          className={`ui-badge ${status.toLowerCase()}`}
                          value={status}
                          onChange={(event) =>
                            handlePaymentStatus(invoice, event.target.value === "Paid" ? "Paid" : "Unpaid")
                          }
                          disabled={status === "Overdue"}
                          title={status === "Overdue" ? "Edit the invoice to change its payment status" : "Change payment status"}
                        >
                          <option value="Paid">Paid</option>
                          <option value="Unpaid">Unpaid</option>
                          {status === "Overdue" && <option value="Overdue">Overdue</option>}
                        </select>
                      </td>
                      <td>
                        <div className="ui-row-actions">
                          <button className="ui-icon-btn" onClick={() => openEditModal(invoice)} title="Edit invoice">
                            <Pencil size={15} />
                          </button>
                          <button className="ui-icon-btn danger" onClick={() => handleDeleteInvoice(invoice)} title="Delete invoice">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showModal && (
        <Modal
          title={editingInvoice ? "Edit Invoice" : "Add Invoice"}
          subtitle="Enter the invoice details below."
          onClose={() => setShowModal(false)}
        >
          <form className="ui-form" onSubmit={handleSaveInvoice}>
            <label>
              Invoice Number
              <input type="text" name="invoiceNumber" value={formData.invoiceNumber} onChange={handleInputChange} placeholder="e.g. INV-2026-002" required />
            </label>

            <label>
              Purchase Order
              <select name="purchaseOrder" value={formData.purchaseOrder} onChange={handleInputChange} required>
                <option value="">Select Purchase Order</option>
                {purchaseOrders.map((order) => (
                  <option key={order._id} value={order._id}>
                    {order.poNumber} — {order.supplier?.companyName || "Supplier"}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Issue Date
              <input type="date" name="issueDate" value={formData.issueDate} onChange={handleInputChange} required />
            </label>

            <label>
              Due Date
              <input type="date" name="dueDate" value={formData.dueDate} onChange={handleInputChange} min={formData.issueDate} required />
            </label>

            <label>
              Invoice Amount (₹)
              <input type="number" name="amount" value={formData.amount} onChange={handleInputChange} min="0.01" step="0.01" placeholder="Enter amount" required />
            </label>

            <label>
              Payment Status
              <select name="paymentStatus" value={formData.paymentStatus} onChange={handleInputChange}>
                <option value="Unpaid">Unpaid</option>
                <option value="Paid">Paid</option>
              </select>
            </label>

            {formData.paymentStatus === "Paid" && (
              <label>
                Paid Date
                <input type="date" name="paidDate" value={formData.paidDate} onChange={handleInputChange} />
              </label>
            )}

            <label className="wide">
              Notes
              <textarea name="notes" value={formData.notes} onChange={handleInputChange} placeholder="Additional invoice details..." rows="3" />
            </label>

            <div className="ui-form-actions">
              <button type="button" className="ui-btn light" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="ui-btn" disabled={saving}>
                {saving ? "Saving..." : editingInvoice ? "Update Invoice" : "Create Invoice"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default Invoices;