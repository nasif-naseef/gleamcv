// The name, with its last word in its own span so a template can set the
// surname apart (Accent prints the given names light and the surname bold).
// The text is unchanged: "Maya Okafor" reads the same to a parser.
function NameText({ name }) {
  const trimmed = name.trim();
  const cut = trimmed.lastIndexOf(" ");
  if (cut < 0) return trimmed;
  return (
    <>
      {trimmed.slice(0, cut + 1)}
      <span className="r-name-last">{trimmed.slice(cut + 1)}</span>
    </>
  );
}

export default NameText;
