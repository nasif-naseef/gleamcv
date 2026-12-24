// The payload of a share link in a page's address, read without the rest of share.js: every page load
// asks whether it is a share link (App.jsx, ui/start.js), and share.js loads only when one is opened or made.
// A QR code carries its payload as digits after #q= (see qrLink in share.js).
export const QR_PARAM = "q";
// The most digits a QR code can hold; a longer number is not one of ours.
export const QR_MAX_DIGITS = 7089;

export function toBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromDigits(digits) {
  if (!/^[0-9]+$/.test(digits) || digits.length > QR_MAX_DIGITS) return "";
  const hex = BigInt(digits).toString(16);
  const bytes = Uint8Array.from((hex.length % 2 ? `0${hex}` : hex).match(/../g), (h) => Number.parseInt(h, 16));
  return String.fromCharCode(bytes[0]) + toBase64Url(bytes.subarray(1));
}

// The payload in a location hash ("#r=...", or "#q=..." from a QR code), or null when it isn't a share link.
export function readShareHash(hash) {
  const match = /^#?([rq])=(.*)$/s.exec(typeof hash === "string" ? hash : "");
  if (!match) return null;
  return match[1] === QR_PARAM ? fromDigits(match[2]) : match[2];
}
