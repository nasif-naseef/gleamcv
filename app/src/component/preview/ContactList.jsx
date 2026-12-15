import { Icon } from "../icons";
import { safeHref } from "../../resume/inline";

const CONTACTS = [
  { key: "email", icon: "mail", href: (v) => `mailto:${v}` },
  { key: "contact", icon: "phone", href: (v) => `tel:${v.replace(/[^\d+]/g, "")}` },
  { key: "address", icon: "pin" },
  { key: "github", icon: "github", href: safeHref, external: true },
  { key: "linkedin", icon: "linkedin", href: safeHref, external: true },
  { key: "portfolio", icon: "globe", href: safeHref, external: true },
];

const pretty = (v) => v.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

// `lead` moves one contact (e.g. GitHub for developers) to the front.
function ContactList({ info, lead = null }) {
  const present = CONTACTS.filter((c) => info[c.key]).sort((a, b) => (b.key === lead) - (a.key === lead));
  if (present.length === 0) return null;
  return (
    <ul className="r-contacts">
      {present.map(({ key, icon, href, external }) => (
        <li key={key} className={key === lead ? "is-lead" : undefined}>
          <a href={href ? href(info[key]) : undefined} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
            <Icon name={icon} />
            {/* Emails, numbers and links read left to right even on a right-to-left page. */}
            <bdi dir={key === "address" ? "auto" : "ltr"}>{external ? pretty(info[key]) : info[key]}</bdi>
          </a>
        </li>
      ))}
    </ul>
  );
}

export default ContactList;
