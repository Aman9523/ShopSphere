import mongoose from "mongoose";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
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

        if (
            (keyword !== undefined && typeof keyword !== "string") ||
            (category !== undefined && typeof category !== "string")
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid search parameters.",
            });
        }
        if (
            (keyword !== undefined && keyword.length > 100) ||
            (category !== undefined && category.length > 100)
        ) {
            return res.status(400).json({
                success: false,
                message: "Search parameters cannot exceed 100 characters.",
            });
        }
        const searchKeyword =
            typeof keyword === "string" ? keyword.trim() : "";

        const searchCategory =
            typeof category === "string" ? category.trim() : "";

        // ADD THE NEW VALIDATION HERE
        if (
            (req.query.page !== undefined && typeof req.query.page !== "string") ||
            (req.query.limit !== undefined && typeof req.query.limit !== "string") ||
            (minPrice !== undefined && typeof minPrice !== "string") ||
            (maxPrice !== undefined && typeof maxPrice !== "string")
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination or price parameters.",
            });
        }

        // Pagination settings
        const page = req.query.page === undefined
            ? 1
            : Number(req.query.page);

        const limit = req.query.limit === undefined
            ? 8
            : Number(req.query.limit);

        // Validate pagination
        if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            page > 100000 ||
            !Number.isSafeInteger(limit) ||
            limit < 1 ||
            limit > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination. Page must be between 1 and 100000 and limit must be between 1 and 50.",
            });
        }

        const skip = (page - 1) * limit;

        // Build filter
        const filter = {};

        if (searchKeyword) {
            const escapedKeyword = searchKeyword.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.name = {
                $regex: escapedKeyword,
                $options: "i",
            };
        }

        if (searchCategory) {
            const escapedCategory = searchCategory.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.category = {
                $regex: `^${escapedCategory}$`,
                $options: "i",
            };
        }

        if (
            typeof sort !== "string" ||
            !["newest", "priceLow", "priceHigh", "name"].includes(sort)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid sorting option.",
            });
        }
        // Validate price filters
        if (
            (minPrice !== undefined && minPrice.trim() === "") ||
            (maxPrice !== undefined && maxPrice.trim() === "")
        ) {
            return res.status(400).json({
                success: false,
                message: "Price filters cannot be empty.",
            });
        }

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
                success: false,
                message: "Invalid price range.",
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
        const totalProducts = await Product.countDocuments(filter).maxTimeMS(10000);

        const products = await Product.find(filter)
            .sort(sortOption)
            .skip(skip)
            .limit(limit)
            .maxTimeMS(10000)
            .lean();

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
        console.error("Get products error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch products.",
        });
    }
};

