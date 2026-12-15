import { useRef, useState } from "react";
import Field from "./Field";
import SectionHead from "./SectionHead";
import { useChanged } from "../review/ReviewContext";
import { Icon } from "../icons";

const BASICS = [
  { key: "name", label: "Name", placeholder: "Jane Doe", autoComplete: "name" },
  {
    key: "subtitle",
    label: "Headline",
    placeholder: "Software Engineer",
    autoComplete: "organization-title",
  },
  {
    key: "userdesc",
    label: "Summary",
    placeholder:
      "Two or three sentences about you and what you're looking for.",
    multiline: true,
    wordTarget: [30, 80],
  },
];

const CONTACT = [
  {
    key: "email",
    label: "Email",
    placeholder: "jane@example.com",
    type: "email",
    autoComplete: "email",
  },
  {
    key: "contact",
    label: "Phone",
    placeholder: "+1 555 0100",
    type: "tel",
    autoComplete: "tel",
  },
  {
    key: "address",
    label: "Location",
    placeholder: "City, Country",
    autoComplete: "address-level2",
  },
  {
    key: "github",
    label: "GitHub",
    placeholder: "https://github.com/you",
    type: "url",
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    placeholder: "https://linkedin.com/in/you",
    type: "url",
  },
  {
    key: "portfolio",
    label: "Website",
    placeholder: "https://you.dev",
    type: "url",
  },
];

const PHOTO_SIZE = 400; // px; the resume shows it at 84px, so this is ample for print

// Phone photos are several MB, far too big for localStorage. Crop to a centred
// square and re-encode as a small JPEG (typically 20-60 KB) before storing.
async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const size = Math.min(PHOTO_SIZE, side);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // transparent PNGs would turn black as JPEG
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(
      img,
      (img.naturalWidth - side) / 2,
      (img.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      size,
      size,
    );
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function InfoEditor({ info, onChange, number }) {
  const changed = useChanged();
  const fileRef = useRef(null);
  const [photoError, setPhotoError] = useState("");
  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      onChange("photourl", await shrinkPhoto(file));
      setPhotoError("");
    } catch {
      setPhotoError(
        "That file couldn't be read as an image. Try a JPEG or PNG.",
      );
    }
  };
  const fields = (list) =>
    list.map(({ key, ...f }) => (
      <Field
        key={key}
        {...f}
        value={info[key]}
        changed={changed.has(`info.${key}`)}
        onChange={(v) => onChange(key, v)}
      />
    ));

  return (
    <>
      <SectionHead
        title="Profile"
        hint="The basics at the top of your resume."
        number={number}
      />

      <div className="photo-field">
        <div className="avatar" aria-hidden="true">
          {info.photourl ? (
            <img src={info.photourl} alt="" />
          ) : (
            <Icon name="user" />
          )}
        </div>
        <div className="photo-body">
          <div className="photo-actions">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="visually-hidden"
              aria-label="Photo"
              tabIndex={-1}
              onChange={onPhoto}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => fileRef.current?.click()}
            >
              {info.photourl ? "Change photo" : "Upload photo"}
            </button>
            {info.photourl && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onChange("photourl", "")}
              >
                Remove
              </button>
            )}
          </div>
          <p className="photo-note">
            Optional. Cropped to a square and shrunk before it is saved.
          </p>
        </div>
      </div>
      {photoError && (
        <p className="field-error" role="alert">
          {photoError}
        </p>
      )}

      <h3 className="group-title">About you</h3>
      <div className="cells">{fields(BASICS)}</div>

      <h3 className="group-title">Contact & links</h3>
      <div className="cells cells-2">{fields(CONTACT)}</div>
    </>
  );
}

export default InfoEditor;
