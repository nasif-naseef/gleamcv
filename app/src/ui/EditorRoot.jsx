import "../fonts/mona.css";
import AppProvider from "./AppProvider";
import Shell from "./Shell";

// The editor: everything the person writes in, and the page beside it.
export default function EditorRoot({ initial, blocked }) {
  return (
    <AppProvider initial={initial} blocked={blocked}>
      <Shell />
    </AppProvider>
  );
}
