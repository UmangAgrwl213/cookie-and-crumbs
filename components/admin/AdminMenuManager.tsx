"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Check,
  ExternalLink,
  FolderPlus,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Badge } from "@/components/atoms/Badge";
import { getImageUrl } from "@/lib/cloudinary";
import { cn, formatPrice } from "@/lib/utils";

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
}

export interface AdminProductImage {
  id?: string;
  publicId: string;
  alt: string;
  isPrimary: boolean;
}

export interface AdminProductVariant {
  id?: string;
  name: string;
  flavor: string;
  priceCents: number;
  inStock: boolean;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  basePriceCents: number;
  categoryId: string;
  leadTimeDays: number;
  isActive: boolean;
  isFeatured: boolean;
  category: AdminCategory;
  images: AdminProductImage[];
  variants: AdminProductVariant[];
}

interface AdminMenuManagerProps {
  initialProducts: AdminProduct[];
  categories: AdminCategory[];
  dbError?: string | null;
}

interface VariantDraft {
  name: string;
  flavor: string;
  priceDollars: string;
  inStock: boolean;
}

interface ImageDraft {
  publicId: string;
  alt: string;
  isPrimary: boolean;
}

interface ProductFormState {
  id?: string;
  name: string;
  slug: string;
  description: string;
  priceDollars: string;
  categoryId: string;
  leadTimeDays: string;
  isActive: boolean;
  isFeatured: boolean;
  images: ImageDraft[];
  variants: VariantDraft[];
}

