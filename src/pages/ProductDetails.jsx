
import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ShoppingCart, Star } from "lucide-react";

import API from "../services/api";
import { useCart } from "../context/CartContext";

import "./ProductDetails.css";

function ProductDetails() {
  const { id } = useParams();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch single product from MongoDB
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await API.get(`/products/${id}`);

        setProduct({
          ...response.data.product,
          id: response.data.product._id,
        });

      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to fetch product."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  // Loading state
  if (loading) {
    return (
      <div className="not-found">
        <h2>Loading product...</h2>
      </div>
    );
  }

  // Error or product not found
  if (error || !product) {
    return (
      <div className="not-found">
        <h2>{error || "Product not found!"}</h2>
        <Link to="/">Go Home</Link>
      </div>
    );
  }

  return (
    <div className="product-details">

      <div className="details-image">
        <img
          src={product.image}
          alt={product.name}
        />
      </div>

      <div className="details-content">

        <span className="details-category">
          {product.category}
        </span>

        <h1>{product.name}</h1>

        <div className="details-rating">
          <Star
            size={19}
            fill="#f59e0b"
            color="#f59e0b"
          />
          <span>{product.rating || 0} / 5</span>
        </div>

        <h2>
          ₹{product.price.toLocaleString("en-IN")}
        </h2>

        <p>{product.description}</p>

        <p>
          Stock available: {product.stock}
        </p>

        <button
          className="details-cart-btn"
          onClick={() => addToCart(product)}
          disabled={product.stock <= 0}
        >
          <ShoppingCart size={19} />
          {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
        </button>

        <Link to="/cart" className="go-cart">
          View Shopping Cart
        </Link>

      </div>

    </div>
  );
}

export default ProductDetails;
