
import Product from "../models/Product.js";

// @desc Get all products with search, filtering and sorting
// @route GET /api/products
// @access Public

export const getProducts = async (req, res) => {
  try {
    const {
      keyword,
      category,
      minPrice,
      maxPrice,
      sort = "newest",
    } = req.query;

    // Pagination settings
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 8)
    );

    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};

    if (keyword?.trim()) {
      const escapedKeyword = keyword.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.name = {
        $regex: escapedKeyword,
        $options: "i",
      };
    }

    if (category?.trim()) {
      const escapedCategory = category.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.category = {
        $regex: `^${escapedCategory}$`,
        $options: "i",
      };
    }

    // Validate price filters
    const minimum = minPrice === undefined ? undefined : Number(minPrice);
    const maximum = maxPrice === undefined ? undefined : Number(maxPrice);

    if (
      (minimum !== undefined &&
        (!Number.isFinite(minimum) || minimum < 0)) ||
      (maximum !== undefined &&
        (!Number.isFinite(maximum) || maximum < 0)) ||
      (minimum !== undefined &&
        maximum !== undefined &&
        minimum > maximum)
    ) {
      return res.status(400).json({
        message: "Invalid price range",
      });
    }

    if (minimum !== undefined || maximum !== undefined) {
      filter.price = {};

      if (minimum !== undefined) {
        filter.price.$gte = minimum;
      }

      if (maximum !== undefined) {
        filter.price.$lte = maximum;
      }
    }

    
// Sorting options
const sortOptions = {
  newest: { createdAt: -1, _id: -1 },
  priceLow: { price: 1, _id: 1 },
  priceHigh: { price: -1, _id: 1 },
  name: { name: 1, _id: 1 },
};

const sortOption = sortOptions[sort] || sortOptions.newest;

    // Get total matching products
    const totalProducts = await Product.countDocuments(filter);

    // Fetch only the products for the current page
    const products = await Product.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(totalProducts / limit);

    return res.status(200).json({
      success: true,
      count: products.length,
      totalProducts,
      currentPage: page,
      totalPages,
      products,
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to fetch products",
    });
  }
};

// @desc Get single product
// @route GET /api/products/:id
// @access Public
export const getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        return res.status(200).json({
            success: true,
            product,
        });
    } catch (error) {
        console.error("Get product error:", error);

        const status = error.name === "CastError" ? 400 : 500;

        return res.status(status).json({
            success: false,
            message: status === 400
                ? "Invalid product ID"
                : "Unable to fetch product. Please try again.",
        });
    }
};


// @desc Add new product
// @route POST /api/products
// @access Admin
export const createProduct = async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            category,
            image,
            stock,
        } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof description !== "string" ||
            !description.trim() ||
            price === undefined ||
            typeof category !== "string" ||
            !category.trim() ||
            typeof image !== "string" ||
            !image.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required product fields",
            });
        }

        const parsedPrice = Number(price);
        const parsedStock = stock === undefined ? 0 : Number(stock);

        if (
            !Number.isFinite(parsedPrice) ||
            parsedPrice < 0 ||
            parsedPrice > 10000000
        ) {
            return res.status(400).json({
                success: false,
                message: "Price must be between 0 and 10000000",
            });
        }

        if (!Number.isInteger(parsedStock) || parsedStock < 0) {
            return res.status(400).json({
                success: false,
                message: "Stock must be a non-negative whole number",
            });
        }

        const product = await Product.create({
            name: name.trim(),
            description: description.trim(),
            price: parsedPrice,
            category: category.trim(),
            image: image.trim(),
            stock: parsedStock,
        });

        return res.status(201).json({
            success: true,
            message: "Product added successfully",
            product,
        });
    } catch (error) {
        console.error("Create product error:", error);

        const isValidationError = error.name === "ValidationError";
        const isDuplicateError = error.code === 11000;

        const status = isDuplicateError
            ? 409
            : isValidationError
                ? 400
                : 500;

        return res.status(status).json({
            success: false,
            message: isDuplicateError
                ? "A product with this information already exists."
                : isValidationError
                    ? "Invalid product data"
                    : "Unable to create product. Please try again.",
        });
    }
};


// @desc Update product
// @route PUT /api/products/:id
// @access Admin
export const updateProduct = async (req, res) => {
    try {
        const allowedFields = [
            "name",
            "description",
            "price",
            "category",
            "image",
            "stock",
            "rating",
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update",
            });
        }

        if (updates.price !== undefined) {
            const parsedPrice = Number(updates.price);

            if (
                !Number.isFinite(parsedPrice) ||
                parsedPrice < 0 ||
                parsedPrice > 10000000
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Price must be between 0 and 10000000",
                });
            }

            updates.price = parsedPrice;
        }

        if (updates.stock !== undefined) {
            const parsedStock = Number(updates.stock);

            if (!Number.isInteger(parsedStock) || parsedStock < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Stock must be a non-negative whole number",
                });
            }

            updates.stock = parsedStock;
        }

        const product = await Product.findByIdAndUpdate(
            req.params.id,
            updates,
            {
                returnDocument: "after",
                runValidators: true,
            }
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product updated successfully",
            product,
        });
    } catch (error) {
        console.error("Update product error:", error);

        const status =
            error.name === "CastError" ||
            error.name === "ValidationError"
                ? 400
                : 500;

        return res.status(status).json({
            success: false,
            message: status === 400
                ? "Invalid product data or product ID"
                : "Unable to update product. Please try again.",
        });
    }
};


// @desc Delete product
// @route DELETE /api/products/:id
// @access Admin
export const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        await product.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully",
        });
    } catch (error) {
        console.error("Delete product error:", error);

        const status = error.name === "CastError" ? 400 : 500;

        return res.status(status).json({
            success: false,
            message: status === 400
                ? "Invalid product ID"
                : "Unable to delete product. Please try again.",
        });
    }
};
