import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  ShoppingCart,
  Truck,
  Users,
  FileText,
  ArrowUpRight,
  Package,
  Clock,
  CircleDollarSign,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  X,
  CalendarDays,
  Building2,
  IndianRupee,
  Wallet,
  Activity,
  TrendingUp,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [invoices, setInvoices] = useState([]);

  const [insights, setInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [insightsError, setInsightsError] = useState("");

  const [selectedInsight, setSelectedInsight] = useState(null);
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

        const [ordersData, suppliersData, invoicesData] =
          await Promise.all([
            ordersResponse.json(),
            suppliersResponse.json(),
            invoicesResponse.json(),
          ]);

        setOrders(Array.isArray(ordersData) ? ordersData : []);
        setSuppliers(Array.isArray(suppliersData) ? suppliersData : []);
        setInvoices(Array.isArray(invoicesData) ? invoicesData : []);
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    const fetchAIInsights = async () => {
      try {
        setInsightsLoading(true);
        setInsightsError("");

        const response = await fetch(
          "http://localhost:5050/api/ai/insights"
        );

        if (!response.ok) {
          throw new Error("Failed to load AI insights.");
        }

        const data = await response.json();
        setInsights(data);
      } catch (err) {
        setInsightsError(
          err.message || "Unable to load business insights."
        );
      } finally {
        setInsightsLoading(false);
      }
    };

    fetchDashboardData();
    fetchAIInsights();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedInsight(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Business calculations
  const pendingOrders = orders.filter((o) => o.status === "Pending").length;
  const inTransitOrders = orders.filter((o) => o.status === "In Transit").length;
  const receivedOrders = orders.filter((o) => o.status === "Received").length;
  const activeSuppliers = suppliers.filter((s) => s.status === "Active").length;

  const sumAmounts = (rows) =>
    rows.reduce((total, row) => total + Number(row.amount || 0), 0);

  const totalOrderValue = sumAmounts(orders);
  const totalInvoiceValue = sumAmounts(invoices);
  const paidInvoiceAmount = sumAmounts(
    invoices.filter((i) => i.paymentStatus === "Paid")
  );
  const outstandingInvoiceAmount = sumAmounts(
    invoices.filter((i) => i.paymentStatus === "Unpaid")
  );

  const today = new Date();

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  const formatAmount = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const riskIcons = {
    delivery: Truck,
    invoice: FileText,
    orders: ShoppingCart,
    success: CheckCircle2,
  };

  const openInsight = (item, category) => {
    setSelectedInsight({ ...item, category });
  };

  const riskAlerts = insights?.riskAlerts || [];
  const recommendations = insights?.recommendations || [];

  const hour = today.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // Invoice amounts for the last six months, by issue date
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth() - 5 + i, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const rows = invoices.filter((inv) => inv.issueDate?.slice(0, 7) === key);

    return {
      key,
      label: date.toLocaleDateString("en-IN", { month: "short" }),
      paid: sumAmounts(rows.filter((inv) => inv.paymentStatus === "Paid")),
      unpaid: sumAmounts(rows.filter((inv) => inv.paymentStatus === "Unpaid")),
    };
  });
  const chartMax = Math.max(1, ...months.map((m) => m.paid + m.unpaid));

  return (
    <>
      <main className="main-content">
        <div className="sf-dashboard">
          <section className="sf-welcome">
            <div>
              <span className="sf-eyebrow">SUPPLIERFLOW / OVERVIEW</span>
              <h1>{greeting}, Harsh 👋</h1>
              <p>
                Here's what's happening across your suppliers, orders and
                finances.
              </p>
            </div>

            <div className="sf-date">
              <CalendarDays size={16} />
              {today.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </div>
          </section>

          {error && (
            <div className="sf-error-message">
              <AlertTriangle size={17} />
              {error}
            </div>
          )}

          <section className="sf-overview-grid">
            {/* Business overview */}
            <article className="sf-panel sf-business-panel">
              <div className="sf-panel-heading">
                <div>
                  <span className="sf-panel-kicker">BUSINESS OVERVIEW</span>
                  <h2>Operations summary</h2>
                </div>
                <div className="sf-panel-heading-icon orange">
                  <Wallet size={19} />
                </div>
              </div>

              <div className="sf-primary-balance">
                <span>Total purchase order value</span>
                <h2>{loading ? "..." : formatAmount(totalOrderValue)}</h2>
                <div className="sf-balance-caption">
                  <TrendingUp size={14} />
                  <span>Across all purchase orders</span>
                </div>
              </div>

              <div className="sf-panel-divider"></div>

              <div className="sf-mini-section-heading">
                <strong>Supplier network</strong>
                <NavLink to="/suppliers">
                  View all <ArrowUpRight size={13} />
                </NavLink>
              </div>

              <div className="sf-supplier-summary">
                <div className="sf-supplier-icon">
                  <Users size={19} />
                </div>
                <div className="sf-supplier-info">
                  <strong>{loading ? "..." : suppliers.length}</strong>
                  <span>Total suppliers</span>
                </div>
                <div className="sf-supplier-active">
                  <span className="sf-status-dot"></span>
                  <strong>{loading ? "..." : activeSuppliers}</strong>
                  <span>Active</span>
                </div>
              </div>

              <div className="sf-panel-divider"></div>

              <div className="sf-mini-section-heading">
                <strong>Quick access</strong>
              </div>

              <div className="sf-quick-actions">
                <NavLink to="/purchase-orders">
                  <span className="sf-quick-icon orange">
                    <ShoppingCart size={16} />
                  </span>
                  <span>Orders</span>
                  <ArrowUpRight size={14} />
                </NavLink>
                <NavLink to="/invoices">
                  <span className="sf-quick-icon purple">
                    <FileText size={16} />
                  </span>
                  <span>Invoices</span>
                  <ArrowUpRight size={14} />
                </NavLink>
                <NavLink to="/suppliers">
                  <span className="sf-quick-icon green">
                    <Users size={16} />
                  </span>
                  <span>Suppliers</span>
                  <ArrowUpRight size={14} />
                </NavLink>
              </div>
            </article>

            {/* Key figures */}
            <div className="sf-metrics-panel">
              <div className="sf-metrics-heading">
                <div>
                  <span className="sf-panel-kicker">
                    FINANCIAL & ORDER SNAPSHOT
                  </span>
                  <h2>Key figures</h2>
                </div>
                <span className="sf-live-label">
                  <span></span> Live
                </span>
              </div>

              <div className="sf-metrics-grid">
                <article className="sf-metric-card sf-metric-orange">
                  <div className="sf-metric-top">
                    <span className="sf-metric-icon">
                      <ShoppingCart size={18} />
                    </span>
                    <span className="sf-metric-label">Purchase orders</span>
                  </div>
                  <h3>{loading ? "..." : orders.length}</h3>
                  <span className="sf-metric-foot">
                    {pendingOrders} pending orders
                  </span>
                </article>

                <article className="sf-metric-card sf-metric-purple">
                  <div className="sf-metric-top">
                    <span className="sf-metric-icon">
                      <FileText size={18} />
                    </span>
                    <span className="sf-metric-label">Total invoices</span>
                  </div>
                  <h3>{loading ? "..." : formatAmount(totalInvoiceValue)}</h3>
                  <span className="sf-metric-foot">
                    {invoices.length} invoice records
                  </span>
                </article>

                <article className="sf-metric-card sf-metric-green">
                  <div className="sf-metric-top">
                    <span className="sf-metric-icon">
                      <CircleDollarSign size={18} />
                    </span>
                    <span className="sf-metric-label">Paid amount</span>
                  </div>
                  <h3>{loading ? "..." : formatAmount(paidInvoiceAmount)}</h3>
                  <span className="sf-metric-foot">
                    Successfully paid invoices
                  </span>
                </article>

                <article className="sf-metric-card sf-metric-blue">
                  <div className="sf-metric-top">
                    <span className="sf-metric-icon">
                      <Wallet size={18} />
                    </span>
                    <span className="sf-metric-label">Outstanding</span>
                  </div>
                  <h3>
                    {loading ? "..." : formatAmount(outstandingInvoiceAmount)}
                  </h3>
                  <span className="sf-metric-foot">
                    {invoices.filter((i) => i.paymentStatus === "Unpaid").length}{" "}
                    unpaid invoices
                  </span>
                </article>
              </div>

              <div className="sf-order-status-strip">
                <div className="sf-status-summary">
                  <span className="sf-status-summary-icon blue">
                    <Truck size={17} />
                  </span>
                  <div>
                    <strong>{loading ? "..." : inTransitOrders}</strong>
                    <span>In transit</span>
                  </div>
                </div>
                <div className="sf-status-summary">
                  <span className="sf-status-summary-icon green">
                    <Package size={17} />
                  </span>
                  <div>
                    <strong>{loading ? "..." : receivedOrders}</strong>
                    <span>Received</span>
                  </div>
                </div>
                <div className="sf-status-summary">
                  <span className="sf-status-summary-icon amber">
                    <Clock size={17} />
                  </span>
                  <div>
                    <strong>{loading ? "..." : pendingOrders}</strong>
                    <span>Pending</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Invoice chart */}
            <article className="sf-panel sf-chart-panel">
              <div className="sf-panel-heading">
                <div>
                  <span className="sf-panel-kicker">LAST 6 MONTHS</span>
                  <h2>Invoice overview</h2>
                  <p>Paid and unpaid amounts by issue date.</p>
                </div>
              </div>

              <div className="sf-chart">
                {months.map((month) => (
                  <div className="sf-chart-column" key={month.key}>
                    <div className="sf-chart-track">
                      <span
                        className="unpaid"
                        style={{ height: `${(month.unpaid / chartMax) * 100}%` }}
                        title={`Unpaid ${formatAmount(month.unpaid)}`}
                      />
                      <span
                        className="paid"
                        style={{ height: `${(month.paid / chartMax) * 100}%` }}
                        title={`Paid ${formatAmount(month.paid)}`}
                      />
                    </div>
                    <small>{month.label}</small>
                  </div>
                ))}
              </div>

              <div className="sf-chart-legend">
                <span><i className="paid" /> Paid</span>
                <span><i className="unpaid" /> Unpaid</span>
              </div>
            </article>
          </section>

          <section className="sf-bottom-grid">
            <div className="sf-side-column">
              {/* AI risk monitor */}
              <article className="sf-ai-panel">
                <div className="sf-ai-panel-heading">
                  <div>
                    <span className="sf-ai-kicker">
                      <Sparkles size={13} /> INTELLIGENCE
                    </span>
                    <h2>AI risk monitor</h2>
                    <p>Business issues that need attention.</p>
                  </div>
                  <span className="sf-ai-shield">
                    <ShieldAlert size={20} />
                  </span>
                </div>

                {insightsLoading ? (
                  <div className="sf-ai-loading">
                    <span className="sf-ai-spinner"></span>
                    Checking business data...
                  </div>
                ) : insightsError ? (
                  <div className="sf-ai-error">{insightsError}</div>
                ) : (
                  <>
                    <div className="sf-ai-risk-list">
                      {riskAlerts.length > 0 ? (
                        riskAlerts.slice(0, 4).map((alert) => {
                          const Icon = riskIcons[alert.type] || AlertTriangle;

                          return (
                            <button
                              type="button"
                              className={`sf-ai-risk-row ${alert.severity}`}
                              key={alert.id}
                              onClick={() => openInsight(alert, "Risk details")}
                            >
                              <span className="sf-ai-risk-icon">
                                <Icon size={17} />
                              </span>
                              <span className="sf-ai-risk-text">
                                <strong>{alert.title}</strong>
                                <small>{alert.description}</small>
                              </span>
                              <span className="sf-ai-risk-count">
                                {alert.count}
                              </span>
                              <ArrowUpRight
                                size={14}
                                className="sf-ai-risk-arrow"
                              />
                            </button>
                          );
                        })
                      ) : (
                        <div className="sf-ai-clear">
                          <CheckCircle2 size={22} />
                          <strong>No active risks</strong>
                          <span>Your business data looks clear.</span>
                        </div>
                      )}
                    </div>

                    <div className="sf-ai-panel-footer">
                      <span>{riskAlerts.length} identified risk categories</span>
                      <span className="sf-ai-footer-dot"></span>
                    </div>
                  </>
                )}
              </article>

              {/* Recommendations */}
              <article className="sf-panel sf-recommendations-panel">
                <div className="sf-panel-heading">
                  <div>
                    <span className="sf-panel-kicker">NEXT BEST ACTIONS</span>
                    <h2>Smart recommendations</h2>
                    <p>Suggested actions from your business data.</p>
                  </div>
                  <span className="sf-recommendation-bulb">
                    <Lightbulb size={19} />
                  </span>
                </div>

                {insightsLoading ? (
                  <div className="sf-recommendation-empty">
                    Loading recommendations...
                  </div>
                ) : insightsError ? (
                  <div className="sf-recommendation-empty">
                    Recommendations are unavailable.
                  </div>
                ) : recommendations.length > 0 ? (
                  <div className="sf-recommendation-list">
                    {recommendations.slice(0, 4).map((item) => (
                      <button
                        type="button"
                        className="sf-recommendation-item"
                        key={item.id}
                        onClick={() => openInsight(item, "Recommended action")}
                      >
                        <span className="sf-recommendation-check">
                          <CheckCircle2 size={16} />
                        </span>
                        <span className="sf-recommendation-copy">
                          <strong>{item.title}</strong>
                          <small>{item.description}</small>
                        </span>
                        <ArrowUpRight size={15} />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="sf-recommendation-empty">
                    No recommendations available right now.
                  </div>
                )}

                <NavLink to="/ai-assistant" className="sf-ai-assistant-link">
                  <Sparkles size={15} />
                  Ask SupplierFlow AI
                  <ArrowUpRight size={14} />
                </NavLink>
              </article>
            </div>

            {/* Recent purchase orders */}
            <article className="sf-panel sf-activity-panel">
              <div className="sf-panel-heading sf-activity-heading">
                <div>
                  <span className="sf-panel-kicker">LATEST UPDATES</span>
                  <h2>Recent purchase orders</h2>
                  <p>Your latest order activity.</p>
                </div>
                <NavLink to="/purchase-orders" className="sf-view-all">
                  View all <ArrowUpRight size={14} />
                </NavLink>
              </div>

              <div className="sf-activity-table-wrap">
                <table className="sf-activity-table">
                  <thead>
                    <tr>
                      <th>ORDER</th>
                      <th>SUPPLIER</th>
                      <th>DATE</th>
                      <th>AMOUNT</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan="5" className="sf-table-message">
                          Loading purchase orders...
                        </td>
                      </tr>
                    ) : recentOrders.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="sf-table-message">
                          No purchase orders found.
                        </td>
                      </tr>
                    ) : (
                      recentOrders.map((order) => (
                        <tr key={order._id}>
                          <td className="sf-table-order-id">{order.poNumber}</td>
                          <td>
                            {order.supplier?.companyName || "Unknown supplier"}
                          </td>
                          <td>{formatDate(order.date)}</td>
                          <td className="sf-table-amount">
                            {formatAmount(order.amount)}
                          </td>
                          <td>
                            <span
                              className={`sf-table-status ${String(order.status || "")
                                .toLowerCase()
                                .replace(/\s+/g, "-")}`}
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
            </article>
          </section>

          <div className="sf-dashboard-footer">
            <span>
              <Activity size={14} />
              SupplierFlow business overview
            </span>
            <span>Data is loaded from your local database</span>
          </div>
        </div>
      </main>

      {/* AI insight details drawer */}
      {selectedInsight && (
        <div
          className="ai-drawer-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedInsight(null);
            }
          }}
        >
          <aside
            className="ai-insight-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={selectedInsight.title}
          >
            <div className="ai-drawer-header">
              <div>
                <span className="ai-drawer-eyebrow">
                  {selectedInsight.category}
                </span>
                <h2>{selectedInsight.title}</h2>
              </div>
              <button
                type="button"
                className="ai-drawer-close"
                onClick={() => setSelectedInsight(null)}
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            <p className="ai-drawer-description">
              {selectedInsight.description}
            </p>

            <div className="ai-drawer-summary">
              <span>Affected records</span>
              <strong>{selectedInsight.count ?? 0}</strong>
            </div>

            {selectedInsight.priority && (
              <div className="ai-drawer-priority">
                <span>Priority</span>
                <span
                  className={`ai-priority ${selectedInsight.priority.toLowerCase()}`}
                >
                  {selectedInsight.priority}
                </span>
              </div>
            )}

            <div className="ai-drawer-divider"></div>

            <h3>
              {selectedInsight.category === "Recommended action"
                ? "Related business records"
                : "Affected business records"}
            </h3>

            {selectedInsight.items?.length > 0 ? (
              <div className="ai-drawer-records">
                {selectedInsight.items.map((item) => (
                  <div className="ai-record-card" key={item.id}>
                    <div className="ai-record-heading">
                      <div>
                        <strong>{item.title}</strong>
                        <span>{item.subtitle}</span>
                      </div>
                      {item.status && (
                        <span className="ai-record-status">{item.status}</span>
                      )}
                    </div>

                    <div className="ai-record-details">
                      {item.expectedDate && (
                        <div>
                          <CalendarDays size={15} />
                          <span>Expected: {item.expectedDate}</span>
                        </div>
                      )}
                      {item.dueDate && (
                        <div>
                          <CalendarDays size={15} />
                          <span>Due: {item.dueDate}</span>
                        </div>
                      )}
                      {item.date && (
                        <div>
                          <CalendarDays size={15} />
                          <span>Date: {item.date}</span>
                        </div>
                      )}
                      {item.amount !== undefined && (
                        <div>
                          <IndianRupee size={15} />
                          <span>{formatAmount(item.amount)}</span>
                        </div>
                      )}
                      {item.purchaseOrder && (
                        <div>
                          <ShoppingCart size={15} />
                          <span>PO: {item.purchaseOrder}</span>
                        </div>
                      )}
                      {item.actualDate && (
                        <div>
                          <Truck size={15} />
                          <span>Actual date: {item.actualDate}</span>
                        </div>
                      )}
                    </div>

                    {item.description && (
                      <p className="ai-record-description">
                        {item.description}
                      </p>
                    )}

                    {item.path && (
                      <NavLink
                        to={item.path}
                        className="ai-record-link"
                        onClick={() => setSelectedInsight(null)}
                      >
                        Open related page
                        <ArrowUpRight size={15} />
                      </NavLink>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="ai-drawer-empty">
                <Building2 size={24} />
                <p>No individual records are available for this insight.</p>
              </div>
            )}

            {selectedInsight.path && (
              <NavLink
                to={selectedInsight.path}
                className="ai-drawer-main-link"
                onClick={() => setSelectedInsight(null)}
              >
                Open related section
                <ArrowUpRight size={16} />
              </NavLink>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

export default Dashboard;