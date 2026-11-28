
import React from "react";
import { Link } from "react-router-dom";
import { Search, ShoppingCart, User } from "lucide-react";
import "./Navbar.css";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

function Navbar() {
  const {cartCount}=useCart();
  const {user,logout}=useAuth();
  const navigate=useNavigate();

  const handleLogout=()=>{
    logout();
    navigate("/login");
  }
  return (
    <header className="navbar">
      <div className="nav-container">

        {/* Logo */}
        <Link to="/" className="logo">
          Shop<span>Sphere</span>
        </Link>

        {/* Search Bar */}
        <div className="search-box">
          <input
            type="text"
            placeholder="Search products..."
          />
          <button>
            <Search size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/products">Products</Link>
          {user ?(
            <>
              <Link to="/account">
                <User size={18}/>
                Account 
              </Link>

              <button onClick={handleLogout}>
                Logout 
              </button>
            </>
          ):(
            <Link to="/login">
              <User size={18}/>
              Login 
            </Link>
          )}

          <Link to="/cart" className="cart-link">
            <ShoppingCart size={20} />
            Cart ({cartCount})
          </Link>
        </nav>

      </div>
    </header>
  );
}

export default Navbar;
