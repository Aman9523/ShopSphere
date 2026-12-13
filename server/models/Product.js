
import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: 2,
      maxlength: 150,
    },

    description: {
      type: String,
      required: [true, "Product description is required"],
      trim: true,
      minlength: 5,
      maxlength: 2000,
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
      minlength: 2,
      maxlength: 100,
    },

    image: {
      type: String,
      required: [true, "Product image is required"],
      trim: true,
      maxlength: 2048,
    },

    stock: {
      type: Number,
      default: 0,
      min: 0,
      max: 1000000,
      validate: {
        validator: Number.isSafeInteger,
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
