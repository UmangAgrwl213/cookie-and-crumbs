import { clientEnv } from "@/lib/env.client";

const cloudName = clientEnv.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "cookie-and-crumbs";

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  "cookie-and-crumbs/cookies": "/images/products/classic-chocolate-chip.jpg",
  "cookie-and-crumbs/cakes": "/images/products/burnt-sugar-cheesecake.jpg",
  "cookie-and-crumbs/pastries": "/images/products/morning-bun.jpg",
  "cookie-and-crumbs/preserves": "/images/products/strawberry-preserve.jpg",
  "cookie-and-crumbs/gift-boxes": "/images/products/signature-gift-box.jpg",
};

const WARM_BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjZjJlMWQwIi8+PC9zdmc+";

export function resolveLocalImagePath(publicId: string): string | null {
  if (!publicId) return null;
  if (
    publicId.startsWith("/") ||
    publicId.startsWith("http://") ||
    publicId.startsWith("https://") ||
    publicId.startsWith("data:")
  ) {
    return publicId;
  }
  if (CATEGORY_IMAGE_MAP[publicId]) {
    return CATEGORY_IMAGE_MAP[publicId];
  }
  if (publicId.startsWith("cookie-and-crumbs/products/")) {
    const slug = publicId.replace("cookie-and-crumbs/products/", "");
    return `/images/products/${slug}.jpg`;
  }
  if (publicId === "hero/signature-cake") {
    return "/images/hero/signature-cake.jpg";
  }
  if (publicId === "brand/bakery-story") {
    return "/images/brand/bakery-story.jpg";
  }
  if (cloudName === "cookie-and-crumbs") {
    return `/images/${publicId}.jpg`;
  }
  return null;
}

export function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  const local = resolveLocalImagePath(src);
  if (local) return local;
  const params = ['f_auto', `q_${quality ?? 'auto'}`, `w_${width}`, 'c_limit'];
  return `https://res.cloudinary.com/${cloudName}/image/upload/${params.join(',')}/${src}`;
}

export function getImageUrl(publicId: string, options: { width?: number; height?: number; crop?: string; quality?: string } = {}) {
  const local = resolveLocalImagePath(publicId);
  if (local) return local;

  const { width, height, crop = 'fill', quality = 'auto' } = options;
  const params = ['f_auto', `q_${quality}`];
  if (width) params.push(`w_${width}`);
  if (height) params.push(`h_${height}`);
  params.push(`c_${crop}`);
  if (crop === 'fill') params.push('g_auto');
  return `https://res.cloudinary.com/${cloudName}/image/upload/${params.join(',')}/${publicId}`;
}

export function getBlurDataUrl(publicId: string): string {
  const local = resolveLocalImagePath(publicId);
  if (local) return WARM_BLUR_DATA_URL;
  return `https://res.cloudinary.com/${cloudName}/image/upload/e_blur:1000,q_1,w_20/${publicId}`;
}
