// Comparing page thumbnails (see alike.mjs).

export const distance = (a, b) => {
  let sum = 0;
  for (let i = 0; i < a.data.length; i++) sum += Math.abs(a.data[i] - b.data[i]);
  return sum / a.data.length;
};

// Every pair, closest first: [{ a, b, score }].
export function closestPairs(thumbs) {
  const out = [];
  for (let i = 0; i < thumbs.length; i++) {
    for (let j = i + 1; j < thumbs.length; j++) out.push({ a: thumbs[i].id, b: thumbs[j].id, score: distance(thumbs[i], thumbs[j]) });
  }
  return out.sort((x, y) => x.score - y.score);
}
