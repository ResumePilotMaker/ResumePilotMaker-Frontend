const MAX_DIMENSION = 256;
const MAX_DATA_URL_LENGTH = 90000;

/**
 * Reads an image File, center-crops it to a square (up to 256x256), and
 * encodes it as a compact WebP/JPEG data URL suitable for JSON storage.
 */
export const resizeImageToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file selected"));
      return;
    }
    if (!/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type)) {
      reject(new Error("Please select a JPG, PNG, WebP, or GIF image."));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error("Image file must be smaller than 8 MB."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid or corrupted image file."));
      img.onload = () => {
        try {
          const side = Math.min(img.width, img.height);
          const sx = Math.max(0, Math.floor((img.width - side) / 2));
          const sy = Math.max(0, Math.floor((img.height - side) / 2));
          const targetSize = Math.min(MAX_DIMENSION, side || MAX_DIMENSION);

          const canvas = document.createElement("canvas");
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Canvas context is unavailable."));
            return;
          }

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, targetSize, targetSize);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

          let dataUrl = canvas.toDataURL("image/webp", 0.84);
          if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > MAX_DATA_URL_LENGTH) {
            dataUrl = canvas.toDataURL("image/jpeg", 0.82);
          }
          if (dataUrl.length > MAX_DATA_URL_LENGTH) {
            dataUrl = canvas.toDataURL("image/jpeg", 0.68);
          }
          if (dataUrl.length > MAX_DATA_URL_LENGTH) {
            reject(new Error("Compressed image is still too large. Please try a simpler image."));
            return;
          }
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
