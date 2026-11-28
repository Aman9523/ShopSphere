
import React from "react";
import { Link } from "react-router-dom";
import {
  Package,
  PlusCircle,
  ShoppingBag,
  LayoutDashboard,
} from "lucide-react";
import "./AdminDashboard.css";

function AdminDashboard() {
  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Welcome to ShopSphere Admin Panel</p>
        </div>
      </div>

      <div className="admin-stats">

        <Link to="/admin" className="admin-card">
          <LayoutDashboard size={30} />
          <h3>Dashboard</h3>
          <p>Manage your store</p>
        </Link>

        <Link to="/admin/products" className="admin-card">
          <Package size={30} />
          <h3>Products</h3>
          <p>Manage your products</p>
        </Link>

        <Link to="/admin/orders" className="admin-card">
          <ShoppingBag size={30} />
          <h3>Orders</h3>
          <p>View customer orders</p>
        </Link>

      </div>

      <div className="admin-actions">
        <h2>Product Management</h2>

        <Link to="/admin/add-product" className="admin-action-btn">
          <PlusCircle size={20} />
          Add New Product
        </Link>

        <Link to="/admin/products" className="admin-action-btn">
          <Package size={20} />
          Manage Products
        </Link>

        <h2>Order Management</h2>

        <Link to="/admin/orders" className="admin-action-btn">
          <ShoppingBag size={20} />
          Manage Orders
        </Link>

      </div>
    </div>
  );
}

export default AdminDashboard;
