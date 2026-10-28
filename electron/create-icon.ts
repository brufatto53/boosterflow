// Icon generator script for Booster Flow
import * as fs from 'fs';
import * as path from 'path';

function createBmpIcon() {
  const dir = path.join(__dirname, '..', 'resources');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Create a minimal 256x256 RGBA icon file structure (ICO format)
  // An ICO header:
  // 0-1: reserved (0)
  // 2-3: image type (1 for icon)
  // 4-5: number of images (1)
  // Directory entry (16 bytes):
  // 0: width (0 means 256)
  // 1: height (0 means 256)
  // 2: color count (0)
  // 3: reserved (0)
  // 4-5: color planes (1)
  // 6-7: bits per pixel (32)
  // 8-11: size of image data
  // 12-15: offset of image data
  
  // We can write a clean 64x64 or 32x32 BMP inside ICO
  const width = 32;
  const height = 32;
  const bpp = 32;
  const imageSize = 40 + (width * height * 4); // BITMAPINFOHEADER (40) + pixel data
  
  const buffer = Buffer.alloc(6 + 16 + imageSize);
  
  // ICO Header
  buffer.writeUInt16LE(0, 0); // Reserved
  buffer.writeUInt16LE(1, 2); // Icon type
  buffer.writeUInt16LE(1, 4); // 1 Image
  
  // Directory Entry
  buffer.writeUInt8(width, 6);
  buffer.writeUInt8(height, 7);
  buffer.writeUInt8(0, 8); // Color palette
  buffer.writeUInt8(0, 9); // Reserved
  buffer.writeUInt16LE(1, 10); // Color planes
  buffer.writeUInt16LE(bpp, 12); // Bits per pixel
  buffer.writeUInt32LE(imageSize, 14); // Image size in bytes
  buffer.writeUInt32LE(22, 18); // Offset to image data
  
  // BITMAPINFOHEADER
  const offset = 22;
  buffer.writeUInt32LE(40, offset); // Header size
  buffer.writeInt32LE(width, offset + 4); // Width
  buffer.writeInt32LE(height * 2, offset + 8); // Height * 2 for mask
  buffer.writeUInt16LE(1, offset + 12); // Color planes
  buffer.writeUInt16LE(bpp, offset + 14); // Bit count
  buffer.writeUInt32LE(0, offset + 16); // Compression (BI_RGB)
  buffer.writeUInt32LE(width * height * 4, offset + 20); // Image size
  buffer.writeInt32LE(0, offset + 24); // X pixels per meter
  buffer.writeInt32LE(0, offset + 28); // Y pixels per meter
  buffer.writeUInt32LE(0, offset + 32); // Colors used
  buffer.writeUInt32LE(0, offset + 36); // Important colors
  
  // Draw an electric cyan/blue lightning glow into pixel data
  const pixelOffset = offset + 40;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = pixelOffset + (y * width + x) * 4;
      // Draw a sleek cyan diamond/lightning shape
      const dx = Math.abs(x - 16);
      const dy = Math.abs(y - 16);
      if (dx + dy <= 13) {
        buffer.writeUInt8(240, idx);     // Blue (BGR)
        buffer.writeUInt8(180, idx + 1); // Green
        buffer.writeUInt8(0, idx + 2);   // Red (Cyan: 0, 180, 240)
        buffer.writeUInt8(255, idx + 3); // Alpha
      } else {
        buffer.writeUInt32LE(0, idx);    // Transparent
      }
    }
  }
  
  fs.writeFileSync(path.join(dir, 'icon.ico'), buffer);
  console.log('Booster Flow icon.ico criado com sucesso em resources/icon.ico');
}

createBmpIcon();
