// Every size and quality used when a strip is shown, saved, or exported, in one place.
// Layout geometry (where photos and the footer sit) is in render.ts.

// The on-screen preview. Drawn small because it is redrawn on every change.
export const PREVIEW_SCALE = 1

// The saved picture, the download, and the PDF. 2 = 1200 px wide classic strip.
export const FULL_SCALE = 2

// Each photo frame in the animated GIF. The GIF is a small preview, not a print.
export const GIF_SCALE = 0.6
export const GIF_FRAME_DELAY_MS = 700
export const GIF_MAX_BYTES = 1.5 * 1024 * 1024

// Thumbnail shown in the gallery and lists
export const THUMB_WIDTH = 240
export const THUMB_QUALITY = 0.8

// JPEG quality steps tried in order until the picture fits the upload limit
export const JPEG_QUALITY_STEPS = [0.9, 0.8, 0.7, 0.55, 0.4] as const
export const PDF_JPEG_QUALITY = 0.92

// Upload limit. Keep in step with MAX_STRIP_BYTES in backend/src/strips/validate.ts.
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
// Room kept free for the GIF and the thumbnail when the picture is compressed
export const UPLOAD_HEADROOM_BYTES = 600 * 1024

// 4 x 6 inch page in PDF points (72 per inch). Two copies of the strip go side by side.
export const PDF_PAGE = { width: 288, height: 432 } as const
