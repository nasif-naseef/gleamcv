// A line as the readers hand it over, for the recognisers' tests.
export const line = (text, o = {}) => ({
  text,
  parts: [text],
  page: 1,
  col: 0,
  x: 50,
  x2: 300,
  y: 0,
  size: 10,
  bullet: false,
  style: null,
  right: 500,
  logical: true,
  gap: 1,
  ...o,
});
