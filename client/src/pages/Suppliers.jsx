
import { useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  Plus,
  X,
  Pencil,
  Trash2,
} from "lucide-react";

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);

  const [formData, setFormData] = useState({
    companyName: "",
    contactPerson: "",
    email: "",
    phone: "",
    address: "",
    paymentTerms: "Net 30",
    status: "Active",
  });

  async function fetchSuppliers() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "http://localhost:5050/api/suppliers"
      );

      if (!response.ok) {
        throw new Error("Failed to fetch suppliers");
      }

      const data = await response.json();
      setSuppliers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const filteredSuppliers = suppliers.filter((supplier) =>
    `${supplier.companyName} ${supplier.contactPerson} ${supplier.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function openCreateForm() {
    setEditingSupplier(null);
    setFormData({
      companyName: "",
      contactPerson: "",
      email: "",
      phone: "",
      address: "",
      paymentTerms: "Net 30",
      status: "Active",
    });
    setShowForm(true);
  }

  function openEditForm(supplier) {
    setEditingSupplier(supplier);
    setFormData({
      companyName: supplier.companyName || "",
      contactPerson: supplier.contactPerson || "",
      email: supplier.email || "",
      phone: supplier.phone || "",
      address: supplier.address || "",
      paymentTerms: supplier.paymentTerms || "Net 30",
      status: supplier.status || "Active",
    });
    setShowForm(true);
  }

  async function handleSaveSupplier(e) {
    e.preventDefault();

    try {
      const response = await fetch(
        editingSupplier
          ? `http://localhost:5050/api/suppliers/${editingSupplier._id}`
          : "http://localhost:5050/api/suppliers",
        {
          method: editingSupplier ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save supplier");
      }

      await fetchSuppliers();
      setShowForm(false);
      setEditingSupplier(null);
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleDeleteSupplier(supplierId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this supplier?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5050/api/suppliers/${supplierId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete supplier");
      }

      await fetchSuppliers();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <main className="main-content">
      <div className="page-header">
        <div>
          <h1>Suppliers</h1>
          <p>Manage your supplier relationships.</p>
        </div>

        <div className="po-controls">
          <button className="primary-btn" onClick={fetchSuppliers}>
            <RefreshCw size={17} />
            Refresh
          </button>

          <button className="po-create-btn" onClick={openCreateForm}>
            <Plus size={18} />
            Add Supplier
          </button>
        </div>
      </div>

      <div className="po-toolbar">
        <div className="po-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search suppliers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="po-table-container">
        {loading ? (
          <p className="po-empty">Loading suppliers...</p>
        ) : error ? (
          <p className="po-empty">{error}</p>
        ) : filteredSuppliers.length === 0 ? (
          <p className="po-empty">No suppliers found.</p>
        ) : (
          <table className="po-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Contact Person</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Payment Terms</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredSuppliers.map((supplier) => (
                <tr key={supplier._id}>
                  <td>{supplier.companyName}</td>
                  <td>{supplier.contactPerson}</td>
                  <td>{supplier.email}</td>
                  <td>{supplier.phone}</td>
                  <td>{supplier.paymentTerms}</td>
                  <td>{supplier.status}</td>
                  <td>
                    <button
                      type="button"
                      className="po-edit-btn"
                      onClick={() => openEditForm(supplier)}
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      type="button"
                      className="po-delete-btn"
                      onClick={() =>
                        handleDeleteSupplier(supplier._id)
                      }
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <div className="po-modal-backdrop">
          <div className="po-modal">
            <div className="po-modal-heading">
              <div>
                <h2>
                  {editingSupplier ? "Edit Supplier" : "Add Supplier"}
                </h2>
                <p>Enter your supplier details.</p>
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

            <form onSubmit={handleSaveSupplier}>
              <label>
                Company Name
                <input
                  type="text"
                  value={formData.companyName}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      companyName: e.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Contact Person
                <input
                  type="text"
                  value={formData.contactPerson}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      contactPerson: e.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Email
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      email: e.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Phone
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      phone: e.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Address
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      address: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Payment Terms
                <select
                  value={formData.paymentTerms}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      paymentTerms: e.target.value,
                    })
                  }
                >
                  <option value="Net 15">Net 15</option>
                  <option value="Net 30">Net 30</option>
                  <option value="Net 45">Net 45</option>
                  <option value="Net 60">Net 60</option>
                  <option value="Due on Receipt">Due on Receipt</option>
                </select>
              </label>

              <label>
                Status
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      status: e.target.value,
                    })
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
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
                  {editingSupplier ? "Save Changes" : "Add Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default Suppliers;
