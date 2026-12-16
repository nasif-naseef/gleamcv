import { findDates } from "./dates.js";
import { looksLikeLocation } from "./words.js";

// Contact details: an email, a phone number, web addresses, a place. Each is
// read from one piece of a line (a line like "a@b.com | +44 20 7946 0000 | London" is three pieces).
const EMAIL = /[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.\p{L}{2,}/u;
const LINKEDIN = /(?:https?:\/\/)?(?:[\w-]+\.)?linkedin\.com\/[^\s,;)]+/i;
const GITHUB = /(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s,;)]+/i;
const WEB = /(?:https?:\/\/|www\.)[^\s,;)]+|(?:^|\s)[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|io|dev|me|co|uk|de|fr|es|it|nl|pt|eu|ch|at|app|page|site|xyz|info|design|tech|ca|au|se|no|dk|pl|br)(?:\/[^\s,;)]*)?(?=$|[\s,;)])/i;
const LABEL = /^\s*(?:e-?mail|email|mail|correo(?: electrónico)?|courriel|tel(?:efon|éfono|efone|éphone|efoon)?|phone|mobile|mob|handy|cell|portable|móvil|movil|telemóvel|cellulare|web(?:site)?|site(?: web)?|homepage|website|linkedin|github|portfolio|adresse|address|dirección|endereço|adres|indirizzo|location|ort|lieu|ubicación|localização|locatie|sede)\s*[:.]?\s+/i;
const AFTER_LABEL = /\s*\((?:linkedin|personal|portfolio|company|blog|website|other|github|twitter|rss)\)\s*/gi;
const NOISE = /^(?:cv|c\.v\.|curriculum vitae|curriculum|resume|résumé|lebenslauf|currículo|curriculo|curriculum vitæ|bewerbung)$/i;

export const isNoise = (text) => NOISE.test(text.trim().replace(/[^\p{L}. ]/gu, ""));

const leftover = (text, matched) => text.replace(matched, "").replace(AFTER_LABEL, " ").replace(LABEL, "").replace(/[^\p{L}\p{N}]+/gu, "");

// { field, value } when the piece is one contact detail; else null.
export function classify(piece) {
  const t = piece.trim();
  if (!t) return null;
  const bare = t.replace(LABEL, "");
  const email = EMAIL.exec(bare);
  if (email && !leftover(bare, email[0])) return { field: "email", value: email[0] };
  const linkedin = LINKEDIN.exec(bare);
  if (linkedin && !leftover(bare, linkedin[0])) return { field: "linkedin", value: linkedin[0].replace(/[.,]$/, "") };
  const github = GITHUB.exec(bare);
  if (github && !leftover(bare, github[0])) return { field: "github", value: github[0].replace(/[.,]$/, "") };
  const web = WEB.exec(bare);
  if (web) {
    const value = web[0].trim();
    if (!leftover(bare, value) && !EMAIL.test(bare)) return { field: "portfolio", value: value.replace(/[.,]$/, "") };
  }
  const digits = bare.replace(/\D/g, "");
  if (/^[+(\d][\d\s().\/-]{5,}\d$/.test(bare) && digits.length >= 7 && digits.length <= 15) {
    // Two years in a row ("2019 - 2021") are not a phone number.
    const dates = findDates(bare);
    if (!dates || /^\+/.test(bare) || /\(/.test(bare)) return { field: "contact", value: bare };
  }
  return null;
}

const CONTACTISH = /@|linkedin|github|https?:|www\.|\+\d|\(\d{3}\)/i;
export function pieces(line) {
  let out = line.parts.slice();
  if (out.some((p) => CONTACTISH.test(p) || classify(p))) out = out.flatMap((p) => p.split(/\s*[|·•●]\s*|\s{2,}|\s+[–—-]\s+/).filter(Boolean)).flatMap(explode);
  return out.map((p) => p.trim()).filter(Boolean);
}

// Several details run together in one piece ("Title a@b.com +34 91 555 01 23 Valencia, España"): cut around the
// email and the phone number, keeping every word.
const PHONE_IN = /(?:\+|\()?\d[\d\s().\/-]{6,}\d/;
const TRAILING_LINK = /^(.*?\S)\s+((?:https?:\/\/|www\.)\S+|(?:[a-z0-9-]+\.)?(?:github|linkedin)\.com\/\S+)$/i;
function explode(piece) {
  const link = TRAILING_LINK.exec(piece);
  if (link) return [link[1], link[2]];
  const email = EMAIL.exec(piece);
  if (!email || piece.trim() === email[0]) return [piece];
  const parts = [piece.slice(0, email.index), email[0], piece.slice(email.index + email[0].length)].flatMap((p) => {
    const phone = PHONE_IN.exec(p);
    const digits = phone ? phone[0].replace(/\D/g, "").length : 0;
    if (!phone || digits < 7 || digits > 15 || findDates(phone[0])) return [p];
    return [p.slice(0, phone.index), phone[0], p.slice(phone.index + phone[0].length)];
  });
  return parts.map((p) => p.trim()).filter(Boolean);
}

export const looksLikeAddress = (text) =>
  looksLikeLocation(text) || (/\d/.test(text) && /,/.test(text) && text.split(",").length >= 2 && !classify(text) && !findDates(text) && text.length < 90);
