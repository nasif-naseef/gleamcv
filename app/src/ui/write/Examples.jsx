// "Need an idea?": two example answers to read. They are not buttons and nothing inserts them:
// copying someone else's sentence is not writing your own.
export default function Examples({ examples, label = "Need an idea?" }) {
  if (!examples?.length) return null;
  return (
    <details className="examples">
      <summary>{label}</summary>
      <p className="examples-note">Two examples from other people. Read them, then write your own.</p>
      <ul>
        {examples.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </details>
  );
}
