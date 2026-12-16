import { Outlet } from "react-router-dom";
import {
  Package,
  LayoutDashboard,
  ShoppingCart,
  Truck,
  Users,
  FileText,
  Settings,
} from "lucide-react";

import { NavLink } from "react-router-dom";

function AppLayout() {
  return (
    <div className="app-layout">

     <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Package size={22} />
          </div>
          <span>SupplierFlow</span>
        </div>

        <div className="nav-section">
          <p className="nav-label">WORKSPACE</p>

          
<nav>
  <NavLink
    to="/"
    end
    className={({ isActive }) =>
      `nav-item ${isActive ? "active" : ""}`
    }
  >
    <LayoutDashboard size={19} />
    Dashboard
  </NavLink>

  <NavLink
    to="/purchase-orders"
    className={({ isActive }) =>
      `nav-item ${isActive ? "active" : ""}`
    }
  >
    <ShoppingCart size={19} />
    Purchase Orders
  </NavLink>

  <NavLink
    to="/deliveries"
    className={({ isActive }) =>
      `nav-item ${isActive ? "active" : ""}`
    }
  >
    <Truck size={19} />
    Deliveries
  </NavLink>

  <NavLink
    to="/suppliers"
    className={({ isActive }) =>
      `nav-item ${isActive ? "active" : ""}`
    }
  >
    <Users size={19} />
    Suppliers
  </NavLink>

  <NavLink
    to="/invoices"
    className={({ isActive }) =>
      `nav-item ${isActive ? "active" : ""}`
    }
  >
    <FileText size={19} />
    Invoices
  </NavLink>
</nav>

        </div>

        <div className="sidebar-bottom">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
            `nav-item ${isActive ? "active" : ""}`
             }>
            <Settings size={19} />
             Settings
          </NavLink>
        </div>
      </aside>

      <Outlet />

    </div>
  );
}

export default AppLayout;