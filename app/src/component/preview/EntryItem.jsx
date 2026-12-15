import { Icon } from "../icons";
import { renderInline, safeHref } from "../../resume/inline";

// One resume entry: title (+ optional link), dates, organisation, meta line, description.
// With `bullets`, each line of the description becomes a bullet point.
function EntryItem({ className, title, link, from, to, org, metaLabel, meta, desc, bullets = false }) {
  const dates = [from, to].filter(Boolean).join(" – ");
  const lines = bullets ? desc.split("\n").map((l) => l.replace(/^\s*(?:[-•]\s*|\*\s+)/, "").trim()).filter(Boolean) : [];
  return (
    <article className={className}>
      <div className="r-item-head">
        <h3 className="r-item-title">
          {title}
          {link && safeHref(link) && (
            <a className="r-link" href={safeHref(link)} target="_blank" rel="noreferrer" aria-label={`${title} link`}>
              <Icon name="link" />
            </a>
          )}
        </h3>
        {dates && <span className="r-dates">{dates}</span>}
      </div>
      {org && <p className="r-org">{org}</p>}
      {meta && (
        <p className="r-meta">
          {metaLabel} <span>{meta}</span>
        </p>
      )}
      {bullets
        ? lines.length > 0 && (
            <ul className="r-bullets">
              {lines.map((line, i) => (
                <li key={i}>
                  <span className="r-bm" aria-hidden="true">•</span>
                  {renderInline(line)}
                </li>
              ))}
            </ul>
          )
        : desc && <p className="r-desc">{renderInline(desc)}</p>}
    </article>
  );
}

export default EntryItem;
