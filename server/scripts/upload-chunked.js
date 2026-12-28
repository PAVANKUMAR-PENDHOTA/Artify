// Node.js 18+ helper to test Artify's real chunk upload API without a GUI API client.
// Usage: node scripts/upload-chunked.js <filePath> <title> <price> <category> [description]
// Set ARTIFY_TOKEN to a CREATOR JWT before running.
const fs = require('fs');
const path = require('path');

const BASE_URL = (process.env.ARTIFY_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const token = process.env.ARTIFY_TOKEN;
const [filePathArg, title = 'Chunked asset', priceArg = '500', category = '3D Model', description = 'Uploaded in chunks'] = process.argv.slice(2);

async function parseResponse(response) {
  const text = await response.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { message: text }; }
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${data.message || text || response.statusText}`);
  return data;
}

async function main() {
  if (typeof fetch !== 'function' || typeof FormData !== 'function' || typeof Blob !== 'function') {
    throw new Error('This helper requires Node.js 18 or newer.');
  }
  if (!token) throw new Error('Set ARTIFY_TOKEN to a valid CREATOR JWT.');
  if (!filePathArg) throw new Error('Usage: node scripts/upload-chunked.js <filePath> <title> <price> <category> [description]');
  const filePath = path.resolve(filePathArg);
  const stat = await fs.promises.stat(filePath);
  if (!stat.isFile()) throw new Error('The supplied path is not a file.');
  if (stat.size < 1 || stat.size > 100 * 1024 * 1024) throw new Error('File must be between 1 byte and 100 MiB.');
  if (!['3D Model', 'Digital Painting'].includes(category)) throw new Error('Category must be "3D Model" or "Digital Painting".');
  const numericPrice = Number(priceArg);
  if (!Number.isFinite(numericPrice) || numericPrice < 0) throw new Error('Price must be a non-negative number.');

  const headers = { Authorization: `Bearer ${token}` };
  const init = await parseResponse(await fetch(`${BASE_URL}/api/assets/chunks/init`, {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, description, price: numericPrice, category, royaltyPercent: 85, originalName: path.basename(filePath), fileSize: stat.size })
  }));
  const chunkSize = init.chunkSize;
  const handle = await fs.promises.open(filePath, 'r');
  try {
    for (let index = 0; index < init.totalChunks; index++) {
      const start = index * chunkSize;
      const wanted = Math.min(chunkSize, stat.size - start);
      const buffer = Buffer.allocUnsafe(wanted);
      const { bytesRead } = await handle.read(buffer, 0, wanted, start);
      if (bytesRead !== wanted) throw new Error(`Could only read ${bytesRead} bytes for chunk ${index}.`);
      const form = new FormData();
      form.append('chunk', new Blob([buffer.subarray(0, bytesRead)]), `${path.basename(filePath)}.part-${index}`);
      const chunk = await parseResponse(await fetch(`${BASE_URL}/api/assets/chunks/${init.uploadId}/${index}`, { method: 'POST', headers, body: form }));
      console.log(`Uploaded chunk ${index + 1}/${init.totalChunks} (${chunk.size} bytes)`);
    }
  } catch (error) {
    await fetch(`${BASE_URL}/api/assets/chunks/${init.uploadId}`, { method: 'DELETE', headers }).catch(() => {});
    throw error;
  } finally {
    await handle.close();
  }

  const completed = await parseResponse(await fetch(`${BASE_URL}/api/assets/chunks/${init.uploadId}/complete`, { method: 'POST', headers }));
  console.log(JSON.stringify(completed, null, 2));
}

main().catch(error => { console.error(`Chunked upload failed: ${error.message}`); process.exitCode = 1; });
