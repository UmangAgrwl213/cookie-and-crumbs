"use client";

import { Button } from "@/components/atoms/Button";
import { formatPrice } from "@/lib/utils";

interface Facet {
  flavor: string;
}

export type SortOption = "featured" | "price_asc" | "price_desc";

interface FilterSidebarProps {
  facets: Facet[];
  priceRange: { min: number; max: number };
  selectedFlavors: string[];
  onToggleFlavor: (flavor: string) => void;
  priceMax: number;
  onPriceMaxChange: (value: number) => void;
  sort: SortOption;
  onSortChange: (sort: SortOption) => void;
  onReset: () => void;
}

export function FilterSidebar({
  facets,
  priceRange,
  selectedFlavors,
  onToggleFlavor,
  priceMax,
  onPriceMaxChange,
  sort,
  onSortChange,
  onReset,
}: FilterSidebarProps) {
  return (
    <aside className="space-y-6 rounded-xl border border-border bg-card p-5 h-fit">
      <div>
        <label htmlFor="category-sort" className="block font-medium mb-2 text-sm">
          Sort By
        </label>
        <select
          id="category-sort"
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="featured">Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {facets.length > 0 && (
        <div>
          <h3 className="font-medium mb-3 text-sm">Flavors</h3>
          <div className="space-y-2">
            {facets.map((facet) => (
              <label key={facet.flavor} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedFlavors.includes(facet.flavor)}
                  onChange={() => onToggleFlavor(facet.flavor)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span className="text-sm">{facet.flavor}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {priceRange.max > priceRange.min && (
        <div>
          <h3 className="font-medium mb-3 text-sm">Max Price</h3>
          <div className="space-y-2">
            <input
              type="range"
              min={priceRange.min}
              max={priceRange.max}
              step={100}
              value={priceMax}
              onChange={(e) => onPriceMaxChange(Number(e.target.value))}
              className="w-full accent-primary"
              aria-label="Maximum price"
            />
            <div className="flex justify-between text-sm text-muted-foreground tabular-nums">
              <span>{formatPrice(priceRange.min)}</span>
              <span className="font-medium text-foreground">{formatPrice(priceMax)}</span>
            </div>
          </div>
        </div>
      )}

      <Button className="w-full" variant="outline" onClick={onReset}>
        Reset Filters
      </Button>
    </aside>
  );
}
