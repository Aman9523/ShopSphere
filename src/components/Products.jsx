
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingCart, Star } from "lucide-react";
import { useCart } from "../context/CartContext";
import API from "../services/api";
import "./Products.css";

function Products() {
  const { addToCart } = useCart();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchFeaturedProducts = async () => {
      try {
        const response = await API.get("/products?limit=6&sort=newest");

        const fetchedProducts = response.data.products || [];

        setProducts(
          fetchedProducts.map((product) => ({
            ...product,
            id: product._id,
          }))
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load featured products."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchFeaturedProducts();
  }, []);

  if (loading) {
    return (
      <section className="products">
        <h2>Loading featured products...</h2>
      </section>
    );
  }

  if (error) {
    return (
      <section className="products">
        <p>{error}</p>
      </section>
    );
  }

  return (
    <section className="products">
      <div className="section-heading">
        <h2>Featured Products</h2>
        <p>Discover our popular collections</p>
      </div>

      {products.length === 0 ? (
        <p>No featured products available.</p>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <div className="product-card" key={product.id}>
              <Link to={`/product/${product.id}`}>
                <img src={product.image} alt={product.name} />
              </Link>

              <div className="product-info">
                <h3>{product.name}</h3>

                <div className="rating">
                  <Star
                    size={16}
                    fill="#f59e0b"
                    color="#f59e0b"
                  />
                  <span>{product.rating || 0}</span>
                </div>

                <h4>
                  ₹{product.price.toLocaleString("en-IN")}
                </h4>

                <button
                  className="add-cart-btn"
                  onClick={() => addToCart(product)}
                  disabled={product.stock <= 0}
                >
                  <ShoppingCart size={17} />
                  {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
                </button>

                <Link
                  to={`/product/${product.id}`}
                  className="details-link"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default Products;
