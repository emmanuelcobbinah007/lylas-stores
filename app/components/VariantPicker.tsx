"use client";

import React from "react";
import type { VariantOption } from "@/lib/variantView";

type VariantPickerProps = {
  /** The heading, e.g. "Size" or "Colour". */
  label: string;
  options: VariantOption[];
  selectedId: string | null;
  onSelect: (option: VariantOption) => void;
};

/**
 * The Product's Variants as buttons. Sold-out ones stay visible but can't be
 * chosen, so Customers can see what the Product comes in.
 */
export default function VariantPicker({ label, options, selectedId, onSelect }: VariantPickerProps) {
  const selected = options.find((option) => option.id === selectedId);
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium text-gray-700 font-poppins">
        {label}:{" "}
        <span className="font-normal text-gray-500">
          {selected ? selected.name : `Choose a ${label.toLowerCase()}`}
        </span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const soldOut = option.stock <= 0;
          const isSelected = option.id === selectedId;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option)}
              disabled={soldOut}
              aria-pressed={isSelected}
              className={`px-4 py-2 rounded-lg border text-sm font-poppins transition-colors duration-200 ${
                soldOut
                  ? "border-gray-200 bg-gray-50 text-gray-400 line-through cursor-not-allowed"
                  : isSelected
                  ? "border-gray-900 bg-gray-900 text-white"
                  : "border-gray-200 text-gray-700 hover:border-gray-400"
              }`}
            >
              {option.name}
              {soldOut && <span className="sr-only"> (sold out)</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
