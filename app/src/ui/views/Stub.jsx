import { useApp } from "../context";
import { Notice } from "../controls";
import ViewFrame from "../ViewFrame";
import WriteFrame from "./WriteFrame";

// A screen whose real content is built by a later package. It has the right
// name, the right heading and a way back, so the frame around it can be
// checked now. Replace the file's body with the real screen; keep the name.
export function Stub({ title, section }) {
  const app = useApp();
  const body = <Notice>This screen is not built yet.</Notice>;
  if (section) return <WriteFrame section={section}>{body}</WriteFrame>;
  return (
    <ViewFrame title={title} dock={false} next={{ label: "Back to writing", onClick: () => app.go("write") }}>
      {body}
    </ViewFrame>
  );
}
