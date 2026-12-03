import fs from 'node:fs';
import path from 'node:path';

const target = process.argv[2];
if (target) {
  const dirPath = path.resolve(process.cwd(), target);
  try {
    fs.rmSync(dirPath, { recursive: true, force: true });
  } catch (err) {
    // Silently ignore if already removed or not present
  }
}

