
import React, { useEffect, useState } from "react";
import API from "../services/api";
import "./ManageProducts.css";

function ManageProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    image: "",
    stock: "",
    rating: "",
  });

  // Fetch all products
  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/products");
      setProducts(response.data.products);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to fetch products."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Start editing a product
  const handleEdit = (product) => {
    setEditingId(product._id);

    setFormData({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      image: product.image || "",
      stock: product.stock,
      rating: product.rating || 0,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handle form changes
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Update product
  const handleUpdate = async (e) => {
    e.preventDefault();

    try {
      setError("");

      const updatedProduct = {
        ...formData,
        price: Number(formData.price),
        stock: Number(formData.stock),
        rating: Number(formData.rating),
      };

      await API.put(
        `/products/${editingId}`,
        updatedProduct
      );

      alert("Product updated successfully!");

      setEditingId(null);

      setFormData({
        name: "",
        description: "",
        price: "",
        category: "",
        image: "",
        stock: "",
        rating: "",
      });

      fetchProducts();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to update product."
      );
    }
  };

  // Cancel editing
  const handleCancel = () => {
    setEditingId(null);

    setFormData({
      name: "",
      description: "",
      price: "",
      category: "",
      image: "",
      stock: "",
      rating: "",
    });
  };

  // Delete product
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/products/${id}`);

      alert("Product deleted successfully!");

      fetchProducts();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to delete product."
      );
    }
  };

  if (loading) {
    return <h2 className="manage-loading">Loading products...</h2>;
  }

  return (
    <div className="manage-products">
      <h1>Manage Products</h1>
      <p>View, edit and delete your store products.</p>

      {error && <p className="manage-error">{error}</p>}

      {/* Edit Product Form */}
      {editingId && (
        <form
          className="edit-product-form"
          onSubmit={handleUpdate}
        >
          <h2>Edit Product</h2>

          <label>Product Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />

          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
          />

          <label>Price</label>
          <input
            type="number"
            name="price"
            value={formData.price}
            onChange={handleChange}
            min="0.01"
            step="0.01"
            required
          />

          <label>Category</label>
          <input
            type="text"
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
          />

          <label>Image URL</label>
          <input
            type="url"
            name="image"
            value={formData.image}
            onChange={handleChange}
          />

          <label>Stock</label>
          <input
            type="number"
            name="stock"
            value={formData.stock}
            onChange={handleChange}
            min="0"
            required
          />

          <label>Rating</label>
          <input
            type="number"
            name="rating"
            value={formData.rating}
            onChange={handleChange}
            min="0"
            max="5"
            step="0.1"
          />

          <div className="edit-buttons">
            <button type="submit">
              Save Changes
            </button>

            <button
              type="button"
              onClick={handleCancel}
              className="cancel-btn"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Product List */}
      <div className="manage-products-grid">
        {products.length > 0 ? (
          products.map((product) => (
            <div className="manage-product-card" key={product._id}>
              <img
                src={product.image}
                alt={product.name}
              />

              <div className="manage-product-info">
                <h3>{product.name}</h3>

                <p>Category: {product.category}</p>

                <h4>
                  ₹{product.price.toLocaleString("en-IN")}
                </h4>

                <p>Stock: {product.stock}</p>

                <div className="manage-product-buttons">
                  <button
                    onClick={() => handleEdit(product)}
                    className="edit-btn"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(product._id)}
                    className="delete-btn"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <h2>No products available.</h2>
        )}
      </div>
    </div>
  );
}

export default ManageProducts;
