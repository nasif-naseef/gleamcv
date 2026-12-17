import { useEffect, useId, useState } from "react";
import { useApp } from "../context";
import { Button, Notice, Subheading, Switch } from "../controls";
import { downloadBlob } from "../finish/download";
import { fileSlug } from "../../resume/filename";
import { SHARE_SAFE_LENGTH, encodeShare, shareLink } from "../../resume/share";
import ViewFrame from "../ViewFrame";
import "../finish/connect.css";

// A link that holds the whole resume. It sits after the # of the address, which the browser never
// sends anywhere, so nothing is uploaded. The photo is left out unless asked for.
export default function View() {
  const app = useApp();
  const { resume } = app;
  const id = useId();
  const [photo, setPhoto] = useState(false);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [qr, setQr] = useState(null);
  const hasPhoto = Boolean(resume.info.photourl);
  const base = window.location.href;

  useEffect(() => {
    let on = true;
    setCopied("");
    setQr(null);
    encodeShare({ resume, name: app.name }, { photo }).then(
      (payload) => on && (setLink(shareLink(base, payload)), setError("")),
      (e) => on && setError(e.message)
    );
    return () => {
      on = false;
    };
  }, [resume, app.name, photo, base]);

  const tooLong = link.length > SHARE_SAFE_LENGTH;
  useEffect(() => {
    if (!link || tooLong) return;
    let on = true;
    // Loaded only when someone shares, so the editor does not carry it.
    import("../finish/qr")
      .then(async ({ DENSE, qrCard, qrCode, qrSvg, svgUrl }) => {
        const modules = await qrCode(link);
        const svg = qrSvg(modules);
        const made = { svg, picture: svgUrl(svg), dense: modules.size > DENSE };
        // The card needs a canvas; without one the plain code is still there.
        const card = await qrCard({ svg, name: resume.info.name.trim(), role: resume.info.subtitle.trim() }).catch(() => null);
        if (on) setQr({ ...made, card });
      })
      .catch((e) => on && setQr({ failed: /too big|amount of data/i.test(e?.message) ? "long" : "other" }));
    return () => {
      on = false;
    };
  }, [link, tooLong, resume.info.name, resume.info.subtitle]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied("Copied.");
    } catch {
      document.getElementById(`${id}-link`)?.select();
      setCopied("Select the link and copy it.");
    }
  };
  const file = fileSlug(resume.info.name);

  return (
    <ViewFrame title="Share as a link" lede="Anyone with the link can read this resume. Nothing is uploaded: the resume is inside the link itself. Hidden sections and the cover letter are left out." dock={false} sheet="full" className="share-view" next={{ label: "Back to my resume", onClick: () => app.go("write") }}>
      {hasPhoto && <Switch label="Include my photo" hint="Off unless you turn it on. A photo makes the link much longer." checked={photo} onChange={setPhoto} />}
      {error && (
        <Notice tone="error" live>
          {error}
        </Notice>
      )}
      {tooLong && (
        <Notice tone="warn" live>
          This link would be {link.length.toLocaleString("en")} characters. Chat apps and mail often cut links longer than {SHARE_SAFE_LENGTH.toLocaleString("en")}. {photo ? "Turn the photo off, or save a file instead." : "Shorten the resume, or save a file instead."}
        </Notice>
      )}
      {link && !tooLong && (
        <>
          <label className="field-label" htmlFor={`${id}-link`}>
            Your link
          </label>
          <input id={`${id}-link`} className="input share-link" readOnly value={link} onFocus={(e) => e.target.select()} dir="ltr" />
          <p className="connect-text" aria-live="polite">
            {link.length.toLocaleString("en")} characters. {copied}
          </p>
          <div className="connect-actions">
            <Button variant="solid" icon={copied === "Copied." ? "check" : "copy"} onClick={copy}>
              {copied === "Copied." ? "Copied" : "Copy link"}
            </Button>
          </div>
        </>
      )}
      {qr && !qr.failed && (
        <>
          <Subheading>QR code</Subheading>
          <p className="connect-text">For a printed page, a badge or a slide. Scanning it opens this resume.</p>
          <figure className="share-qr">
            {qr.card ? (
              <img className="share-card" src={qr.card} alt={`A card with ${resume.info.name.trim() || "your name"} and a QR code that opens this resume`} width={1080} height={1400} />
            ) : (
              <img className="share-code" src={qr.picture} alt="QR code that opens this resume" width={280} height={280} />
            )}
            <figcaption className="connect-actions">
              {qr.card && (
                <Button variant="line" icon="save" onClick={() => fetch(qr.card).then((r) => r.blob()).then((b) => downloadBlob(b, `${file}-qr-card.png`))}>
                  Save the card
                </Button>
              )}
              <Button variant="line" icon="save" onClick={() => downloadBlob(new Blob([qr.svg], { type: "image/svg+xml" }), `${file}-qr.svg`)}>
                Save only the code
              </Button>
            </figcaption>
          </figure>
          {qr.dense && <p className="connect-text">This resume is long, so the squares are small. Print the code at least 5 cm wide and try it with your own phone first.</p>}
        </>
      )}
      {qr?.failed && <p className="connect-text">{qr.failed === "long" ? "This resume is too long for a QR code. Share the link instead." : "The QR code could not be made. The link still works."}</p>}
      <Subheading>Good to know</Subheading>
      <p className="connect-text">The link shows the resume as it is now. If you change it later, make a new link. If the resume is longer than a link can hold, the reader is told what was left out.</p>
    </ViewFrame>
  );
}
