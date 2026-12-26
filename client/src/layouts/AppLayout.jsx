import { Outlet, NavLink, Link } from "react-router-dom";
import {
  Package,
  LayoutDashboard,
  ShoppingCart,
  Truck,
  Users,
  FileText,
  Settings,
  Bot,
} from "lucide-react";

import "./AppLayout.css";

const pages = [
  { to: "/", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/purchase-orders", label: "Purchase Orders", Icon: ShoppingCart },
  { to: "/deliveries", label: "Deliveries", Icon: Truck },
  { to: "/suppliers", label: "Suppliers", Icon: Users },
  { to: "/invoices", label: "Invoices", Icon: FileText },
  { to: "/ai-assistant", label: "AI Assistant", Icon: Bot },
];

function AppLayout() {
  return (
    <div className="app-layout">
      <div className="app-shell">
        <header className="app-header">
          <Link to="/" className="brand">
            <span className="brand-icon">
              <Package size={20} />
            </span>
            SupplierFlow
          </Link>

          <nav className="top-nav">
            {pages.map(({ to, label }) => (
              <NavLink key={to} to={to} end={to === "/"}>
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="header-user">
            <span className="header-avatar">HR</span>
            <span className="header-name">
              <strong>Harsh Raj</strong>
              <small>Administrator</small>
            </span>
          </div>
        </header>

        <div className="app-body">
          <aside className="side-rail">
            <div className="rail-group">
              {pages.map(({ to, label, Icon }) => (
                <NavLink key={to} to={to} end={to === "/"} title={label} aria-label={label}>
                  <Icon size={18} />
                </NavLink>
              ))}
            </div>
            <div className="rail-group">
              <NavLink to="/settings" title="Settings" aria-label="Settings">
                <Settings size={18} />
              </NavLink>
            </div>
          </aside>

          <div className="app-content">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}

export default AppLayout;