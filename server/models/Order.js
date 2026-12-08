
import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "User is required"],
        },

        orderItems: [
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
                    maxlength: 150,
                },

                image: {
                    type: String,
                    required: [true, "Product image is required"],
                    trim: true,
                },

                price: {
                    type: Number,
                    required: [true, "Product price is required"],
                    min: [0, "Price cannot be negative"],
                    max: [10000000, "Price is too high"],
                },

                quantity: {
                    type: Number,
                    required: [true, "Quantity is required"],
                    min: [1, "Quantity must be at least 1"],
                    validate: {
                        validator: Number.isInteger,
                        message: "Quantity must be a whole number",
                    },
                },
            },
        ],

        shippingAddress: {
            fullName: {
                type: String,
                required: [true, "Full name is required"],
                trim: true,
                minlength: 2,
                maxlength: 100,
            },

            email: {
                type: String,
                required: [true, "Email is required"],
                trim: true,
                lowercase: true,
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
            enum: ["Pending", "Paid", "Failed"],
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
                min: 0,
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
        },
    },
    {
        timestamps: true,
    }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
