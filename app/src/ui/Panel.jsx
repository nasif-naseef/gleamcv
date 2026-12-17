import { SHEET_NAMES } from "./sheet";

// The left panel (a sheet on a phone). It holds one view at a time; the
// footer is filled by that view through ViewFrame. The handle is only there
// on a phone: drag it, or use the arrow keys, to pick one of three heights.
export default function Panel({ sheet, scroll, setFoot, notices, children }) {
  return (
    <main className="panel glass" id="panel" aria-label="Editor" ref={sheet.follow} data-stop={sheet.phone ? sheet.stop : undefined}>
      <button
        type="button"
        className="grab"
        role="slider"
        aria-label="How tall the panel is"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={2}
        aria-valuenow={2 - sheet.stop}
        aria-valuetext={SHEET_NAMES[sheet.stop]}
        {...sheet.handle}
      />
      {notices}
      <div className="panel-scroll" ref={scroll}>
        {children}
      </div>
      <div className="panel-foot" ref={setFoot} />
    </main>
  );
}
