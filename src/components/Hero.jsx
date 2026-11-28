
import React from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import "./Hero.css";

function Hero() {
  return (
    <section className="hero">
      <div className="hero-content">

        <span className="hero-tag">
          NEW COLLECTION 2026
        </span>

        <h1>
          Discover Your
          <span> Perfect Style</span>
        </h1>

        <p>
          Explore the latest trends, discover amazing
          products and enjoy shopping with ShopSphere.
        </p>

      <Link to="/products" className="shop-btn">
  Shop Now
  <ArrowRight size={18} />
</Link>

      </div>

      <div className="hero-image">
        <img
          src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1000"
          alt="Modern shopping store"
        />
      </div>
    </section>
  );
}

export default Hero;
