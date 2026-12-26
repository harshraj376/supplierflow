import { useState, useEffect } from "react";
import {
  Search,
  Plus,
  X,
  ShoppingCart,
  CalendarDays,
  Package,
  Pencil,
  Trash2,
} from "lucide-react";



function PurchaseOrders() {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);

  const [formData, setFormData] = useState({
    supplier: "",
    amount: "",
    date: "",
  });



  useEffect(() => {
    fetchOrders();
    fetchSuppliers();
  }, []);

  async function fetchOrders() {
    try {
      setLoading(true);

      const response = await fetch("http://localhost:5050/api/purchase-orders");

      if (!response.ok) {
        throw new Error("Failed to fetch purchase orders");
      }

      const data = await response.json();
      setOrders(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchSuppliers() {
    try {
      const response = await fetch("http://localhost:5050/api/suppliers");

      if (!response.ok) {
        throw new Error("Failed to fetch suppliers");
      }

      const data = await response.json();
      setSuppliers(data);
    } catch (error) {
      setError(error.message);
    }
  }

  const filteredOrders = orders.filter((order) => {
    const supplierName = order.supplier?.companyName || "";

    const matchesSearch =
      order.poNumber.toLowerCase().includes(search.toLowerCase()) ||
      supplierName.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  

async function handleCreateOrder(e) {
  e.preventDefault();

  try {
    const response = await fetch(
      editingOrder
        ? `http://localhost:5050/api/purchase-orders/${editingOrder._id}`
        : "http://localhost:5050/api/purchase-orders",
      {
        method: editingOrder ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          poNumber: editingOrder?.poNumber || `PO-${Date.now()}`,
          supplier: formData.supplier,
          date: formData.date,
          amount: Number(formData.amount),
          status: editingOrder?.status || "Pending",
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to save purchase order");
    }

    await fetchOrders();

    setFormData({
      supplier: "",
      amount: "",
      date: "",
    });

    setEditingOrder(null);
    setShowForm(false);
  } catch (error) {
    alert(error.message);
  }
}

async function handleDeleteOrder(orderId) {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this purchase order?"
  );

  if (!confirmDelete) return;

  try {
    const response = await fetch(
      `http://localhost:5050/api/purchase-orders/${orderId}`,
      {
        method: "DELETE",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to delete purchase order");
    }

    await fetchOrders();
  } catch (error) {
    alert(error.message);
    console.error("Delete error:", error);
  }
}



  function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  }

  return (
    <div className="po-page">
      <div className="po-heading">
        <div>
          <h1>Purchase Orders</h1>
          <p>Manage and track all your supplier purchase orders.</p>
        </div>

       <button
  className="po-create-btn"
  onClick={() => {
    setEditingOrder(null);
    setFormData({ supplier: "", amount: "", date: "" });
    setShowForm(true);
  }}
>
          <Plus size={18} />
          Create Purchase Order
        </button>
      </div>

      <div className="po-summary">
        <div className="po-summary-card">
          <div className="po-summary-icon">
            <ShoppingCart size={21} />
          </div>
          <span>Total Orders</span>
          <h2>{orders.length}</h2>
        </div>

        <div className="po-summary-card">
          <div className="po-summary-icon">
            <Package size={21} />
          </div>
          <span>Pending Orders</span>
          <h2>{orders.filter((o) => o.status === "Pending").length}</h2>
        </div>

        <div className="po-summary-card">
          <div className="po-summary-icon">
            <CalendarDays size={21} />
          </div>
          <span>Total Order Value</span>
          <h2>
            {formatCurrency(
              orders.reduce((total, order) => total + order.amount, 0)
            )}
          </h2>
        </div>
      </div>

      <div className="po-table-card">
        <div className="po-toolbar">
          <div>
            <h2>All Purchase Orders</h2>
            <p>View and manage your orders.</p>
          </div>

          <div className="po-controls">
            <div className="po-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search orders or suppliers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Transit">In Transit</option>
              <option value="Received">Received</option>
            </select>
          </div>
        </div>

        <div className="po-table-wrapper">
          <table className="po-table">
            <thead>
              <tr>
                <th>PO NUMBER</th>
                <th>SUPPLIER</th>
                <th>ORDER DATE</th>
                <th>AMOUNT</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td colSpan="6" className="po-empty">
                    Loading purchase orders...
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td colSpan="6" className="po-empty">
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && filteredOrders.map((order) => (
                <tr key={order._id}>
                  <td className="po-number">{order.poNumber}</td>
                  <td>{order.supplier?.companyName || "Unknown Supplier"}</td>
                  <td>
                    {new Date(order.date).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="po-amount">
                    {formatCurrency(order.amount)}
                  </td>
                  <td>
  <span
    className={`po-status ${order.status
      .toLowerCase()
      .replace(" ", "-")}`}
  >
    {order.status}
  </span>
</td>
 
<td>
  <button
    type="button"
    className="po-edit-btn"
    onClick={() => {
      setEditingOrder(order);
      setFormData({
        supplier: order.supplier?._id || "",
        amount: String(order.amount),
        date: new Date(order.date).toISOString().slice(0, 10),
      });
      setShowForm(true);
    }}
  >
    <Pencil size={15} />
    Edit
  </button>

  <button
    type="button"
    className="po-delete-btn"
    onClick={() => handleDeleteOrder(order._id)}
  >
    <Trash2 size={15} />
    Delete
  </button>
</td>

                </tr>
              ))}
              {!loading && !error && filteredOrders.length === 0 && (
                <tr>
                  <td colSpan="6" className="po-empty">
                    No purchase orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="po-table-footer">
          Showing {filteredOrders.length} of {orders.length} orders
        </div>
      </div>

      {showForm && (
        <div className="po-modal-backdrop">
          <div className="po-modal">
            <div className="po-modal-heading">
              <div>
                <h2>{editingOrder ? "Edit Purchase Order" : "Create Purchase Order"}</h2>
                 <p>Enter the order details.</p>
              </div>

              <button
                type="button"
                className="po-close-btn"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateOrder}>

              <label>
                Select Supplier
                <select
                  value={formData.supplier}
                  onChange={(e) =>
                    setFormData({ ...formData, supplier: e.target.value })
                  }
                  required
                >
                  <option value="">Choose a supplier</option>

                  {suppliers.map((supplier) => (
                    <option key={supplier._id} value={supplier._id}>
                      {supplier.companyName}
                    </option>
                  ))}
                </select>
              </label>


              <label>
                Order amount (₹)
                <input
                  type="number"
                  min="1"
                  placeholder="Enter amount"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData({ ...formData, amount: e.target.value })
                  }
                  required
                />
              </label>

              <label>
                Order date
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  required
                />
              </label>

              <div className="po-modal-actions">
                <button
                  type="button"
                  className="po-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="po-create-btn">
                    {editingOrder ? "Save Changes" : "Create Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchaseOrders;