// @desc Get single product
// @route GET /api/products/:id
// @access Public
export const getProductById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }
        const product = await Product.findById(req.params.id)
            .maxTimeMS(10000)
            .lean();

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
        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body.",
            });
        }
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
        if (
            (typeof price !== "number" &&
                (typeof price !== "string" || price.trim() === "")) ||
            (stock !== undefined &&
                typeof stock !== "number" &&
                (typeof stock !== "string" || stock.trim() === ""))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid price or stock value.",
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

        if (
            !Number.isSafeInteger(parsedStock) ||
            parsedStock < 0 ||
            parsedStock > 1000000
        ) {
            return res.status(400).json({
                success: false,
                message: "Stock must be a whole number between 0 and 1000000",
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
        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body.",
            });
        }
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }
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
        const stringFields = [
            "name",
            "description",
            "category",
            "image",
        ];

        for (const field of stringFields) {
            if (
                updates[field] !== undefined &&
                (typeof updates[field] !== "string" ||
                    !updates[field].trim())
            ) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid ${field} value.`,
                });
            }

            if (updates[field] !== undefined) {
                updates[field] = updates[field].trim();
            }
        }
        if (updates.rating !== undefined) {
            if (
                typeof updates.rating !== "number" &&
                (typeof updates.rating !== "string" ||
                    updates.rating.trim() === "")
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid rating value.",
                });
            }

            const parsedRating = Number(updates.rating);

            if (
                !Number.isFinite(parsedRating) ||
                parsedRating < 0 ||
                parsedRating > 5
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Rating must be between 0 and 5.",
                });
            }

            updates.rating = parsedRating;
        }
        if (updates.price !== undefined) {
            if (
                typeof updates.price !== "number" &&
                (typeof updates.price !== "string" ||
                    updates.price.trim() === "")
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid price value.",
                });
            }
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

            // Validate stock data type BEFORE converting to number
            if (
                typeof updates.stock !== "number" &&
                (typeof updates.stock !== "string" ||
                    updates.stock.trim() === "")
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid stock value.",
                });
            }

            const parsedStock = Number(updates.stock);

            if (
                !Number.isSafeInteger(parsedStock) ||
                parsedStock < 0 ||
                parsedStock > 1000000
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Stock must be a whole number between 0 and 1000000",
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
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }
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


// @desc Get low-stock products
// @route GET /api/products/admin/low-stock
// @access Admin
export const getLowStockProducts = async (req, res) => {
    try {
        const products = await Product.find({
            stock: { $lte: 5 },
        })
            .select("name image stock category")
            .sort({ stock: 1, name: 1 })
            .limit(100);

        return res.status(200).json({
            success: true,
            count: products.length,
            products,
        });
    } catch (error) {
        console.error("Get low-stock products error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch low-stock products.",
        });
    }
};


// @desc Get product performance analytics
// @route GET /api/products/admin/performance
// @access Admin

export const getProductPerformance = async (req, res) => {
    try {
        // Only include paid, non-cancelled orders
        const productPerformance = await Order.aggregate([
            {
                $match: {
                    paymentStatus: "Paid",
                    orderStatus: { $ne: "Cancelled" },
                },
            },
            {
                $unwind: "$orderItems",
            },
            {
                $group: {
                    _id: "$orderItems.product",
                    productName: {
                        $first: "$orderItems.name",
                    },
                    totalUnitsSold: {
                        $sum: "$orderItems.quantity",
                    },
                    totalRevenue: {
                        $sum: {
                            $multiply: [
                                "$orderItems.price",
                                "$orderItems.quantity",
                            ],
                        },
                    },
                    totalOrders: {
                        $sum: 1,
                    },
                },
            },
            {
                $sort: {
                    totalRevenue: -1,
                },
            },
        ]).option({ maxTimeMS: 10000 });

        // Best-performing products by revenue
        const bestPerformingProducts = productPerformance.slice(0, 5);

        // Least-performing products among products with sales
        const leastPerformingProducts = [...productPerformance]
            .sort((a, b) => a.totalRevenue - b.totalRevenue)
            .slice(0, 5);

        // Total revenue from all product sales
        const totalProductRevenue = productPerformance.reduce(
            (total, product) => total + product.totalRevenue,
            0
        );

        // Total units sold
        const totalUnitsSold = productPerformance.reduce(
            (total, product) => total + product.totalUnitsSold,
            0
        );

        // Category revenue comparison
        const categoryPerformance = await Order.aggregate([
            {
                $match: {
                    paymentStatus: "Paid",
                    orderStatus: { $ne: "Cancelled" },
                },
            },
            {
                $unwind: "$orderItems",
            },
            {
                $lookup: {
                    from: "products",
                    localField: "orderItems.product",
                    foreignField: "_id",
                    as: "productDetails",
                },
            },
            {
                $unwind: {
                    path: "$productDetails",
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $group: {
                    _id: {
                        $ifNull: [
                            "$productDetails.category",
                            "Deleted / Unknown Category",
                        ],
                    },
                    totalRevenue: {
                        $sum: {
                            $multiply: [
                                "$orderItems.price",
                                "$orderItems.quantity",
                            ],
                        },
                    },
                    totalUnitsSold: {
                        $sum: "$orderItems.quantity",
                    },
                },
            },
            {
                $sort: {
                    totalRevenue: -1,
                },
            },
        ]).option({ maxTimeMS: 10000 });

        // Monthly product sales trends for the last 12 months
        const now = new Date();

        const startDate = new Date(
            now.getFullYear(),
            now.getMonth() - 11,
            1
        );

        const monthlySalesResults = await Order.aggregate([
            {
                $match: {
                    paymentStatus: "Paid",
                    orderStatus: { $ne: "Cancelled" },
                    createdAt: { $gte: startDate },
                },
            },
            {
                $unwind: "$orderItems",
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" },
                    },
                    revenue: {
                        $sum: {
                            $multiply: [
                                "$orderItems.price",
                                "$orderItems.quantity",
                            ],
                        },
                    },
                    unitsSold: {
                        $sum: "$orderItems.quantity",
                    },
                },
            },
            {
                $sort: {
                    "_id.year": 1,
                    "_id.month": 1,
                },
            },
        ]).option({ maxTimeMS: 10000 });

        const monthlySalesTrends = [];

        for (let i = 0; i < 12; i++) {
            const date = new Date(
                startDate.getFullYear(),
                startDate.getMonth() + i,
                1
            );

            const year = date.getFullYear();
            const month = date.getMonth() + 1;

            const result = monthlySalesResults.find(
                (item) =>
                    item._id.year === year &&
                    item._id.month === month
            );

            monthlySalesTrends.push({
                year,
                month: date.toLocaleString("en-IN", {
                    month: "short",
                }),
                revenue: Number((result?.revenue || 0).toFixed(2)),
                unitsSold: result?.unitsSold || 0,
            });
        }

        return res.status(200).json({
            success: true,
            totalProductRevenue: Number(
                totalProductRevenue.toFixed(2)
            ),
            totalUnitsSold,
            totalProductsSold: productPerformance.length,
            bestPerformingProducts,
            leastPerformingProducts,
            categoryPerformance,
            monthlySalesTrends,
        });
    } catch (error) {
        console.error("Product performance analytics error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch product performance analytics.",
        });
    }
};


// @desc Get inventory analytics
// @route GET /api/products/admin/inventory-analytics
// @access Admin

export const getInventoryAnalytics = async (req, res) => {
    try {
        // Get inventory summary
        const inventorySummary = await Product.aggregate([
            {
                $group: {
                    _id: null,
                    totalProducts: { $sum: 1 },
                    totalStockUnits: { $sum: "$stock" },
                    totalInventoryValue: {
                        $sum: {
                            $multiply: ["$price", "$stock"],
                        },
                    },
                    outOfStockProducts: {
                        $sum: {
                            $cond: [
                                { $lte: ["$stock", 0] },
                                1,
                                0,
                            ],
                        },
                    },
                    lowStockProducts: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $gt: ["$stock", 0] },
                                        { $lte: ["$stock", 5] },
                                    ],
                                },
                                1,
                                0,
                            ],
                        },
                    },
                },
            },
        ]).option({ maxTimeMS: 10000 });

        const summary = inventorySummary[0] || {
            totalProducts: 0,
            totalStockUnits: 0,
            totalInventoryValue: 0,
            outOfStockProducts: 0,
            lowStockProducts: 0,
        };

        // Inventory value grouped by category
        const categoryInventory = await Product.aggregate([
            {
                $group: {
                    _id: "$category",
                    totalProducts: { $sum: 1 },
                    totalStockUnits: { $sum: "$stock" },
                    inventoryValue: {
                        $sum: {
                            $multiply: ["$price", "$stock"],
                        },
                    },
                },
            },
            {
                $sort: {
                    inventoryValue: -1,
                },
            },
        ]).option({ maxTimeMS: 10000 });

        // Products that are out of stock
        const outOfStockProducts = await Product.find({
            stock: { $lte: 0 },
        })
            .select("name image price stock category")
            .sort({ name: 1 })
            .limit(100);

        // Products with low stock (1 to 5 units)
        const lowStockProductList = await Product.find({
            stock: { $gt: 0, $lte: 5 },
        })
            .select("name image price stock category")
            .sort({ stock: 1, name: 1 })
            .limit(100);

        return res.status(200).json({
            success: true,
            summary: {
                totalProducts: summary.totalProducts,
                totalStockUnits: summary.totalStockUnits,
                totalInventoryValue: Number(
                    summary.totalInventoryValue.toFixed(2)
                ),
                outOfStockProducts: summary.outOfStockProducts,
                lowStockProducts: summary.lowStockProducts,
            },
            categoryInventory,
            outOfStockProducts,
            lowStockProductList,
        });
    } catch (error) {
        console.error("Inventory analytics error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch inventory analytics.",
        });
    }
};
