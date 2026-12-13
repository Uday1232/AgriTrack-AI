const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";
const MAX_DIMENSION_PX = 1024;
const JPEG_QUALITY = 0.78;

export interface UploadedImageResponse {
  id: string;
  url: string;
}

export function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) {
    return `${API_BASE_URL}${trimmed}`;
  }
  return trimmed;
}

function loadHtmlImage(file: File): Promise<{ width: number; height: number; drawSource: CanvasImageSource; cleanup: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        drawSource: img,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not decode selected image."));
    };
    img.src = objectUrl;
  });
}

async function compressToJpegBlob(file: File): Promise<Blob> {
  let width: number;
  let height: number;
  let drawSource: CanvasImageSource;
  let cleanup = () => {};

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
      drawSource = bitmap;
      cleanup = () => bitmap.close();
    } catch {
      const loaded = await loadHtmlImage(file);
      width = loaded.width;
      height = loaded.height;
      drawSource = loaded.drawSource;
      cleanup = loaded.cleanup;
    }
  } else {
    const loaded = await loadHtmlImage(file);
    width = loaded.width;
    height = loaded.height;
    drawSource = loaded.drawSource;
    cleanup = loaded.cleanup;
  }

  try {
    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable.");
    }
    ctx.drawImage(drawSource, 0, 0, targetWidth, targetHeight);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Failed to compress image."));
          }
        },
        "image/jpeg",
        JPEG_QUALITY
      );
    });
  } finally {
    cleanup();
  }
}

export async function compressAndUploadCropImage(
  token: string,
  file: File
): Promise<UploadedImageResponse> {
  if (!file.type || !file.type.startsWith("image/")) {
    throw new Error("INVALID_IMAGE_TYPE");
  }

  const compressedBlob = await compressToJpegBlob(file);
  const uploadFileName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
  const formData = new FormData();
  formData.append("file", compressedBlob, uploadFileName);

  const response = await fetch(`${API_BASE_URL}/api/v1/uploads/crop-image`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    let detail = "Upload failed";
    try {
      const problem = (await response.json()) as { detail?: string };
      if (problem.detail) detail = problem.detail;
    } catch {
      // Keep fallback message
    }
    throw new Error(detail);
  }

  return (await response.json()) as UploadedImageResponse;
}
