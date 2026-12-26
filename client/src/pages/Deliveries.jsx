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
  RefreshCw,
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
    { label: "Total deliveries", value: deliveries.length, note: `${deliveredCount} delivered`, icon: Truck },
    { label: "In transit", value: inTransitCount, note: "On the way", icon: PackageCheck, tone: "blue" },
    { label: "Pending", value: pendingCount, note: "Not yet shipped", icon: Clock, tone: "amber" },
    { label: "Overdue", value: overdueCount, note: "Past expected date", icon: AlertTriangle, tone: "red" },
  ];

  // Each delivery is counted once: overdue ones show as Delayed
  const countByDisplay = (status) =>
    deliveries.filter(
      (d) => (isOverdue(d) ? "Delayed" : d.status) === status
    ).length;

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
    <div className="ui-page">
      <PageHeader title="Deliveries" subtitle="Track and manage your purchase order deliveries.">
        <button className="ui-btn light" onClick={fetchData} disabled={loading}>
          <RefreshCw size={16} />
          Refresh
        </button>
        <button className="ui-btn" onClick={handleAddDelivery} disabled={availableOrders.length === 0}>
          <Plus size={17} />
          Add Delivery
        </button>
      </PageHeader>

      {error && (
        <div className="ui-error">
          {error}
          <button type="button" onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      <StatCards items={stats} />

      <Breakdown
        title="Delivery progress"
        segments={[
          { label: "Delivered", value: countByDisplay("Delivered"), tone: "green" },
          { label: "In transit", value: countByDisplay("In Transit"), tone: "blue" },
          { label: "Pending", value: countByDisplay("Pending"), tone: "amber" },
          { label: "Delayed", value: countByDisplay("Delayed"), tone: "red" },
        ]}
      />

      <section className="ui-card">
        <div className="ui-toolbar">
          <h2>All deliveries</h2>
          <label className="ui-search">
            <Search size={16} />
            <input
              placeholder="Search PO number or supplier..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>

        <Tabs
          options={["All", "Pending", "In Transit", "Delivered", "Overdue"]}
          value={filterStatus}
          onChange={setFilterStatus}
        />

        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Purchase order</th>
                <th>Supplier</th>
                <th>Expected</th>
                <th>Delivered on</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="ui-empty">Loading deliveries...</td></tr>
              ) : filteredDeliveries.length === 0 ? (
                <tr>
                  <td colSpan="6" className="ui-empty">
                    No deliveries found.
                    {deliveries.length === 0 && " Click \"Add Delivery\" to create your first one."}
                  </td>
                </tr>
              ) : (
                filteredDeliveries.map((delivery) => {
                  const displayStatus = getDisplayStatus(delivery);

                  return (
                    <tr key={delivery._id}>
                      <td className="ui-id">{delivery.purchaseOrder?.poNumber || "N/A"}</td>
                      <td><Company name={delivery.purchaseOrder?.supplier?.companyName} /></td>
                      <td>{formatDate(delivery.expectedDate)}</td>
                      <td>{formatDate(delivery.actualDate)}</td>
                      <td>
                        <span className={`ui-badge ${getStatusClass(displayStatus)}`}>
                          {displayStatus}
                        </span>
                      </td>
                      <td>
                        <div className="ui-row-actions">
                          <button className="ui-icon-btn" onClick={() => handleEditDelivery(delivery)} title="Edit delivery">
                            <Pencil size={15} />
                          </button>
                          <button className="ui-icon-btn danger" onClick={() => handleDeleteDelivery(delivery._id)} title="Delete delivery">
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
          title={editingDelivery ? "Edit Delivery" : "Add New Delivery"}
          subtitle="Enter the delivery details below."
          onClose={() => setShowModal(false)}
        >
          <form className="ui-form" onSubmit={handleSaveDelivery}>
            <label className="wide">
              Purchase Order *
              <select name="purchaseOrder" value={formData.purchaseOrder} onChange={handleChange} required disabled={!!editingDelivery}>
                <option value="">Select Purchase Order</option>
                {editingDelivery && (
                  <option value={editingDelivery.purchaseOrder?._id}>
                    {editingDelivery.purchaseOrder?.poNumber || "Selected order"}
                  </option>
                )}
                {availableOrders.map((order) => (
                  <option key={order._id} value={order._id}>
                    {order.poNumber} - {order.supplier?.companyName || "Unknown Supplier"}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Expected Delivery Date *
              <input type="date" name="expectedDate" value={formData.expectedDate} onChange={handleChange} required />
            </label>

            <label>
              Delivery Status *
              <select name="status" value={formData.status} onChange={handleChange}>
                <option value="Pending">Pending</option>
                <option value="In Transit">In Transit</option>
                <option value="Delivered">Delivered</option>
                <option value="Delayed">Delayed</option>
              </select>
            </label>

            {formData.status === "Delivered" && (
              <label className="wide">
                Actual Delivery Date
                <input type="date" name="actualDate" value={formData.actualDate} onChange={handleChange} />
              </label>
            )}

            <label className="wide">
              Notes
              <textarea name="notes" value={formData.notes} onChange={handleChange} placeholder="Enter delivery notes..." rows="3" />
            </label>

            <div className="ui-form-actions">
              <button type="button" className="ui-btn light" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="ui-btn" disabled={saving || (!editingDelivery && !formData.purchaseOrder)}>
                {saving ? "Saving..." : editingDelivery ? "Update Delivery" : "Create Delivery"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default Deliveries;