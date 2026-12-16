import { problems } from "./errors.js";

// Unpacks deflate data with the browser's own decompressor, stopping the moment
// the output passes `limit` bytes (a small file can unpack to gigabytes).
// format: "deflate-raw" for zip entries, "deflate" for zlib (PDF streams).
export async function inflate(bytes, limit, format = "deflate-raw") {
  const stream = new DecompressionStream(format);
  const writer = stream.writable.getWriter();
  writer.write(bytes).then(() => writer.close()).catch(() => {});
  const reader = stream.readable.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) {
        await reader.cancel().catch(() => {});
        throw problems.tooComplex();
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error?.name === "ImportError") throw error;
    throw problems.damaged();
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}
