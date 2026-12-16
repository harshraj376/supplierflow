
import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  ShoppingCart,
  Truck,
  Users,
  FileText,
  Search,
  Bell,
  ArrowUpRight,
  Package,
  Clock,
  CircleDollarSign,
  Menu,
} from "lucide-react";

function Dashboard() {
  const [orders, setOrders] = useState([]);
const [suppliers, setSuppliers] = useState([]);
const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const [ordersResponse, suppliersResponse, invoicesResponse] =
  await Promise.all([
    fetch("http://localhost:5050/api/purchase-orders"),
    fetch("http://localhost:5050/api/suppliers"),
    fetch("http://localhost:5050/api/invoices"),
  ]);

        if (
  !ordersResponse.ok ||
  !suppliersResponse.ok ||
  !invoicesResponse.ok
) {
          throw new Error("Failed to fetch dashboard data.");
        }

        const ordersData = await ordersResponse.json();
        const suppliersData = await suppliersResponse.json();
        const invoicesData = await invoicesResponse.json();

        setOrders(ordersData);
        setSuppliers(suppliersData);
        setInvoices(invoicesData);
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const inTransitOrders = orders.filter(
    (order) => order.status === "In Transit"
  ).length;

  const receivedOrders = orders.filter(
    (order) => order.status === "Received"
  ).length;

  const activeSuppliers = suppliers.filter(
    (supplier) => supplier.status === "Active"
  ).length;

  const totalOrderValue = orders.reduce(
    (total, order) => total + Number(order.amount || 0),
    0
  );

  const totalInvoiceValue = invoices.reduce(
  (total, invoice) => total + Number(invoice.amount || 0),
  0
);

const paidInvoiceAmount = invoices
  .filter((invoice) => invoice.paymentStatus === "Paid")
  .reduce((total, invoice) => total + Number(invoice.amount || 0), 0);

const outstandingInvoiceAmount = invoices
  .filter((invoice) => invoice.paymentStatus === "Unpaid")
  .reduce((total, invoice) => total + Number(invoice.amount || 0), 0);

const today = new Date();
const todayString = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0"),
].join("-");

const overdueInvoiceCount = invoices.filter((invoice) => {
  return (
    invoice.paymentStatus === "Unpaid" &&
    invoice.dueDate?.slice(0, 10) < todayString
  );
}).length;

  const stats = [
    {
      title: "Total Purchase Orders",
      value: orders.length,
      icon: ShoppingCart,
    },

  {
  title: "Total Invoice Value",
  value: `₹${totalInvoiceValue.toLocaleString("en-IN")}`,
  icon: FileText,
},
{
  title: "Paid Invoice Amount",
  value: `₹${paidInvoiceAmount.toLocaleString("en-IN")}`,
  icon: CircleDollarSign,
},
{
  title: "Outstanding Amount",
  value: `₹${outstandingInvoiceAmount.toLocaleString("en-IN")}`,
  icon: Clock,
},
{
  title: "Overdue Invoices",
  value: overdueInvoiceCount,
  icon: FileText,
},
    {
      title: "Pending Orders",
      value: pendingOrders,
      icon: Clock,
    },
    {
      title: "Active Suppliers",
      value: activeSuppliers,
      icon: Users,
    },
    {
      title: "Total Purchase Order Value",
      value: `₹${totalOrderValue.toLocaleString("en-IN")}`,
      icon: CircleDollarSign,
    },
  ];

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  return (
    <div className="app-layout">
      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu">
            <Menu size={22} />
          </button>

          <div className="search-box">
            <Search size={18} />
            <input placeholder="Search anything..." />
            <span>⌘ K</span>
          </div>

          <div className="topbar-right">
            <button className="icon-button">
              <Bell size={19} />
              <span className="notification-dot"></span>
            </button>

            <div className="profile">
              <div className="avatar">HR</div>
              <div>
                <strong>Harsh Raj</strong>
                <small>Administrator</small>
              </div>
            </div>
          </div>
        </header>

        {error && (
          <p className="error-message">{error}</p>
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

                <h2>
                  {loading ? "..." : stat.value}
                </h2>

                <div className="stat-footer">
                  <span>Live database data</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Purchase Orders */}
        <section className="orders-section">
          <div className="section-heading">
            <div>
              <h2>Recent Purchase Orders</h2>
              <p>Track and manage your latest purchase orders.</p>
            </div>

            <NavLink
              to="/purchase-orders"
              className="secondary-button"
            >
              View all orders
              <ArrowUpRight size={16} />
            </NavLink>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ORDER ID</th>
                  <th>SUPPLIER</th>
                  <th>ORDER DATE</th>
                  <th>AMOUNT</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5">Loading orders...</td>
                  </tr>
                ) : recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan="5">No purchase orders found.</td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr key={order._id}>
                      <td className="order-id">
                        {order.poNumber}
                      </td>

                      <td>
                        {order.supplier?.companyName || "Unknown Supplier"}
                      </td>

                      <td>
                        {new Date(order.date).toLocaleDateString(
                          "en-IN",
                          {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          }
                        )}
                      </td>

                      <td className="amount">
                        ₹{Number(order.amount).toLocaleString("en-IN")}
                      </td>

                      <td>
                        <span
                          className={`status ${order.status
                            .toLowerCase()
                            .replace(" ", "-")}`}
                        >
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom Cards */}
        <div className="bottom-grid">
          <div className="info-card">
            <div className="info-icon warning">
              <Truck size={21} />
            </div>

            <div>
              <p>Orders In Transit</p>
              <h2>{loading ? "..." : inTransitOrders}</h2>
              <small>Currently being delivered</small>
            </div>
          </div>

          <div className="info-card">
            <div className="info-icon success">
              <Package size={21} />
            </div>

            <div>
              <p>Received Orders</p>
              <h2>{loading ? "..." : receivedOrders}</h2>
              <small>Successfully received</small>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
