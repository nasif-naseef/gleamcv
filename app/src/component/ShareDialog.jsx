import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./icons";
import { SHARE_SAFE_LENGTH, encodeShare, shareLink } from "../resume/share";

// The most a QR code holds (version 40, low error correction, bytes).
export const QR_MAX = 2953;

const download = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};

// Share the open resume by link. The resume is packed into the link's #
// fragment, which browsers never send to a server, so nothing is uploaded.
function ShareDialog({ resume, name, onClose, base = window.location.href }) {
  const id = useId();
  const dialogRef = useRef(null);
  const [photo, setPhoto] = useState(false);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState(null); // { svg, png }
  const hasPhoto = Boolean(resume.info.photourl);

  useEffect(() => {
    const d = dialogRef.current;
    if (d?.showModal && !d.open) d.showModal();
    else d?.setAttribute("open", "");
  }, []);

  useEffect(() => {
    let live = true;
    setCopied(false);
    setQr(null);
    encodeShare({ resume, name }, { photo }).then(
      (payload) => live && (setLink(shareLink(base, payload)), setError("")),
      (e) => live && setError(e.message)
    );
    return () => {
      live = false;
    };
  }, [resume, name, photo, base]);

  const tooLong = link.length > SHARE_SAFE_LENGTH;
  const fitsQr = link && !tooLong && link.length <= QR_MAX;

  useEffect(() => {
    if (!fitsQr) return;
    let live = true;
    // Loaded only when someone shares, so the editor doesn't carry it.
    import("qrcode")
      .then(async ({ default: QRCode }) => {
        const opts = { errorCorrectionLevel: "L", margin: 2 };
        const [svg, png] = await Promise.all([QRCode.toString(link, { ...opts, type: "svg" }), QRCode.toDataURL(link, { ...opts, width: 512 })]);
        if (live) setQr({ svg, png });
      })
      .catch(() => live && setQr({ failed: true }));
    return () => {
      live = false;
    };
  }, [link, fitsQr]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      document.getElementById(`${id}-link`)?.select();
    }
  };
  const close = () => {
    dialogRef.current?.close?.();
    onClose();
  };
  const file = (resume.info.name.trim() || "resume").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "resume";

  return (
    <dialog ref={dialogRef} className="share-dialog" aria-labelledby={`${id}-title`} onCancel={(e) => (e.preventDefault(), close())}>
      <h2 id={`${id}-title`} className="group-title">Share by link</h2>
      <p className="share-warning" role="note">
        <Icon name="alert" />
        Anyone with this link can read the whole resume. It isn't uploaded anywhere: the resume is packed into the link itself, so long resumes make long links.
      </p>
      {hasPhoto && (
        <label className="check-row">
          <input type="checkbox" checked={photo} onChange={(e) => setPhoto(e.target.checked)} />
          Include the photo (makes the link much longer)
        </label>
      )}
      {error && <p className="field-error" role="alert">{error}</p>}
      {link && !tooLong && (
        <>
          <label className="field-label" htmlFor={`${id}-link`}>
            Link
          </label>
          <textarea id={`${id}-link`} className="input share-link" readOnly rows={3} value={link} onFocus={(e) => e.target.select()} />
          <p className="arrange-note" aria-live="polite">
            {link.length.toLocaleString("en")} characters.
          </p>
          <div className="resume-actions resume-actions-2">
            <button type="button" className="btn btn-primary" onClick={copy}>
              <Icon name={copied ? "check" : "copy"} />
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        </>
      )}
      {tooLong && (
        <p className="field-error" role="alert">
          This link would be {link.length.toLocaleString("en")} characters, longer than the {SHARE_SAFE_LENGTH.toLocaleString("en")} that chat apps and mail
          reliably keep. {photo ? "Share it without the photo, or save a file instead." : "Shorten the resume, or save a file instead."}
        </p>
      )}
      {link && !tooLong && !fitsQr && <p className="arrange-note">Too long for a QR code; share the link instead.</p>}
      {qr && !qr.failed && (
        <figure className="share-qr">
          <img src={qr.png} alt="QR code of the share link" width={192} height={192} />
          <figcaption className="resume-actions resume-actions-2">
            <button type="button" className="btn btn-secondary" onClick={() => fetch(qr.png).then((r) => r.blob()).then((b) => download(b, `${file}-qr.png`))}>
              <Icon name="download" />
              PNG
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => download(new Blob([qr.svg], { type: "image/svg+xml" }), `${file}-qr.svg`)}>
              <Icon name="download" />
              SVG
            </button>
          </figcaption>
        </figure>
      )}
      {qr?.failed && <p className="arrange-note">The QR code couldn't be made; the link still works.</p>}
      <div className="share-close">
        <button type="button" className="btn btn-secondary" onClick={close}>
          Close
        </button>
      </div>
    </dialog>
  );
}

export default ShareDialog;
