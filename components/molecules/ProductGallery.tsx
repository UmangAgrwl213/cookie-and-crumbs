"use client";

import Image from "next/image";
import { useState } from "react";
import { getImageUrl } from "@/lib/cloudinary";
import { cn } from "@/lib/utils";

export interface GalleryImage {
  id: string;
  publicId: string;
  alt: string;
  blurDataUrl?: string | null;
}

interface ProductGalleryProps {
  images: GalleryImage[];
}

export function ProductGallery({ images }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = images[activeIndex] ?? images[0];

  if (!activeImage) {
    return <div className="aspect-square w-full rounded-md bg-muted" />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="product-tile overflow-hidden">
        <Image
          key={activeImage.id}
          src={getImageUrl(activeImage.publicId, { width: 1000, height: 1000, crop: "fill" })}
          alt={activeImage.alt}
          width={1000}
          height={1000}
          priority
          placeholder={activeImage.blurDataUrl ? "blur" : "empty"}
          blurDataURL={activeImage.blurDataUrl || undefined}
          className="aspect-square w-full object-cover animate-fade-in"
        />
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-3" role="tablist" aria-label="Product images">
          {images.map((image, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={image.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`View ${image.alt || `image ${idx + 1}`}`}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "product-tile overflow-hidden text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  isSelected
                    ? "ring-2 ring-primary ring-offset-2"
                    : "opacity-75 hover:opacity-100"
                )}
              >
                <Image
                  src={getImageUrl(image.publicId, { width: 300, height: 300, crop: "fill" })}
                  alt={image.alt}
                  width={300}
                  height={300}
                  className="aspect-square w-full object-cover transition-transform duration-300 hover:scale-[1.04]"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
