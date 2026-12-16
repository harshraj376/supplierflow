
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Plus,
  X,
  Pencil,
  Trash2,
  FileText,
} from "lucide-react";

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

  return (
    <div>
      <div className="section-heading">
        <div>
          <h1>Invoices</h1>
          <p>Manage supplier invoices and track payments.</p>
        </div>

        <button className="primary-button" onClick={openAddModal}>
          <Plus size={18} />
          Add Invoice
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Total Invoices</p>
              <h2>{invoices.length}</h2>
            </div>
            <div className="stat-icon">
              <FileText size={21} />
            </div>
          </div>
          <div className="stat-footer">
            Total value: {formatCurrency(totalAmount)}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Paid Amount</p>
              <h2>{formatCurrency(paidAmount)}</h2>
            </div>
            <div className="stat-icon">
              <FileText size={21} />
            </div>
          </div>
          <div className="stat-footer">Successfully paid invoices</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Unpaid Amount</p>
              <h2>{formatCurrency(unpaidAmount)}</h2>
            </div>
            <div className="stat-icon">
              <FileText size={21} />
            </div>
          </div>
          <div className="stat-footer">Awaiting payment</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div>
              <p>Overdue Invoices</p>
              <h2>{overdueCount}</h2>
            </div>
            <div className="stat-icon">
              <FileText size={21} />
            </div>
          </div>
          <div className="stat-footer">Past their due date</div>
        </div>
      </div>

      <div className="orders-section">
        <div className="section-heading">
          <div>
            <h2>All Invoices</h2>
            <p>View and manage your supplier invoices.</p>
          </div>

          <button
            className="secondary-button"
            onClick={fetchData}
            title="Refresh invoices"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <div className="table-toolbar">
          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search invoice, PO or supplier..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>

        {loading ? (
          <p>Loading invoices...</p>
        ) : error ? (
          <p className="error-message">{error}</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Purchase Order</th>
                  <th>Supplier</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: "center", padding: "30px" }}>
                      No invoices found.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((invoice) => {
                    const status = getInvoiceStatus(invoice);

                    return (
                      <tr key={invoice._id}>
                        <td>
                          <strong>{invoice.invoiceNumber}</strong>
                        </td>

                        <td>
                          {invoice.purchaseOrder?.poNumber || "—"}
                        </td>

                        <td>
                          {invoice.purchaseOrder?.supplier?.companyName || "—"}
                        </td>

                        <td>{formatDate(invoice.issueDate)}</td>
                        <td>{formatDate(invoice.dueDate)}</td>

                        <td>
                          <strong>{formatCurrency(invoice.amount)}</strong>
                        </td>

                        <td>
                          <select
                            className={`status ${status.toLowerCase().replace(" ", "-")}`}
                            value={status}
                            onChange={(event) =>
                              handlePaymentStatus(
                                invoice,
                                event.target.value === "Paid" ? "Paid" : "Unpaid"
                              )
                            }
                            disabled={status === "Overdue"}
                            title={
                              status === "Overdue"
                                ? "Edit the invoice to change its payment status"
                                : "Change payment status"
                            }
                          >
                            <option value="Paid">Paid</option>
                            <option value="Unpaid">Unpaid</option>
                            {status === "Overdue" && (
                              <option value="Overdue">Overdue</option>
                            )}
                          </select>
                        </td>

                        <td>
                          <div className="table-actions">
                            <button
                              className="icon-button"
                              onClick={() => openEditModal(invoice)}
                              title="Edit invoice"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              className="icon-button delete-button"
                              onClick={() => handleDeleteInvoice(invoice)}
                              title="Delete invoice"
                            >
                              <Trash2 size={16} />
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
        )}
      </div>

      {showModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "20px",
          }}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{
              background: "white",
              width: "100%",
              maxWidth: "600px",
              maxHeight: "90vh",
              overflowY: "auto",
              borderRadius: "12px",
              padding: "24px",
            }}
          >
            <div className="section-heading">
              <div>
                <h2>{editingInvoice ? "Edit Invoice" : "Add Invoice"}</h2>
                <p>Enter the invoice details below.</p>
              </div>

              <button
                className="icon-button"
                onClick={() => setShowModal(false)}
                type="button"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveInvoice}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Invoice Number</label>
                  <input
                    type="text"
                    name="invoiceNumber"
                    value={formData.invoiceNumber}
                    onChange={handleInputChange}
                    placeholder="e.g. INV-2026-002"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Purchase Order</label>
                  <select
                    name="purchaseOrder"
                    value={formData.purchaseOrder}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select Purchase Order</option>
                    {purchaseOrders.map((order) => (
                      <option key={order._id} value={order._id}>
                        {order.poNumber} — {order.supplier?.companyName || "Supplier"}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Issue Date</label>
                  <input
                    type="date"
                    name="issueDate"
                    value={formData.issueDate}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Due Date</label>
                  <input
                    type="date"
                    name="dueDate"
                    value={formData.dueDate}
                    onChange={handleInputChange}
                    min={formData.issueDate}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Invoice Amount (₹)</label>
                  <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={handleInputChange}
                    min="0.01"
                    step="0.01"
                    placeholder="Enter amount"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Payment Status</label>
                  <select
                    name="paymentStatus"
                    value={formData.paymentStatus}
                    onChange={handleInputChange}
                  >
                    <option value="Unpaid">Unpaid</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>

                {formData.paymentStatus === "Paid" && (
                  <div className="form-group">
                    <label>Paid Date</label>
                    <input
                      type="date"
                      name="paidDate"
                      value={formData.paidDate}
                      onChange={handleInputChange}
                    />
                  </div>
                )}

                <div className="form-group full-width">
                  <label>Notes</label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="Additional invoice details..."
                    rows="3"
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "12px",
                  marginTop: "24px",
                }}
              >
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingInvoice
                    ? "Update Invoice"
                    : "Create Invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Invoices;
