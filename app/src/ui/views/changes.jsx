import { useApp } from "../context";
import { Button, Notice } from "../controls";
import OwnChanges, { useOwnChanges } from "../finish/OwnChanges";
import ViewFrame from "../ViewFrame";

// Your changes: the person's own edits to this resume, newest first, each with Undo, whether or not an
// AI change is waiting. Opened from the save status in the top bar; the review screen gives way to it
// when there is nothing left to review. The list keeps what the change log keeps (a reload too).
export default function View() {
  const app = useApp();
  const { review } = app;
  const own = useOwnChanges();
  const waiting = review.count;
  return (
    <ViewFrame
      title="Your changes"
      lede={own.length ? "Newest first, kept when the page reloads. Undo takes back that one change." : undefined}
      dock={false}
      sheet="full"
      className="review-view"
      next={{ label: "Back to my resume", onClick: () => app.go("write") }}
    >
      {waiting > 0 && (
        <Notice
          tone="info"
          action={
            <Button variant="line" onClick={() => app.go("review")}>
              Review them
            </Button>
          }
        >
          {waiting === 1 ? "Your AI made 1 change that is waiting for you." : `Your AI made ${waiting} changes that are waiting for you.`}
        </Notice>
      )}
      {own.length > 0 ? (
        <OwnChanges items={own} />
      ) : (
        review.panel.ready && <Notice tone="info">No changes yet. Each change you make to this resume will be listed here, with Undo.</Notice>
      )}
    </ViewFrame>
  );
}
