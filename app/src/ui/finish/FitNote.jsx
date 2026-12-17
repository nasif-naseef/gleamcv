import { useApp } from "../context";
import { useFit } from "./useFit";

// The page count beside the panel's main button: "Fits one page", or "Two lines over. Fit to one
// page?" with the button that does it (and, after, one that takes it back). Nothing changes
// until the person presses it.
export default function FitNote({ measure }) {
  const app = useApp();
  const fit = useFit(app, measure ? { measure } : undefined);
  return (
    <span className="fit-note" data-state={fit.state}>
      <span role="status" className="fit-say">
        {fit.undo && fit.state === "fits" ? "Fits one page now." : fit.say}
      </span>
      {fit.state === "over" && (
        <button type="button" className="text-btn fit-do" onClick={fit.fit}>
          Fit it
        </button>
      )}
      {fit.undo && (
        <button type="button" className="text-btn fit-undo" onClick={fit.undo}>
          Undo
        </button>
      )}
    </span>
  );
}
