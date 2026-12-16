import { useId } from "react";

// A labelled native select, styled like the other fields.
export default function Select({ label, value, onChange, children, className = "" }) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <select id={id} className={`input select ${className}`.trim()} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </div>
  );
}
