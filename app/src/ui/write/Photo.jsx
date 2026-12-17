import { useId, useRef, useState } from "react";
import { Button, Switch } from "../controls";
import { Icon } from "../icons";
import { shrinkPhoto } from "./photo";
import { photoNote } from "./photoNote";

// The photo: optional, with a note on when to leave it off (photoNote.js). The file is read on this
// device and shrunk before it is kept.
export default function Photo({ value, onChange, shown = true, onShown }) {
  const input = useRef(null);
  const id = useId();
  const [error, setError] = useState("");
  const note = photoNote();

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      onChange(await shrinkPhoto(file));
      setError("");
    } catch {
      setError("That file could not be read as a picture. Try a JPEG or PNG.");
    }
  };

  return (
    <div className="photo" role="group" aria-labelledby={`${id}-l`}>
      <span className="field-label" id={`${id}-l`}>
        Photo, if you want one
      </span>
      <div className="photo-row">
        <div className="photo-face" aria-hidden="true">
          {value ? <img src={value} alt="" /> : <Icon name="user" size={26} />}
        </div>
        <div className="photo-actions">
          <input ref={input} type="file" accept="image/*" className="visually-hidden" aria-label="Choose a photo file" tabIndex={-1} onChange={pick} />
          <Button variant="line" onClick={() => input.current?.click()}>
            {value ? "Change photo" : "Add a photo"}
          </Button>
          {value && (
            <Button variant="quiet" onClick={() => onChange("")}>
              Remove photo
            </Button>
          )}
        </div>
      </div>
      {value && onShown && <Switch label="Show photo" hint={shown ? undefined : "Hidden on the page and in the PDF. Your photo is kept."} checked={shown} onChange={onShown} />}
      <p className="field-hint" id={`${id}-h`}>
        {note.when} {note.how}
      </p>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
