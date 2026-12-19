"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { toast } from "react-toastify";
import {
  Star,
  Share2,
  Truck,
  Shield,
  RotateCcw,
  ShoppingBag,
} from "lucide-react";
import VariantPicker from "./VariantPicker";
import type { VariantOption } from "@/lib/variantView";

type ProductDetailsProps = {
  product: {
    id: string;
    name: string;
    price?: string;
    originalPrice: string;
    rating: number;
    reviews: number;
    description: string;
    features: string[];
    inStock: boolean;
    category: string;
    images: string[];
    stock?: number;
    /** True when the Customer must choose a Variant before buying. */
    hasVariants?: boolean;
    /** "₵120.00 – ₵345.00" when the Variants cost different amounts. */
    priceRange?: string;
    /** The picker's heading. */
    variantLabel?: string;
    variants?: VariantOption[];
  };
};

export default function ProductDetails({ product }: ProductDetailsProps) {
  const [quantity, setQuantity] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  // The Variant the Customer has chosen; the only one is chosen for them.
  const options = product.variants ?? [];
  const needsChoice = Boolean(product.hasVariants);
  const variantLabel = product.variantLabel || "Size";
  const [selectedVariant, setSelectedVariant] = useState<VariantOption | null>(
    options.length === 1 && options[0].stock > 0 ? options[0] : null
  );
  const inStock = selectedVariant ? selectedVariant.stock > 0 : product.inStock;
  const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
  const maxQuantity = availableStock === undefined ? Infinity : Math.max(1, availableStock);

  const selectVariant = (option: VariantOption) => {
    setSelectedVariant(option);
    setQuantity((current) => Math.min(current, Math.max(1, option.stock)));
  };

  const handleQuantityChange = (newQuantity: number) => {
    if (newQuantity >= 1 && newQuantity <= maxQuantity) {
      setQuantity(newQuantity);
    }
  };

  /** Adds the chosen quantity (and Variant) to the cart; true when it was added. */
  const addToCart = async (): Promise<boolean> => {
    if (!inStock) return false;
    if (needsChoice && !selectedVariant) {
      toast.error(`Please choose a ${variantLabel.toLowerCase()}`);
      return false;
    }

    setIsAddingToCart(true);
    try {
      // Check if user is authenticated
      const authResponse = await axios.get("/api/auth/me");
      if (!authResponse.data.user) {
        toast.error("Please log in to add items to your cart");
        return false;
      }

      // Add to cart; the server checks the Variant and sets the price
      const response = await axios.post("/api/cart", {
        productId: product.id,
        quantity,
        variantId: selectedVariant?.id,
      });

      if (response.data.cart) {
        const what = selectedVariant ? `${product.name} (${selectedVariant.name})` : product.name;
        toast.success(`${quantity} ${what} added to cart!`);
        return true;
      }
      return false;
    } catch (error: unknown) {
      const response = axios.isAxiosError(error) ? error.response : undefined;
      const status = response?.status;
      const reason = response?.data?.error;
      if (status === 401) {
        toast.error("Please log in to add items to your cart");
      } else if ((status === 400 || status === 409) && typeof reason === "string") {
        toast.error(reason);
      } else {
        toast.error("Failed to add item to cart. Please try again.");
      }
      console.error("Error adding to cart:", error);
      return false;
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleAddToCart = async () => {
    await addToCart();
  };

  const handleBuyNow = async () => {
    if (await addToCart()) {
      // Set flag to open cart modal for checkout
      localStorage.setItem("buyNow", "true");

      // Trigger cart modal open by dispatching a custom event
      window.dispatchEvent(new CustomEvent("openCartModal"));
    }
  };

  // The price shown: the chosen Variant's, else the range, else the Product's.
  const salePrice = selectedVariant ? selectedVariant.price : product.priceRange ? undefined : product.price;
  const fullPrice = selectedVariant
    ? selectedVariant.originalPrice
    : product.priceRange ?? product.originalPrice;

  const handleShare = async () => {
    const shareData = {
      title: `${product.name} - ${product.description}`,
      text: "",
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        // Try to share with image if available
        if (product.images && product.images.length > 0) {
          const imageUrl = product.images[0];
          const response = await fetch(imageUrl);
          const blob = await response.blob();
          const file = new File([blob], `${product.name}-thumbnail.jpg`, {
            type: blob.type,
          });
          await navigator.share({
            ...shareData,
            files: [file],
          });
        } else {
          await navigator.share(shareData);
        }
      } catch (error) {
        // Fallback: copy URL to clipboard
        navigator.clipboard.writeText(window.location.href);
      }
    } else {
      // Fallback: copy URL to clipboard
      navigator.clipboard.writeText(window.location.href);
    }
  };

  return (
    <div className="space-y-8">
      {/* Product Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-2 font-poppins">
          <span className="uppercase tracking-wider">{product.category}</span>
        </div>

        <h1 className="text-2xl md:text-3xl lg:text-4xl font-playfair text-gray-900 mb-4">
          {product.name}
        </h1>

        {/* Rating */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex items-center">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-4 h-4 ${
                  i < Math.floor(product.rating)
                    ? "text-yellow-400 fill-current"
                    : "text-gray-300"
                }`}
              />
            ))}
          </div>
          <span className="text-sm text-gray-600 font-poppins">
            {product.rating} ({product.reviews} reviews)
          </span>
        </div>

        {/* Price */}
        <div className="flex items-baseline gap-3 mb-6">
          {salePrice ? (
            <>
              <span className="text-2xl md:text-3xl font-playfair text-gray-900">
                {salePrice}
              </span>
              <span className="text-lg text-gray-500 line-through font-poppins">
                {fullPrice}
              </span>
            </>
          ) : (
            <span className="text-2xl md:text-3xl font-playfair text-gray-900">
              {fullPrice}
            </span>
          )}
        </div>

        {/* Stock Status */}
        <div className="mb-8">
          {inStock ? (
            <span className="text-green-600 font-medium font-poppins">
              In Stock
            </span>
          ) : (
            <span className="text-red-600 font-medium font-poppins">
              Out of Stock
            </span>
          )}
        </div>
      </motion.div>

      {/* Add to Cart Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="space-y-6"
      >
        {needsChoice && (
          <VariantPicker
            label={variantLabel}
            options={options}
            selectedId={selectedVariant?.id ?? null}
            onSelect={selectVariant}
          />
        )}

        {/* Quantity Selector */}
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-gray-700 font-poppins">
            Quantity:
          </span>
          <div className="flex items-center border border-gray-200 rounded-lg">
            <button
              onClick={() => handleQuantityChange(quantity - 1)}
              className="w-10 h-10 flex items-center justify-center text-gray-600 hover:text-gray-900 transition-colors duration-200"
              disabled={quantity <= 1}
            >
              −
            </button>
            <span className="w-12 text-center font-poppins">{quantity}</span>
            <button
              onClick={() => handleQuantityChange(quantity + 1)}
              className="w-10 h-10 flex items-center justify-center text-gray-600 hover:text-gray-900 transition-colors duration-200"
              disabled={quantity >= maxQuantity}
            >
              +
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <motion.button
            onClick={handleAddToCart}
            disabled={!inStock || isAddingToCart}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex-1 bg-gray-900 text-white py-4 px-6 rounded-lg font-medium transition-all duration-200 hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed font-poppins"
          >
            {isAddingToCart
              ? "Adding..."
              : inStock
              ? "Add to Cart"
              : "Out of Stock"}
          </motion.button>

          <div className="flex gap-2">
            <motion.button
              onClick={handleBuyNow}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-4 py-2 rounded-lg border-2 border-gray-200 text-gray-600 hover:border-gray-400 flex items-center gap-2 transition-all duration-200 font-poppins text-sm"
            >
              <ShoppingBag className="w-4 h-4" />
              Buy Now
            </motion.button>

            <motion.button
              onClick={handleShare}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-12 h-12 rounded-lg border-2 border-gray-200 text-gray-600 hover:border-gray-400 flex items-center justify-center transition-all duration-200"
            >
              <Share2 className="w-5 h-5" />
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Product Features */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="space-y-4"
      >
        <h3 className="text-lg font-playfair text-gray-900">Key Features</h3>
        <ul className="space-y-2">
          {product.features.map((feature, index) => (
            <li
              key={index}
              className="flex items-start gap-2 text-gray-700 font-poppins"
            >
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0"></span>
              {feature}
            </li>
          ))}
        </ul>
      </motion.div>

      {/* Description */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.6 }}
        className="space-y-4"
      >
        <h3 className="text-lg font-playfair text-gray-900">Description</h3>
        <p className="text-gray-700 leading-relaxed font-poppins whitespace-pre-wrap">
          {product.description}
        </p>
      </motion.div>

      {/* Shipping & Returns */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 1.0 }}
        className="border-t border-gray-200 pt-8 space-y-4"
      >
        <div className="grid gap-4">
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-gray-600 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-gray-900 font-poppins">
                Free Shipping
              </p>
              <p className="text-sm text-gray-600 font-poppins">
                On orders over ₵150
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <RotateCcw className="w-5 h-5 text-gray-600 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-gray-900 font-poppins">
                Easy Returns
              </p>
              <p className="text-sm text-gray-600 font-poppins">
                30-day return policy
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-gray-600 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-gray-900 font-poppins">
                2-Year Warranty
              </p>
              <p className="text-sm text-gray-600 font-poppins">
                Quality guarantee
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
