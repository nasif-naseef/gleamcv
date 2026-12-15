import { createContext, useContext } from "react";

// The places an agent changed that are still to review ("info.name",
// "experience.0.expdesc"; see changedPlaces in resume/review.js), so editor
// fields can mark themselves. Empty when there is nothing to review.
export const ReviewContext = createContext(new Set());
export const useChanged = () => useContext(ReviewContext);
