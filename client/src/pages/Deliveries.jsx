
import { useEffect, useState } from "react";
import {
  Truck,
  PackageCheck,
  Clock,
  AlertTriangle,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  RefreshCw,
} from "lucide-react";

const API_URL = "http://localhost:5050/api";

const initialForm = {
  purchaseOrder: "",
  expectedDate: "",
  actualDate: "",
  status: "Pending",
  notes: "",
};

function getDateValue(date) {
  if (!date) return "";
  return new Date(date).toISOString().split("T")[0];
}

function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function Deliveries() {
  const [deliveries, setDeliveries] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingDelivery, setEditingDelivery] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(initialForm);

  // Fetch deliveries and purchase orders
  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [deliveryResponse, orderResponse] = await Promise.all([
        fetch(`${API_URL}/deliveries`),
        fetch(`${API_URL}/purchase-orders`),
      ]);

      if (!deliveryResponse.ok || !orderResponse.ok) {
        throw new Error("Failed to fetch delivery data.");
      }

      const deliveryData = await deliveryResponse.json();
      const orderData = await orderResponse.json();

      setDeliveries(deliveryData);
      setPurchaseOrders(orderData);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Overdue means expected date has passed and delivery is not complete
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isOverdue = (delivery) => {
    if (delivery.status === "Delivered") return false;

    const expectedDate = new Date(delivery.expectedDate);
    expectedDate.setHours(0, 0, 0, 0);

    return expectedDate < today;
  };

  const pendingCount = deliveries.filter(
    (delivery) => delivery.status === "Pending"
  ).length;

  const inTransitCount = deliveries.filter(
    (delivery) => delivery.status === "In Transit"
  ).length;

  const deliveredCount = deliveries.filter(
    (delivery) => delivery.status === "Delivered"
  ).length;

  const overdueCount = deliveries.filter(isOverdue).length;

  const stats = [
    {
      title: "Total Deliveries",
      value: deliveries.length,
      icon: Truck,
    },
    {
      title: "In Transit",
      value: inTransitCount,
      icon: PackageCheck,
    },
    {
      title: "Pending Deliveries",
      value: pendingCount,
      icon: Clock,
    },
    {
      title: "Overdue Deliveries",
      value: overdueCount,
      icon: AlertTriangle,
    },
  ];

  // Purchase orders that don't already have a delivery
  const availableOrders = purchaseOrders.filter(
    (order) =>
      !deliveries.some(
        (delivery) =>
          delivery.purchaseOrder?._id === order._id
      )
  );

  // Search and filter
  const filteredDeliveries = deliveries.filter((delivery) => {
    const order = delivery.purchaseOrder;
    const supplier = order?.supplier?.companyName || "";
    const poNumber = order?.poNumber || "";

    const matchesSearch =
      poNumber.toLowerCase().includes(search.toLowerCase()) ||
      supplier.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      filterStatus === "All" ||
      (filterStatus === "Overdue"
        ? isOverdue(delivery)
        : delivery.status === filterStatus);

    return matchesSearch && matchesStatus;
  });

  // Open create modal
  const handleAddDelivery = () => {
    setEditingDelivery(null);
    setFormData({
      ...initialForm,
      purchaseOrder: availableOrders[0]?._id || "",
    });
    setShowModal(true);
  };

  // Open edit modal
  const handleEditDelivery = (delivery) => {
    setEditingDelivery(delivery);

    setFormData({
      purchaseOrder: delivery.purchaseOrder?._id || "",
      expectedDate: getDateValue(delivery.expectedDate),
      actualDate: getDateValue(delivery.actualDate),
      status: delivery.status,
      notes: delivery.notes || "",
    });

    setShowModal(true);
  };

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Create or update delivery
  const handleSaveDelivery = async (e) => {
    e.preventDefault();

    if (!formData.expectedDate) {
      setError("Please select an expected delivery date.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        expectedDate: formData.expectedDate,
        actualDate:
          formData.status === "Delivered"
            ? formData.actualDate || new Date().toISOString()
            : null,
        status: formData.status,
        notes: formData.notes,
      };

      let response;

      if (editingDelivery) {
        response = await fetch(
          `${API_URL}/deliveries/${editingDelivery._id}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );
      } else {
        response = await fetch(`${API_URL}/deliveries`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...payload,
            purchaseOrder: formData.purchaseOrder,
          }),
        });
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to save delivery.");
      }

      setShowModal(false);
      setEditingDelivery(null);
      setFormData(initialForm);

      await fetchData();
    } catch (err) {
      setError(err.message || "Failed to save delivery.");
    } finally {
      setSaving(false);
    }
  };

  // Delete delivery
  const handleDeleteDelivery = async (deliveryId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this delivery?"
    );

    if (!confirmed) return;

    try {
      setError("");

      const response = await fetch(
        `${API_URL}/deliveries/${deliveryId}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete delivery.");
      }

      await fetchData();
    } catch (err) {
      setError(err.message || "Failed to delete delivery.");
    }
  };

  const getDisplayStatus = (delivery) =>
    isOverdue(delivery) ? "Delayed" : delivery.status;

  const getStatusClass = (status) =>
    status.toLowerCase().replace(" ", "-");

  return (
    <div>
      {/* Page heading */}
      <div className="section-heading">
        <div>
          <h2>Deliveries</h2>
          <p>Track and manage your purchase order deliveries.</p>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <button
            className="secondary-button"
            onClick={fetchData}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="primary-button"
            onClick={handleAddDelivery}
            disabled={availableOrders.length === 0}
          >
            <Plus size={17} />
            Add Delivery
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: "12px 16px",
            margin: "16px 0",
            background: "#fff1f0",
            color: "#c0392b",
            borderRadius: "8px",
          }}
        >
          {error}
          <button
            onClick={() => setError("")}
            style={{
              float: "right",
              border: "none",
              background: "transparent",
              cursor: "pointer",
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.title}>
              <div className="stat-top">
                <span>{stat.title}</span>
                <div className="stat-icon">
                  <Icon size={20} />
                </div>
              </div>

              <h2>{loading ? "..." : stat.value}</h2>

              <div className="stat-footer">
                <span>Live database data</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Deliveries table */}
      <section className="orders-section">
        <div className="section-heading">
          <div>
            <h2>All Deliveries</h2>
            <p>Monitor delivery progress and expected dates.</p>
          </div>
        </div>

        {/* Search and filters */}
        <div
          style={{
            display: "flex",
            gap: "12px",
            margin: "18px 0",
            flexWrap: "wrap",
          }}
        >
          <div className="search-box" style={{ flex: 1, minWidth: "200px" }}>
            <Search size={18} />
            <input
              placeholder="Search PO number or supplier..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{
              padding: "10px 14px",
              border: "1px solid #ddd",
              borderRadius: "8px",
              background: "white",
            }}
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Transit">In Transit</option>
            <option value="Delivered">Delivered</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>PURCHASE ORDER</th>
                <th>SUPPLIER</th>
                <th>EXPECTED DATE</th>
                <th>ACTUAL DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6">Loading deliveries...</td>
                </tr>
              ) : filteredDeliveries.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center", padding: "30px" }}>
                    No deliveries found.
                    {deliveries.length === 0 && (
                      <p style={{ marginTop: "8px" }}>
                        Click "Add Delivery" to create your first delivery.
                      </p>
                    )}
                  </td>
                </tr>
              ) : (
                filteredDeliveries.map((delivery) => {
                  const displayStatus = getDisplayStatus(delivery);

                  return (
                    <tr key={delivery._id}>
                      <td className="order-id">
                        {delivery.purchaseOrder?.poNumber || "N/A"}
                      </td>

                      <td>
                        {delivery.purchaseOrder?.supplier?.companyName ||
                          "Unknown Supplier"}
                      </td>

                      <td>{formatDate(delivery.expectedDate)}</td>

                      <td>{formatDate(delivery.actualDate)}</td>

                      <td>
                        <span
                          className={`status ${getStatusClass(displayStatus)}`}
                        >
                          {displayStatus}
                        </span>
                      </td>

                      <td>
                        <div style={{ display: "flex", gap: "10px" }}>
                          <button
                            onClick={() => handleEditDelivery(delivery)}
                            title="Edit delivery"
                            style={{
                              border: "none",
                              background: "transparent",
                              cursor: "pointer",
                              color: "#2563eb",
                            }}
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() =>
                              handleDeleteDelivery(delivery._id)
                            }
                            title="Delete delivery"
                            style={{
                              border: "none",
                              background: "transparent",
                              cursor: "pointer",
                              color: "#dc2626",
                            }}
                          >
                            <Trash2 size={17} />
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

      {/* Add/Edit modal */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "white",
              width: "100%",
              maxWidth: "520px",
              borderRadius: "12px",
              padding: "26px",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "22px",
              }}
            >
              <div>
                <h2 style={{ margin: 0 }}>
                  {editingDelivery ? "Edit Delivery" : "Add New Delivery"}
                </h2>
                <p style={{ marginTop: "6px", color: "#777" }}>
                  Enter the delivery details below.
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                }}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSaveDelivery}>
              {/* Purchase order */}
              <div style={{ marginBottom: "16px" }}>
                <label style={labelStyle}>Purchase Order *</label>

                <select
                  name="purchaseOrder"
                  value={formData.purchaseOrder}
                  onChange={handleChange}
                  required
                  disabled={!!editingDelivery}
                  style={fieldStyle}
                >
                  <option value="">Select Purchase Order</option>

                  {editingDelivery && (
                    <option value={editingDelivery.purchaseOrder?._id}>
                      {editingDelivery.purchaseOrder?.poNumber || "Selected order"}
                    </option>
                  )}

                  {availableOrders.map((order) => (
                    <option key={order._id} value={order._id}>
                      {order.poNumber} -{" "}
                      {order.supplier?.companyName || "Unknown Supplier"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Expected date */}
              <div style={{ marginBottom: "16px" }}>
                <label style={labelStyle}>Expected Delivery Date *</label>

                <input
                  type="date"
                  name="expectedDate"
                  value={formData.expectedDate}
                  onChange={handleChange}
                  required
                  style={fieldStyle}
                />
              </div>

              {/* Status */}
              <div style={{ marginBottom: "16px" }}>
                <label style={labelStyle}>Delivery Status *</label>

                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  style={fieldStyle}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Transit">In Transit</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Delayed">Delayed</option>
                </select>
              </div>

              {/* Actual date */}
              {formData.status === "Delivered" && (
                <div style={{ marginBottom: "16px" }}>
                  <label style={labelStyle}>Actual Delivery Date</label>

                  <input
                    type="date"
                    name="actualDate"
                    value={formData.actualDate}
                    onChange={handleChange}
                    style={fieldStyle}
                  />
                </div>
              )}

              {/* Notes */}
              <div style={{ marginBottom: "22px" }}>
                <label style={labelStyle}>Notes</label>

                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Enter delivery notes..."
                  rows="3"
                  style={{
                    ...fieldStyle,
                    resize: "vertical",
                  }}
                />
              </div>

              {/* Buttons */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "12px",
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
                  disabled={saving || (!editingDelivery && !formData.purchaseOrder)}
                >
                  {saving
                    ? "Saving..."
                    : editingDelivery
                    ? "Update Delivery"
                    : "Create Delivery"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const labelStyle = {
  display: "block",
  marginBottom: "7px",
  fontWeight: "600",
  fontSize: "14px",
};

const fieldStyle = {
  width: "100%",
  padding: "11px 12px",
  border: "1px solid #ddd",
  borderRadius: "7px",
  fontSize: "14px",
  boxSizing: "border-box",
  background: "white",
};

export default Deliveries;
