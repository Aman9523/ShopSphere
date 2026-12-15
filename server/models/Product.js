
import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [2, "Product name must contain at least 2 characters"],
      maxlength: [150, "Product name cannot exceed 150 characters"],
    },

    description: {
      type: String,
      required: [true, "Product description is required"],
      trim: true,
      minlength: [5, "Product description must contain at least 5 characters"],
      maxlength: [2000, "Product description cannot exceed 2000 characters"],
    },

    price: {
      type: Number,
      required: [true, "Product price is required"],
      min: 0,
      max: 10000000,
      validate: {
        validator: Number.isFinite,
        message: "Price must be a valid number",
      },
    },

    category: {
      type: String,
      required: [true, "Product category is required"],
      trim: true,
      minlength: [2, "Category must contain at least 2 characters"],
      maxlength: [100, "Category cannot exceed 100 characters"],
    },

    image: {
      type: String,
      required: [true, "Product image is required"],
      trim: true,
      maxlength: [2048, "Image URL is too long"],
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

    stock: {
      type: Number,
      default: 0,
      min: 0,
      max: 1000000,
      validate: {
        validator: (value) =>
          Number.isFinite(value) && Number.isSafeInteger(value),
        message: "Stock must be a safe whole number",
      },
    },

    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      validate: {
        validator: Number.isFinite,
        message: "Rating must be a valid number",
      },
    },
  },
  { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);

export default Product;
