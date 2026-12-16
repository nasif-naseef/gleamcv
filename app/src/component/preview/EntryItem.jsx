import { Icon } from "../icons";
import { renderInline, safeHref } from "../../resume/inline";
import { bulletLines } from "../../resume/bullets";
import Typed from "./Typed";

// One resume entry: title (+ optional link), dates, organisation, meta line, description.
// With `bullets`, each line of the description becomes a bullet point.
// Typed text goes through <Typed>, so on a right-to-left page each piece takes
// its own direction (an English line keeps its full stop at its end).
function EntryItem({ className, title, link, from, to, org, metaLabel, meta, desc, bullets = false }) {
  const dates = [from, to].filter(Boolean).join(" – ");
  const lines = bullets ? bulletLines(desc) : [];
  // Nothing but a description: a note. The new templates set it apart from the entry above (base.css).
  const bare = !title && !org && !dates && !meta && !(link && safeHref(link));
  return (
    <article className={[className, bare && "r-bare"].filter(Boolean).join(" ") || undefined}>
      <div className="r-item-head">
        {(title || (link && safeHref(link))) && (
          <h3 className="r-item-title">
            <Typed>{title}</Typed>
            {link && safeHref(link) && (
              <a className="r-link" href={safeHref(link)} target="_blank" rel="noreferrer" aria-label={`${title} link`}>
                <Icon name="link" />
              </a>
            )}
          </h3>
        )}
        {dates && <span className="r-dates">{dates}</span>}
      </div>
      {org && (
        <p className="r-org">
          <Typed>{org}</Typed>
        </p>
      )}
      {meta && (
        <p className="r-meta">
          {metaLabel}{" "}
          <span>
            <Typed>{meta}</Typed>
          </span>
        </p>
      )}
      {bullets
        ? lines.length > 0 && (
            <ul className="r-bullets">
              {lines.map((line, i) => (
                <li key={i}>
                  <span className="r-bm" aria-hidden="true">•</span>
                  <Typed>{renderInline(line)}</Typed>
                </li>
              ))}
            </ul>
          )
        : desc && (
            <p className="r-desc">
              <Typed>{renderInline(desc)}</Typed>
            </p>
          )}
    </article>
  );
}

export default EntryItem;
