// A titled block in the resume. Renders nothing when it has no content.
function PreviewSection({ title, show = true, newPage = false, children }) {
  if (!show) return null;
  return (
    <section className={newPage ? "r-section r-new-page" : "r-section"}>
      <h2 className="r-heading">{title}</h2>
      <div className="r-content">{children}</div>
    </section>
  );
}

export default PreviewSection;
