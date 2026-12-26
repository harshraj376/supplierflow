import { useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  Users,
  UserCheck,
  UserX,
  Mail,
  Phone,
} from "lucide-react";
import { PageHeader, StatCards, Modal } from "../components/ui";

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

  const activeCount = suppliers.filter((s) => s.status === "Active").length;
  const tones = ["orange", "blue", "green", "purple", "amber"];

  return (
    <div className="ui-page">
      <PageHeader title="Suppliers" subtitle="Manage your supplier relationships.">
        <button className="ui-btn light" onClick={fetchSuppliers}>
          <RefreshCw size={16} />
          Refresh
        </button>
        <button className="ui-btn" onClick={openCreateForm}>
          <Plus size={17} />
          Add Supplier
        </button>
      </PageHeader>

      <StatCards
        items={[
          { label: "Total suppliers", value: suppliers.length, note: "In your network", icon: Users },
          { label: "Active", value: activeCount, note: "Ready for orders", icon: UserCheck, tone: "green" },
          { label: "Inactive", value: suppliers.length - activeCount, note: "Not in use", icon: UserX, tone: "red" },
        ]}
      />

      <div className="ui-toolbar">
        <h2>Supplier directory</h2>
        <label className="ui-search">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search suppliers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>

      {loading ? (
        <div className="ui-card ui-empty">Loading suppliers...</div>
      ) : error ? (
        <div className="ui-error">{error}</div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="ui-card ui-empty">No suppliers found.</div>
      ) : (
        <div className="ui-supplier-grid">
          {filteredSuppliers.map((supplier, index) => {
            const tone = tones[index % tones.length];

            return (
              <article className={`ui-supplier ${tone}`} key={supplier._id}>
                <div className="ui-supplier-head">
                  <span className={`ui-avatar large ${tone}`}>
                    {(supplier.companyName || "?").slice(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <h3>{supplier.companyName}</h3>
                    <p>{supplier.contactPerson}</p>
                  </div>
                  <span className={`ui-badge ${(supplier.status || "").toLowerCase()}`}>
                    {supplier.status}
                  </span>
                </div>

                <p className="ui-line"><Mail size={14} />{supplier.email}</p>
                <p className="ui-line"><Phone size={14} />{supplier.phone}</p>

                <div className="ui-supplier-foot">
                  <span>{supplier.paymentTerms}</span>
                  <div className="ui-row-actions">
                    <button type="button" className="ui-icon-btn" onClick={() => openEditForm(supplier)} title="Edit supplier">
                      <Pencil size={15} />
                    </button>
                    <button type="button" className="ui-icon-btn danger" onClick={() => handleDeleteSupplier(supplier._id)} title="Delete supplier">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {showForm && (
        <Modal
          title={editingSupplier ? "Edit Supplier" : "Add Supplier"}
          subtitle="Enter your supplier details."
          onClose={() => setShowForm(false)}
        >
          <form className="ui-form" onSubmit={handleSaveSupplier}>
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

              <div className="ui-form-actions">
                <button type="button" className="ui-btn light" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="ui-btn">
                  {editingSupplier ? "Save Changes" : "Add Supplier"}
                </button>
              </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default Suppliers;