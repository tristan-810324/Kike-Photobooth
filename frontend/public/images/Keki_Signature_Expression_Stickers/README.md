# Keki Signature Expressions
12 unique transparent WebP stickers, 384 × 384 px each.
Original mascot reference-inspired 3D head-only expressions with ivory die-cut borders.

## Integrate
1. Copy the stickers folder into public/assets/keki-expressions/ in your Vite project.
2. Use manifest.json to list the sticker name, id, and relative src.
3. Set the URL to /assets/keki-expressions/ + sticker.src.
   (Copy the folder itself, not just its contents.)
4. On click, add an image object to the photo editor. Keep aspect ratio when resizing.
5. For export, await image loading and draw the transparent WebP above the photos/frame on Canvas.

These are static stickers, not animations. No separate thumbnail copies are required.
