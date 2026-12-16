import { createContext, useContext } from "react";

// What a view can ask of the frame around it (the panel): its footer, whether
// the section bar shows, how high the phone sheet sits. ViewFrame uses it; a
// view rarely needs it directly.
export const ChromeContext = createContext({
  foot: null,
  scrollTo: () => {},
  setDock: () => {},
  setSheet: () => {},
  raiseSheet: () => {},
});
export const useChrome = () => useContext(ChromeContext);
