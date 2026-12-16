import { LIMITS } from "./limits.js";
import { problems } from "./errors.js";
import { inflate } from "./inflate.js";

// A small zip reader on the browser's own decompressor, for Word files and
// LinkedIn's export. It reads the list at the end of the file, never extracts
// to disk, and never runs anything. Counts and sizes are capped, and the real
// unpacked size is measured while unpacking (the sizes a zip declares can lie).
const u16 = (b, at) => b[at] | (b[at + 1] << 8);
const u32 = (b, at) => (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0;

export function isZip(bytes) {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 3 || bytes[2] === 5) && (bytes[3] === 4 || bytes[3] === 6);
}

export function openZip(bytes) {
  const damaged = () => problems.damaged("zip file");
  // The end record sits in the last 64 KB.
  let end = -1;
  for (let at = bytes.length - 22; at >= Math.max(0, bytes.length - 22 - 65535); at--) {
    if (u32(bytes, at) === 0x06054b50) {
      end = at;
      break;
    }
  }
  if (end < 0) throw damaged();
  const count = u16(bytes, end + 10);
  const listAt = u32(bytes, end + 16);
  if (count === 0xffff || listAt === 0xffffffff) throw problems.tooComplex(); // zip64: far beyond a resume
  if (count > LIMITS.zipEntries) throw problems.tooComplex();
  const entries = new Map();
  const decoder = new TextDecoder("utf-8");
  let at = listAt;
  for (let i = 0; i < count; i++) {
    if (at + 46 > bytes.length || u32(bytes, at) !== 0x02014b50) throw damaged();
    const flags = u16(bytes, at + 8);
    const nameLength = u16(bytes, at + 28);
    const extraLength = u16(bytes, at + 30);
    const commentLength = u16(bytes, at + 32);
    if (at + 46 + nameLength > bytes.length) throw damaged();
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
    entries.set(name, {
      name,
      encrypted: (flags & 1) !== 0,
      method: u16(bytes, at + 10),
      size: u32(bytes, at + 20),
      unpacked: u32(bytes, at + 24),
      offset: u32(bytes, at + 42),
    });
    at += 46 + nameLength + extraLength + commentLength;
  }
  let budget = LIMITS.zipBytes;

  async function read(name, limit = LIMITS.zipEntryBytes) {
    const entry = entries.get(name);
    if (!entry) return null;
    if (entry.encrypted) throw problems.encrypted();
    const cap = Math.min(limit, budget);
    if (entry.unpacked > cap) throw problems.tooComplex();
    if (entry.offset + 30 > bytes.length || u32(bytes, entry.offset) !== 0x04034b50) throw damaged();
    const start = entry.offset + 30 + u16(bytes, entry.offset + 26) + u16(bytes, entry.offset + 28);
    if (start + entry.size > bytes.length) throw damaged();
    const packed = bytes.subarray(start, start + entry.size);
    let out;
    if (entry.method === 0) {
      if (packed.length > cap) throw problems.tooComplex();
      out = packed;
    } else if (entry.method === 8) out = await inflate(packed, cap, "deflate-raw");
    else throw damaged();
    budget -= out.length;
    return out;
  }
  const text = async (name, limit) => {
    const data = await read(name, limit);
    return data === null ? null : new TextDecoder("utf-8").decode(data);
  };
  return { names: [...entries.keys()], has: (name) => entries.has(name), read, text };
}
