
import React from "react";
import { Routes, Route } from "react-router-dom";

// Components
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import Categories from "./components/Categories";
import Products from "./components/Products";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";

// Pages
import Cart from "./pages/Cart";
import ProductDetails from "./pages/ProductDetails";
import AllProducts from "./pages/AllProducts";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Account from "./pages/Account";
import Checkout from "./pages/Checkout";
import MyOrders from "./pages/MyOrders";
import AdminReturns from "./pages/AdminReturns";
import CustomerNotifications from "./pages/CustomerNotifications";

// Admin Pages
import AdminDashboard from "./pages/AdminDashboard";
import AddProduct from "./pages/AddProduct";
import ManageProducts from "./pages/ManageProducts";
import AdminOrders from "./pages/AdminOrders";
import DemoPayment from "./pages/DemoPayment";
import AdminNotifications from "./pages/AdminNotifications";
import AdminCustomers from "./pages/AdminCustomers";
import AdminCustomerDetails from "./pages/AdminCustomerDetails";

// Home Page
function Home() {
  return (
    <>
      <Hero />
      <Categories />
      <Products />
    </>
  );
}


function App() {
  return (
    <>
      <Navbar />

      <main className="app-main">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<AllProducts />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected User Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/account" element={<Account />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/my-orders" element={<MyOrders />} />
            <Route path="/demo-payment/:orderId" element={<DemoPayment />} />
            <Route path="/notifications" element={<CustomerNotifications />} />
          </Route>

          {/* Protected Admin Routes */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/products/add" element={<AddProduct />} />
            <Route path="/admin/products" element={<ManageProducts />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/admin/customers" element={<AdminCustomers />} />
            <Route path="/admin/returns" element={<AdminReturns />} />
            <Route path="/admin/notifications" element={<AdminNotifications />} />
            <Route path="/admin/customers/:id" element={<AdminCustomerDetails />} />
          </Route>
        </Routes>
      </main>

      <Footer />
    </>
  );
}


export default App;
