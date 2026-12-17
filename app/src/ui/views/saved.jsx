import { useEffect, useRef } from "react";
import { useApp } from "../context";
import { Button, ChoiceCard, Choices, Notice } from "../controls";
import ViewFrame from "../ViewFrame";

// After the browser's print dialog: what is worth doing next. We cannot see whether the person
// saved or closed the dialog, so this says so plainly and offers to print again.
export default function View() {
  const app = useApp();
  const { safety } = app;
  const bumped = useRef(false);
  // The logo's lit bar steps out and back once, as it does after any save.
  useEffect(() => {
    if (bumped.current) return;
    bumped.current = true;
    app.bumpSaved?.();
  }, [app]);

  return (
    <ViewFrame title="Nice. What next?" lede="If the PDF saved, these are worth doing while this is fresh." dock={false} sheet="half" className="saved-view" next={{ label: "Back to my resume", icon: "next", onClick: () => app.go("write") }} note={<Button variant="quiet" onClick={() => app.print()}>Save the PDF again</Button>}>
      <Choices label="What next">
        <ChoiceCard title="Write a cover letter" text="It uses your name and contacts from this resume." onClick={() => app.go("letter")} />
        <ChoiceCard title="Keep a list of where you apply" text="Companies, dates, interviews and follow-ups." onClick={() => app.go("jobs")} />
        <ChoiceCard
          title="Save a backup"
          text={safety.backupLine}
          onClick={() => {
            safety.backupNow();
            app.toast("Backup saved to your downloads.");
          }}
        />
        <ChoiceCard title="Get a link to share" text="Anyone with the link can read it. It is never uploaded." onClick={() => app.go("share")} />
      </Choices>
      {!app.empty && safety.lastBackup === null && <Notice tone="info" title="This browser holds your only copy">A backup file is the one thing that survives clearing the browser's data.</Notice>}
    </ViewFrame>
  );
}
