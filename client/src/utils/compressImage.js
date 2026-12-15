// Shrink a screenshot in the browser before upload: phone screenshots can be
// several MB, but the AI only needs about 1600px on the long side.
// Returns { mime_type, data } where data is base64 without the "data:" prefix.
const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.85;

export const compressImage = async (file) => {
    if (!file.type.startsWith('image/')) {
        throw new Error(`"${file.name}" is not an image.`);
    }

    let bitmap;

    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error(`"${file.name}" could not be read as an image.`);
    }

    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');

    // JPEG has no transparency, so paint a white background first
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);

    return {
        mime_type: 'image/jpeg',
        data: dataUrl.split(',')[1]
    };
};
