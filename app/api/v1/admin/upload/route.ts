import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { checkAdminAccess } from "@/lib/clerk";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  const access = await checkAdminAccess();
  if (!access.authorized) {
    return NextResponse.json(
      { error: { code: access.status === 401 ? "UNAUTHORIZED" : "FORBIDDEN", message: "Admin access required." } },
      { status: access.status }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: { code: "INVALID_FILE", message: "No image file provided." } },
        { status: 400 }
      );
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: { code: "UNSUPPORTED_TYPE", message: "Please upload a JPG, PNG, WebP, or AVIF image." } },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: { code: "FILE_TOO_LARGE", message: "Image must be 5 MB or smaller." } },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const safeBase = file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "product";

    const uniqueSuffix = crypto.randomBytes(4).toString("hex");
    const filename = `${safeBase}-${uniqueSuffix}.${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "images", "uploads");

    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), buffer);

    return NextResponse.json({ url: `/images/uploads/${filename}` }, { status: 201 });
  } catch (err) {
    console.error("Image upload failed:", err);
    return NextResponse.json(
      { error: { code: "UPLOAD_FAILED", message: "Failed to save uploaded image." } },
      { status: 500 }
    );
  }
}
