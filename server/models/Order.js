
import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "User is required"],
        },

        orderItems: {
            type: [
                {
                    product: {
                        type: mongoose.Schema.Types.ObjectId,
                        ref: "Product",
                        required: [true, "Product is required"],
                    },

                    name: {
                        type: String,
                        required: [true, "Product name is required"],
                        trim: true,
                        minlength: [2, "Product name must contain at least 2 characters"],
                        maxlength: [150, "Product name cannot exceed 150 characters"],
                    },

                    image: {
                        type: String,
                        required: [true, "Product image is required"],
                        trim: true,
                        maxlength: [2048, "Product image URL is too long"],
                        validate: {
                            validator: function (value) {
                                try {
                                    const url = new URL(value);
                                    return (
                                        ["http:", "https:"].includes(url.protocol) &&
                                        Boolean(url.hostname)
                                    );
                                } catch {
                                    return false;
                                }
                            },
                            message: "Please provide a valid HTTP or HTTPS image URL",
                        },
                    },

                    price: {
                        type: Number,
                        required: [true, "Product price is required"],
                        min: [0, "Price cannot be negative"],
                        max: [10000000, "Price is too high"],
                        validate: {
                            validator: Number.isFinite,
                            message: "Price must be a valid number",
                        },
                    },

                    quantity: {
                        type: Number,
                        required: [true, "Quantity is required"],
                        min: [1, "Quantity must be at least 1"],
                        max: [100, "Quantity cannot exceed 100"],
                        validate: {
                            validator: Number.isInteger,
                            message: "Quantity must be a whole number",
                        },
                    },
                },
            ],
            validate: {
                validator: function (items) {
                    return (
                        Array.isArray(items) &&
                        items.length >= 1 &&
                        items.length <= 50
                    );
                },
                message: "An order must contain between 1 and 50 products",
            },
        },

        shippingAddress: {
            fullName: {
                type: String,
                required: [true, "Full name is required"],
                trim: true,
                minlength: [2, "Full name must contain at least 2 characters"],
                maxlength: [100, "Full name cannot exceed 100 characters"],
            },
            email: {
                type: String,
                required: [true, "Email is required"],
                trim: true,
                lowercase: true,
                minlength: [5, "Email is too short"],
                maxlength: [254, "Email is too long"],
                match: [
                    /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    "Please enter a valid email",
                ],
            },

            phone: {
                type: String,
                required: [true, "Phone number is required"],
                trim: true,
                match: [
                    /^\+?[0-9\s()-]{7,20}$/,
                    "Please enter a valid phone number",
                ],
            },

            address: {
                type: String,
                required: [true, "Address is required"],
                trim: true,
                minlength: 5,
                maxlength: 200,
            },

            city: {
                type: String,
                required: [true, "City is required"],
                trim: true,
                maxlength: 100,
            },

            state: {
                type: String,
                required: [true, "State is required"],
                trim: true,
                maxlength: 100,
            },

            postalCode: {
                type: String,
                required: [true, "Postal code is required"],
                trim: true,
                match: [
                    /^[a-zA-Z0-9\s-]{3,12}$/,
                    "Please enter a valid postal code",
                ],
            },
        },

        paymentMethod: {
            type: String,
            enum: ["Cash on Delivery", "Demo Online Payment"],
            default: "Cash on Delivery",
        },

        paymentStatus: {
            type: String,
            enum: ["Pending", "Paid", "Failed", "Refunded"],
            default: "Pending",
        },

        orderStatus: {
            type: String,
            enum: [
                "Pending",
                "Processing",
                "Shipped",
                "Delivered",
                "Cancelled",
            ],
            default: "Pending",
        },

        cancellationDetails: {
            cancelledBy: {
                type: String,
                enum: ["Customer", "Admin"],
                default: null,
            },

            reason: {
                type: String,
                trim: true,
                maxlength: 500,
                default: "",
            },

            cancelledAt: {
                type: Date,
                default: null,
            },
        },

        returnDetails: {
            status: {
                type: String,
                enum: [
                    "Not Requested",
                    "Requested",
                    "Approved",
                    "Rejected",
                    "Refunded",
                ],
                default: "Not Requested",
            },

            reason: {
                type: String,
                trim: true,
                maxlength: 500,
                default: "",
            },

            adminNote: {
                type: String,
                trim: true,
                maxlength: 500,
                default: "",
            },

            requestedAt: {
                type: Date,
                default: null,
            },

            processedAt: {
                type: Date,
                default: null,
            },

            refundedAt: {
                type: Date,
                default: null,
            },

            refundAmount: {
                type: Number,
                default: 0,
                min: [0, "Refund amount cannot be negative"],
                max: [100000000, "Refund amount is too high"],
                validate: {
                    validator: (value) =>
                        Number.isFinite(value) &&
                        Math.abs(value * 100 - Math.round(value * 100)) < 0.000001,
                    message: "Refund amount cannot have more than 2 decimal places",
                },
            },
        },

        processingAt: {
            type: Date,
            default: null,
        },

        shippedAt: {
            type: Date,
            default: null,
        },

        deliveredAt: {
            type: Date,
            default: null,
        },

        expectedDeliveryDate: {
            type: Date,
            default: null,
        },

        stockRestored: {
            type: Boolean,
            default: false,
        },

        totalPrice: {
            type: Number,
            required: [true, "Total price is required"],
            min: [0, "Total price cannot be negative"],
            max: [100000000, "Total price is too high"],
            validate: {
                validator: Number.isFinite,
                message: "Total price must be a valid number",
            },
        },
    },
    {
        timestamps: true,
    }
);

// Index for retrieving a customer's orders by creation date
orderSchema.index({ user: 1, createdAt: -1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
