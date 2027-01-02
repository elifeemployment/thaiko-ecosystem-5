import { supabase } from "@/integrations/supabase/client";

const BUCKET = "garment-images";
const PRODUCT_BUCKET = "product-images";
const MAX_SIDE = 1200;
const WEBP_QUALITY = 0.82;

type EncodedImage = {
  blob: Blob;
  contentType: "image/webp" | "image/jpeg";
  ext: "webp" | "jpg";
};

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function compressToWebpBlob(
  file: File,
  maxSide = MAX_SIDE,
  quality = WEBP_QUALITY,
): Promise<EncodedImage> {
  if (!file.type.startsWith("image/")) throw new Error("Not an image");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Canvas unavailable");
  }

  // Keep transparency for PNG/WebP/SVG; only fill white if JPEG fallback is needed.
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const webpBlob = await canvasToBlob(canvas, "image/webp", quality);
  if (webpBlob && webpBlob.type === "image/webp") {
    bitmap.close();
    return { blob: webpBlob, contentType: "image/webp", ext: "webp" };
  }

  // Fallback for older browsers that cannot encode WebP.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const jpegBlob = await canvasToBlob(canvas, "image/jpeg", quality);
  if (!jpegBlob) throw new Error("Could not encode image");
  return { blob: jpegBlob, contentType: "image/jpeg", ext: "jpg" };
}

async function uploadToBucket(
  bucket: string,
  folder: string,
  file: File,
  maxSide = MAX_SIDE,
): Promise<string> {
  const { blob, contentType, ext } = await compressToWebpBlob(file, maxSide);
  const day = new Date().toISOString().slice(0, 10);
  const path = `${folder}/${day}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadGarmentImage(file: File): Promise<string> {
  return uploadToBucket(BUCKET, "models", file, MAX_SIDE);
}

export async function uploadProductImage(file: File): Promise<string> {
  return uploadToBucket(PRODUCT_BUCKET, "products", file, MAX_SIDE);
}

/** Home-page posters share the product image bucket, under posters/. */
export async function uploadPosterImage(file: File): Promise<string> {
  return uploadToBucket(PRODUCT_BUCKET, "posters", file, 1600);
}
