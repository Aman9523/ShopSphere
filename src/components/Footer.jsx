
import React from "react";
import { NavLink } from "react-router-dom";
import "./Footer.css";

function Footer() {
    return (
        <footer className="footer">
            <nav className="footer-navigation" aria-label="Footer navigation">
                <NavLink to="/" end>
                    Home
                </NavLink>

                <NavLink to="/products">
                    Products
                </NavLink>

                <NavLink to="/cart">
                    Cart
                </NavLink>

                <NavLink to="/account">
                    Account
                </NavLink>
            </nav>

            <div className="footer-bottom">
                <p>
                    © {new Date().getFullYear()} ShopSphere.
                    All rights reserved.
                </p>
            </div>
        </footer>
    );
}

export default Footer;
