// The read-only page a share link opens. For now it is the earlier look, with
// its own styles, which load only here (they would clash with the editor's).
// The landing-page package replaces it with a page in the new look.
import "../fonts/fonts.css";
import "../styles/app.css";
import SharedView from "../component/SharedView";

export default SharedView;
