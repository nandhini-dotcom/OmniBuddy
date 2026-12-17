const MAX_EDGE = 1920; // longest side in pixels
const QUALITY = 0.9;

const loadPicture = async (file) => {
  // createImageBitmap also applies the photo's rotation correctly
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file);
    } catch {
      // Fall back to the older method below
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const picture = new Image();
    picture.onload = () => {
      URL.revokeObjectURL(url);
      resolve(picture);
    };
    picture.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode failed"));
    };
    picture.src = url;
  });
};

/**
 * Shrinks the picture and re-saves it as JPEG, on the person's own device.
 * This keeps uploads small AND removes photo metadata such as GPS location.
 * Returns { blob, width, height }.
 */
export const prepareImage = async (file) => {
  let picture;
  try {
    picture = await loadPicture(file);
  } catch {
    throw new Error("This image could not be read. Try a different image.");
  }

  const sourceWidth = picture.width || picture.naturalWidth;
  const sourceHeight = picture.height || picture.naturalHeight;
  if (!sourceWidth || !sourceHeight) {
    throw new Error("This image could not be read. Try a different image.");
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff"; // transparent PNGs get a white background
  context.fillRect(0, 0, width, height);
  context.drawImage(picture, 0, 0, width, height);
  if (typeof picture.close === "function") picture.close();

  const blob = await new Promise((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", QUALITY);
  });
  if (!blob) throw new Error("This image could not be prepared. Try a different image.");

  return { blob, width, height };
};