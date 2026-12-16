import { createContext, useContext } from "react";

export const AppContext = createContext(null);

// Everything a view needs, from one place. See ui/README.md for the full list.
export function useApp() {
  const app = useContext(AppContext);
  if (!app) throw new Error("useApp() must be used inside <AppProvider>.");
  return app;
}
