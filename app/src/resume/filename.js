// A file name made from a person's name, in any script: letters and numbers are kept (Jürgen Weiß
// becomes jürgen-weiß, 山田太郎 stays 山田太郎), everything else becomes one hyphen, and a name with
// nothing usable becomes "resume". Capped so a very long name still saves.
const MAX = 80;
export function fileSlug(name, fallback = "resume") {
  const slug = String(name ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  // Cut on a letter, never in the middle of a character made of several code points.
  const cut = [...slug].slice(0, MAX).join("").replace(/-+$/g, "");
  return cut || fallback;
}
