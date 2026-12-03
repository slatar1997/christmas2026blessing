export interface CompressedImageResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  wasCompressed: boolean;
}

const MAX_DIMENSION = 1280;
const WEBP_QUALITY = 0.82;

export async function compressImageForUpload(
  input: File
): Promise<CompressedImageResult> {
  const originalBytes = input.size;

  if (!input.type.startsWith("image/") || typeof window === "undefined") {
    return { file: input, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
  }

  try {
    const bitmap = await createImageBitmap(input);
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return { file: input, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
    }

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", WEBP_QUALITY)
    );

    if (!blob || blob.size >= originalBytes) {
      return { file: input, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
    }

    const baseName = input.name.replace(/\.[^.]+$/, "") || "photo";
    const compressedFile = new File([blob], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      originalBytes,
      compressedBytes: compressedFile.size,
      wasCompressed: true,
    };
  } catch {
    return { file: input, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
  }
}