function dollarsToCents(raw: string): number {
  const num = Number.parseFloat(raw);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

function centsToDollars(cents: number): string {
  return (cents / 100).toFixed(2);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function createEmptyForm(defaultCategoryId: string): ProductFormState {
  return {
    name: "",
    slug: "",
    description: "",
    priceDollars: "12.00",
    categoryId: defaultCategoryId,
    leadTimeDays: "1",
    isActive: true,
    isFeatured: false,
    images: [],
    variants: [{ name: "Standard", flavor: "", priceDollars: "12.00", inStock: true }],
  };
}

function formFromProduct(product: AdminProduct): ProductFormState {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    priceDollars: centsToDollars(product.basePriceCents),
    categoryId: product.categoryId,
    leadTimeDays: String(product.leadTimeDays),
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    images: product.images.map((img) => ({
      publicId: img.publicId,
      alt: img.alt,
      isPrimary: img.isPrimary,
    })),
    variants:
      product.variants.length > 0
        ? product.variants.map((v) => ({
            name: v.name,
            flavor: v.flavor,
            priceDollars: centsToDollars(v.priceCents),
            inStock: v.inStock,
          }))
        : [
            {
              name: "Standard",
              flavor: product.name,
              priceDollars: centsToDollars(product.basePriceCents),
              inStock: true,
            },
          ],
  };
}

export function AdminMenuManager({
  initialProducts,
  categories: initialCategories,
  dbError,
}: AdminMenuManagerProps) {
  const [products, setProducts] = useState<AdminProduct[]>(initialProducts);
  const [categories, setCategories] = useState<AdminCategory[]>(initialCategories);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDesc, setNewCategoryDesc] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);
  const [form, setForm] = useState<ProductFormState>(() =>
    createEmptyForm(initialCategories[0]?.id ?? "")
  );
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.name.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  const openNewForm = () => {
    setForm(createEmptyForm(categories[0]?.id ?? ""));
    setImageUrlInput("");
    setFeedback(null);
    setIsFormOpen(true);
  };

  const openEditForm = (product: AdminProduct) => {
    setForm(formFromProduct(product));
    setImageUrlInput("");
    setFeedback(null);
    setIsFormOpen(true);
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setFeedback(null);

    try {
      const uploaded: ImageDraft[] = [];
      for (const file of Array.from(files)) {
        const body = new FormData();
        body.append("file", file);
        const res = await fetch("/api/v1/admin/upload", { method: "POST", body });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.error?.message ?? "Upload failed");
        }
        uploaded.push({
          publicId: json.url,
          alt: form.name || file.name.replace(/\.[^.]+$/, ""),
          isPrimary: false,
        });
      }

      setForm((prev) => {
        const nextImages = [...prev.images, ...uploaded];
        if (!nextImages.some((i) => i.isPrimary) && nextImages[0]) {
          nextImages[0].isPrimary = true;
        }
        return { ...prev, images: nextImages };
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to upload image.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setForm((prev) => {
      const nextImages = [
        ...prev.images,
        {
          publicId: trimmed,
          alt: prev.name || "Product photo",
          isPrimary: prev.images.length === 0,
        },
      ];
      return { ...prev, images: nextImages };
    });
    setImageUrlInput("");
  };

  const setPrimaryImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, i) => ({ ...img, isPrimary: i === index })),
    }));
  };

  const removeImage = (index: number) => {
    setForm((prev) => {
      const next = prev.images.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((i) => i.isPrimary)) {
        next[0].isPrimary = true;
      }
      return { ...prev, images: next };
    });
  };

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          name: "",
          flavor: prev.variants[0]?.flavor || prev.name || "",
          priceDollars: prev.priceDollars,
          inStock: true,
        },
      ],
    }));
  };

  const removeVariantRow = (index: number) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
    }));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const basePriceCents = dollarsToCents(form.priceDollars);
    const payload = {
      name: form.name.trim(),
      slug: form.id ? undefined : form.slug.trim() || slugify(form.name),
      description: form.description.trim(),
      basePriceCents,
      categoryId: form.categoryId,
      leadTimeDays: Math.max(0, Number.parseInt(form.leadTimeDays || "1", 10) || 1),
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      images: form.images.map((img) => ({
        publicId: img.publicId,
        alt: img.alt || form.name,
        isPrimary: img.isPrimary,
      })),
      variants: form.variants
        .filter((v) => v.name.trim().length > 0)
        .map((v) => ({
          name: v.name.trim(),
          flavor: (v.flavor || form.name).trim(),
          priceCents: dollarsToCents(v.priceDollars),
          inStock: v.inStock,
        })),
    };

    try {
      const url = form.id
        ? `/api/v1/admin/products/${form.id}`
        : "/api/v1/admin/products";
      const method = form.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Failed to save product.");
      }

      const saved: AdminProduct = json.product;
      setProducts((prev) =>
        form.id ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
      );
      setIsFormOpen(false);
      setFeedback({
        type: "success",
        text: form.id ? `Updated "${saved.name}".` : `Added "${saved.name}" to the menu.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save product.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangeProductCategory = async (
    product: AdminProduct,
    newCategoryId: string
  ) => {
    const nextCat = categories.find((c) => c.id === newCategoryId);
    if (!nextCat || product.categoryId === newCategoryId) return;

    const prevCategoryId = product.categoryId;
    const prevCategory = product.category;

    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id ? { ...p, categoryId: newCategoryId, category: nextCat } : p
      )
    );

    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: newCategoryId }),
      });
      if (!res.ok) throw new Error("Failed to move category");
      setFeedback({
        type: "success",
        text: `Moved "${product.name}" to ${nextCat.name}.`,
      });
    } catch {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? { ...p, categoryId: prevCategoryId, category: prevCategory }
            : p
        )
      );
      setFeedback({ type: "error", text: "Could not change product category." });
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setSavingCategory(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/v1/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCategoryName.trim(),
          description: newCategoryDesc.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to create category.");

      const created: AdminCategory = json.category;
      setCategories((prev) => [...prev, created]);
      setNewCategoryName("");
      setNewCategoryDesc("");
      setFeedback({ type: "success", text: `Added category "${created.name}".` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to create category.",
      });
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat: AdminCategory) => {
    try {
      const res = await fetch(`/api/v1/admin/categories/${cat.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Could not delete category.");
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      if (categoryFilter === cat.id) setCategoryFilter("all");
      setFeedback({ type: "success", text: `Deleted category "${cat.name}".` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not delete category.",
      });
    }
  };

  const handleToggleFlag = async (
    product: AdminProduct,
    field: "isActive" | "isFeatured"
  ) => {
    const nextValue = !product[field];
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, [field]: nextValue } : p))
    );
    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: nextValue }),
      });
      if (!res.ok) throw new Error("Update failed");
    } catch {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, [field]: !nextValue } : p))
      );
      setFeedback({ type: "error", text: "Could not update product status." });
    }
  };

  const handleDelete = async (product: AdminProduct) => {
    if (!window.confirm(`Delete "${product.name}" from the menu? This cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setFeedback({ type: "success", text: `Deleted "${product.name}".` });
    } catch {
      setFeedback({ type: "error", text: `Could not delete "${product.name}".` });
    }
  };

  return (
    <div className="container-tight py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            Bakery Admin
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium">
            Menu, Images &amp; Pricing
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Add new baked goods, upload product photos, and manage prices and size variants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline">
            <Link href="/admin/orders">Orders &amp; Payments</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/category/all">View Storefront</Link>
          </Button>
          <Button variant="outline" onClick={() => setIsCategoryModalOpen(true)}>
            <FolderPlus className="w-4 h-4 mr-2" aria-hidden="true" />
            Categories
          </Button>
          <Button onClick={openNewForm}>
            <Plus className="w-4 h-4 mr-2" aria-hidden="true" />
            Add Product
          </Button>
        </div>
      </div>

      {dbError && (
        <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <strong>Database not connected yet:</strong> {dbError}. Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
            npm run db:push
          </code>{" "}
          and{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
            npm run db:seed
          </code>{" "}
          to initialize your menu tables.
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={cn(
            "mb-6 flex items-center justify-between rounded-lg border px-4 py-3 text-sm",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          )}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 opacity-70 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu items..."
            className="pl-9"
            aria-label="Search menu items"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={cn(
              "rounded-full border px-3.5 py-1 text-xs font-medium transition-colors",
              categoryFilter === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border hover:border-primary/60"
            )}
          >
            All ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={cn(
                "rounded-full border px-3.5 py-1 text-xs font-medium transition-colors",
                categoryFilter === cat.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border hover:border-primary/60"
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center text-sm text-muted-foreground">
            No products match your filter. Click <strong>Add Product</strong> to create one.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredProducts.map((product) => {
              const primaryImg = product.images[0];
              return (
                <div
                  key={product.id}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                      {primaryImg ? (
                        <Image
                          src={getImageUrl(primaryImg.publicId, { width: 160, height: 160, crop: "fill" })}
                          alt={primaryImg.alt || product.name}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                          <ImagePlus className="h-5 w-5 opacity-40" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-medium text-base truncate">{product.name}</h2>
                        <Badge variant="outline" className="text-[11px]">
                          {product.category.name}
                        </Badge>
                        {!product.isActive && (
                          <Badge variant="soldout" className="text-[11px]">
                            Hidden
                          </Badge>
                        )}
                        {product.isFeatured && (
                          <Badge variant="bestseller" className="text-[11px]">
                            Featured
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span className="font-semibold text-foreground tabular-nums">
                          {formatPrice(product.basePriceCents)}
                        </span>
                        <span>
                          {product.variants.length} variant
                          {product.variants.length === 1 ? "" : "s"}
                        </span>
                        <span>
                          {product.images.length} photo
                          {product.images.length === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={product.categoryId}
                      onChange={(e) => handleChangeProductCategory(product, e.target.value)}
                      aria-label={`Category for ${product.name}`}
                      className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleFlag(product, "isFeatured")}
                    >
                      {product.isFeatured ? "Unfeature" : "Feature"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleFlag(product, "isActive")}
                    >
                      {product.isActive ? "Hide" : "Publish"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditForm(product)}
                    >
                      <Pencil className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                      Edit
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link
                        href={`/product/${product.slug}`}
                        aria-label={`View ${product.name}`}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(product)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      aria-label={`Delete ${product.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? "Edit Product" : "Add Product"}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-[#FAF4EA] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
              <h2 className="font-display text-2xl font-medium">
                {form.id ? `Edit ${form.name}` : "Add Menu Item"}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="rounded-md p-2 hover:bg-muted"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="prod-name">
                    Product Name *
                  </label>
                  <Input
                    id="prod-name"
                    required
                    value={form.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name: val,
                        slug: prev.id ? prev.slug : slugify(val),
                      }));
                    }}
                    placeholder="e.g. Salted Honey Tart"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="prod-category">
                    Category *
                  </label>
                  <select
                    id="prod-category"
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm((prev) => ({ ...prev, categoryId: e.target.value }))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="prod-price">
                    Base Price (₹) *
                  </label>
                  <Input
                    id="prod-price"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.priceDollars}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, priceDollars: e.target.value }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="prod-lead">
                    Lead Time (days)
                  </label>
                  <Input
                    id="prod-lead"
                    type="number"
                    min="0"
                    max="30"
                    value={form.leadTimeDays}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, leadTimeDays: e.target.value }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="prod-slug">
                    URL Slug
                  </label>
                  <Input
                    id="prod-slug"
                    value={form.slug}
                    disabled={Boolean(form.id)}
                    onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                    placeholder="auto-generated"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="prod-desc">
                  Description *
                </label>
                <textarea
                  id="prod-desc"
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe ingredients, texture, and serving notes..."
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-3 rounded-xl border border-border p-4 bg-muted/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">Product Images</h3>
                    <p className="text-xs text-muted-foreground">
                      Upload photos from your computer or paste an image URL.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploading ? "Uploading..." : "Upload Files"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      multiple
                      className="sr-only"
                      disabled={uploading}
                      onChange={(e) => handleFileUpload(e.target.files)}
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <Input
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste image URL (https://... or /images/...)"
                  />
                  <Button type="button" variant="outline" onClick={handleAddImageUrl}>
                    Add URL
                  </Button>
                </div>

                {form.images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                    {form.images.map((img, idx) => (
                      <div
                        key={`${img.publicId}-${idx}`}
                        className="relative rounded-lg border border-border bg-background p-2 space-y-2"
                      >
                        <div className="relative aspect-square overflow-hidden rounded-md bg-muted">
                          <Image
                            src={getImageUrl(img.publicId, { width: 300, height: 300, crop: "fill" })}
                            alt={img.alt || "Preview"}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <Input
                          value={img.alt}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.map((item, i) =>
                                i === idx ? { ...item, alt: e.target.value } : item
                              ),
                            }))
                          }
                          placeholder="Alt text"
                          className="h-7 text-xs"
                        />
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => setPrimaryImage(idx)}
                            className={cn(
                              "inline-flex items-center gap-1 text-xs font-medium",
                              img.isPrimary ? "text-primary" : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <Star
                              className={cn("h-3.5 w-3.5", img.isPrimary && "fill-primary")}
                            />
                            {img.isPrimary ? "Primary" : "Make primary"}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="text-xs text-destructive hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3 rounded-xl border border-border p-4 bg-muted/20">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">Pricing &amp; Size Variants</h3>
                    <p className="text-xs text-muted-foreground">
                      Set prices for different sizes or packs (e.g. Single, Dozen, 6 inch).
                    </p>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={addVariantRow}>
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add Variant
                  </Button>
                </div>

                <div className="space-y-2">
                  {form.variants.map((variant, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center rounded-lg border border-border bg-background p-2.5"
                    >
                      <div className="col-span-4">
                        <Input
                          value={variant.name}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((v, i) =>
                                i === idx ? { ...v, name: e.target.value } : v
                              ),
                            }))
                          }
                          placeholder="Size (e.g. Dozen)"
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="col-span-3">
                        <Input
                          value={variant.flavor}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((v, i) =>
                                i === idx ? { ...v, flavor: e.target.value } : v
                              ),
                            }))
                          }
                          placeholder="Flavor"
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="col-span-3">
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={variant.priceDollars}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((v, i) =>
                                i === idx ? { ...v, priceDollars: e.target.value } : v
                              ),
                            }))
                          }
                          placeholder="Price ₹"
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="col-span-2 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((v, i) =>
                                i === idx ? { ...v, inStock: !v.inStock } : v
                              ),
                            }))
                          }
                          title={variant.inStock ? "In stock" : "Out of stock"}
                          className={cn(
                            "rounded px-1.5 py-1 text-[10px] font-medium border",
                            variant.inStock
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                              : "border-border bg-muted text-muted-foreground"
                          )}
                        >
                          {variant.inStock ? "In" : "Out"}
                        </button>
                        {form.variants.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeVariantRow(idx)}
                            className="p-1 text-muted-foreground hover:text-destructive"
                            aria-label="Remove variant"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                    className="h-4 w-4 rounded border-input"
                  />
                  Published on menu
                </label>

                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                    className="h-4 w-4 rounded border-input"
                  />
                  Featured on homepage
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsFormOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving || uploading}>
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      {form.id ? "Save Changes" : "Add to Menu"}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isCategoryModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Manage Categories"
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-[#FAF4EA] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-4 mb-5">
              <h2 className="font-display text-2xl font-medium">Manage Categories</h2>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="rounded-md p-2 hover:bg-muted"
                aria-label="Close categories modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-3 mb-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="new-cat-name">
                    New Category Name *
                  </label>
                  <Input
                    id="new-cat-name"
                    required
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="e.g. Seasonal, Cupcakes"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="new-cat-desc">
                    Short Description
                  </label>
                  <Input
                    id="new-cat-desc"
                    value={newCategoryDesc}
                    onChange={(e) => setNewCategoryDesc(e.target.value)}
                    placeholder="Optional subtitle"
                  />
                </div>
              </div>
              <Button type="submit" size="sm" disabled={savingCategory}>
                {savingCategory ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Adding...
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5 mr-1.5" />
                    Create Category
                  </>
                )}
              </Button>
            </form>

            <div className="divide-y divide-border rounded-xl border border-border bg-card">
              {categories.map((cat) => {
                const count = products.filter((p) => p.categoryId === cat.id).length;
                return (
                  <div key={cat.id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <div>
                      <span className="font-medium">{cat.name}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        /{cat.slug} · {count} item{count === 1 ? "" : "s"}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={count > 0}
                      onClick={() => handleDeleteCategory(cat)}
                      title={count > 0 ? "Move products out of this category first" : "Delete category"}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
