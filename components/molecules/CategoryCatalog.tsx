"use client";

import { useMemo, useState } from "react";
import { FilterSidebar, type SortOption } from "@/components/molecules/FilterSidebar";
import { ProductGrid } from "@/components/molecules/ProductGrid";

export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  defaultVariantId?: string;
  flavors: string[];
  isFeatured?: boolean;
  image?: { publicId: string; alt: string };
}

interface CategoryCatalogProps {
  facets: { flavor: string }[];
  priceRange: { min: number; max: number };
  products: CatalogProduct[];
}

export function CategoryCatalog({ facets, priceRange, products }: CategoryCatalogProps) {
  const [selectedFlavors, setSelectedFlavors] = useState<string[]>([]);
  const [priceMax, setPriceMax] = useState<number>(priceRange.max);
  const [sort, setSort] = useState<SortOption>("featured");

  const toggleFlavor = (flavor: string) => {
    setSelectedFlavors((prev) =>
      prev.includes(flavor) ? prev.filter((f) => f !== flavor) : [...prev, flavor]
    );
  };

  const resetFilters = () => {
    setSelectedFlavors([]);
    setPriceMax(priceRange.max);
    setSort("featured");
  };

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (priceRange.max > 0 && p.priceCents > priceMax) return false;
      if (selectedFlavors.length > 0) {
        const hasMatch = p.flavors.some((fl) => selectedFlavors.includes(fl));
        if (!hasMatch) return false;
      }
      return true;
    });

    if (sort === "price_asc") {
      return [...list].sort((a, b) => a.priceCents - b.priceCents);
    }
    if (sort === "price_desc") {
      return [...list].sort((a, b) => b.priceCents - a.priceCents);
    }
    return list;
  }, [products, priceMax, priceRange.max, selectedFlavors, sort]);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
      <FilterSidebar
        facets={facets}
        priceRange={priceRange}
        selectedFlavors={selectedFlavors}
        onToggleFlavor={toggleFlavor}
        priceMax={priceMax}
        onPriceMaxChange={setPriceMax}
        sort={sort}
        onSortChange={setSort}
        onReset={resetFilters}
      />
      <ProductGrid initialProducts={filteredProducts} />
    </div>
  );
}
