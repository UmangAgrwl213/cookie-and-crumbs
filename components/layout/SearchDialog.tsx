"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { getImageUrl } from "@/lib/cloudinary";
import { formatPrice } from "@/lib/utils";

interface SearchProduct {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  image?: { publicId: string; alt: string };
}

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
  categories: { slug: string; name: string }[];
}

export function SearchDialog({ open, onClose, categories }: SearchDialogProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: "8" });
        if (trimmed) params.set("q", trimmed);
        const res = await fetch(`/api/v1/products?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Search failed");
        const data = (await res.json()) as { products?: SearchProduct[] };
        setResults(data.products ?? []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setResults([]);
        }
      } finally {
        setLoading(false);
      }
    }, trimmed ? 180 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Search menu"
    >
      <button
        type="button"
        onClick={onClose}
        className="fixed inset-0 cursor-default"
        tabIndex={-1}
        aria-label="Close search"
      />
      <div className="relative z-10 w-full max-w-xl rounded-2xl border border-border bg-[#FAF4EA] shadow-2xl overflow-hidden animate-fade-in">
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-5 w-5 text-muted-foreground shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search cakes, cookies, pastries, preserves…"
            autoFocus
            aria-label="Search products"
            className="flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-[#F3E8D6] hover:text-foreground"
            aria-label="Close search"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
          {!query.trim() && (
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  onClick={onClose}
                  className="rounded-full border border-border bg-white/80 px-3 py-1 text-xs font-medium hover:border-primary hover:text-primary transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}

          {results.length === 0 && !loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No bakes found matching &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border bg-white/70">
              {results.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={onClose}
                    className="flex items-center justify-between gap-3 p-3 hover:bg-[#F3E8D6]/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-muted">
                        {item.image && (
                          <Image
                            src={getImageUrl(item.image.publicId, {
                              width: 120,
                              height: 120,
                              crop: "fill",
                            })}
                            alt={item.image.alt}
                            fill
                            className="object-cover"
                          />
                        )}
                      </div>
                      <span className="font-medium text-sm truncate">{item.name}</span>
                    </div>
                    <span className="text-sm font-semibold tabular-nums shrink-0">
                      {formatPrice(item.priceCents)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
