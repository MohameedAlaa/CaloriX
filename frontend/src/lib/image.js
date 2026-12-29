const MAX_SIDE = 1600;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/**
 * Shrink a photo before upload: phone photos are often 5-10 MB, which is slow
 * on mobile data and no more useful to the model. Returns the original file if
 * the browser cannot decode it (HEIC outside Safari).
 */
export async function shrinkImage(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  const ratio = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff"; // transparent PNGs would turn black as JPEG
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  return blob && blob.size < file.size ? blob : file;
}
