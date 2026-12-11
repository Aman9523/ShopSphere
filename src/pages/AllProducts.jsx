
import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import API from "../services/api";
import { useCart } from "../context/CartContext";
import "./AllProducts.css";

function AllProducts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(["All"]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState(
    searchParams.get("search") || ""
  );
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") || "All"
  );
  const [sort, setSort] = useState("default");

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);


  const limit = 8;

  const { addToCart } = useCart();

  // Sync search input with URL query parameters
  useEffect(() => {
    setSearch(searchParams.get("search") || "");
    setSelectedCategory(searchParams.get("category") || "All");
  }, [searchParams]);

  // Fetch available categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await API.get("/products");

        const fetchedProducts = response.data.products || [];

        const uniqueCategories = [
          ...new Set(
            fetchedProducts
              .map((product) => product.category)
              .filter(Boolean)
          ),
        ];

        setCategories(["All", ...uniqueCategories]);
      } catch (err) {
        console.error("Category loading error:", err);
      }
    };

    fetchCategories();
  }, []);

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCategory, sort, minPrice, maxPrice]);

  // Fetch products with filters and pagination
  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const params = {
          page: currentPage,
          limit,
        };

        if (search.trim()) {
          params.keyword = search.trim();
        }

        if (selectedCategory !== "All") {
          params.category = selectedCategory;
        }

        if (minPrice !== "") {
          params.minPrice = minPrice;
        }

        if (maxPrice !== "") {
          params.maxPrice = maxPrice;
        }

        if (sort === "low-high") {
          params.sort = "priceLow";
        } else if (sort === "high-low") {
          params.sort = "priceHigh";
        } else if (sort === "name") {
          params.sort = "name";
        } else {
          params.sort = "newest";
        }
        const response = await API.get("/products", { params });

        if (cancelled) return;

        const fetchedProducts = (
          response.data.products || []
        ).map((product) => ({
          ...product,
          id: product._id,
        }));

        // if (sort === "name") {
        //   fetchedProducts.sort((a, b) =>
        //     a.name.localeCompare(b.name)
        //   );
        // }

        setProducts(fetchedProducts);
        setTotalProducts(response.data.totalProducts || 0);
        setTotalPages(response.data.totalPages || 1);
      } catch (err) {
        if (cancelled) return;

        setError(
          err.response?.data?.message ||
          "Failed to load products."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(fetchProducts, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    search,
    selectedCategory,
    sort,
    minPrice,
    maxPrice,
    currentPage,
  ]);

  // Change page
  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="all-products">
      <h1>All Products</h1>
      <p>Explore our collection of products.</p>

      {/* Mobile Filter Toggle */}
      <button
        type="button"
        className="mobile-filter-toggle"
        onClick={() => setFiltersOpen((prev) => !prev)}
        aria-expanded={filtersOpen}
      >
        {filtersOpen ? "Hide Filters −" : "Show Filters +"}
      </button>

      {/* Search and filters */}
      <div
        className={`product-filters ${filtersOpen ? "filters-open" : ""}`}
      >
        <div className="filter-search">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="default">Newest First</option>
          <option value="low-high">Price: Low to High</option>
          <option value="high-low">Price: High to Low</option>
          <option value="name">Name: A to Z</option>
        </select>

        <div className="price-filter">
          <label>Minimum Price (₹)</label>
          <input
            type="number"
            min="0"
            placeholder="Min price"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
          />
        </div>

        <div className="price-filter">
          <label>Maximum Price (₹)</label>
          <input
            type="number"
            min="0"
            placeholder="Max price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="clear-filters"
          onClick={() => {
            setSearch("");
            setSearchParams({});
            setSelectedCategory("All");
            setSort("default");
            setMinPrice("");
            setMaxPrice("");
            setCurrentPage(1);
          }}
        >
          Clear Filters
        </button>
      </div>

      <p className="results-count">
        {loading
          ? "Loading products..."
          : `${totalProducts} products found`}
      </p>

      {error && <p className="products-error">{error}</p>}

      {!error && !loading && (
        <>
          <div className="products-grid">
            {products.length > 0 ? (
              products.map((product) => (
                <div className="product-card" key={product.id}>
                  <Link to={`/product/${product.id}`}>
                    <img
                      src={product.image}
                      alt={product.name}
                    />
                    <h3>{product.name}</h3>
                  </Link>

                  <p>
                    ₹{product.price.toLocaleString("en-IN")}
                  </p>

                  <button
                    onClick={() => addToCart(product)}
                    disabled={product.stock <= 0}
                  >
                    <ShoppingCart size={18} />
                    {product.stock > 0
                      ? "Add to Cart"
                      : "Out of Stock"}
                  </button>
                </div>
              ))
            ) : (
              <div className="no-products">
                <h2>No products found!</h2>
                <p>Try changing your search or filters.</p>
              </div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </button>

              {Array.from(
                { length: totalPages },
                (_, index) => index + 1
              ).map((page) => (
                <button
                  key={page}
                  className={
                    currentPage === page ? "active-page" : ""
                  }
                  onClick={() => handlePageChange(page)}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          )}

          <p className="page-info">
            Page {currentPage} of {totalPages}
          </p>
        </>
      )}
    </div>
  );
}

export default AllProducts;
