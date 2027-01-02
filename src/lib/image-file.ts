import { supabase } from "@/integrations/supabase/client";

const BUCKET = "garment-images";
const MAX_SIDE = 1200;

async function compressToJpegBlob(file: File, maxSide = MAX_SIDE): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Not an image");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.82),
  );
  if (!blob) throw new Error("Could not encode image");
  return blob;
}

export async function uploadGarmentImage(file: File): Promise<string> {
  const blob = await compressToJpegBlob(file);
  const day = new Date().toISOString().slice(0, 10);
  const path = `models/${day}/${crypto.randomUUID()}.jpg`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: "image/jpeg",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
const PRODUCT_BUCKET = "product-images";

export async function uploadProductImage(file: File): Promise<string> {
  const blob = await compressToJpegBlob(file);
  const day = new Date().toISOString().slice(0, 10);
  const path = `products/${day}/${crypto.randomUUID()}.jpg`;

  const { error } = await supabase.storage.from(PRODUCT_BUCKET).upload(path, blob, {
    contentType: "image/jpeg",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from(PRODUCT_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/** Home-page posters share the product image bucket, under posters/. */
export async function uploadPosterImage(file: File): Promise<string> {
  const blob = await compressToJpegBlob(file, 1600);
  const day = new Date().toISOString().slice(0, 10);
  const path = `posters/${day}/${crypto.randomUUID()}.jpg`;

  const { error } = await supabase.storage.from(PRODUCT_BUCKET).upload(path, blob, {
    contentType: "image/jpeg",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from(PRODUCT_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
