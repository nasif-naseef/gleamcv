import { useEffect } from "react";
import { useApp } from "../context";
import { ChoiceCard, Choices, Divider } from "../controls";
import { withAudience } from "../../resume/styles";
import ViewFrame from "../ViewFrame";

// "What is this resume for?" Asked once. The answer sets the resume's mode (section order, the
// hints, the template we suggest, the example text on the page). Hovering or focusing a choice
// shows its template on the page, with that audience's example, before anyone commits. The
// answer can be changed later from More. The top bar shows only light or dark here (Bars.jsx).
export default function View() {
  const app = useApp();
  const { audience, setPeek } = app;

  // Leaving the screen, by any route, puts the page back.
  useEffect(() => () => setPeek(null), [setPeek]);

  const show = (mode) => setPeek(withAudience(app.resume, mode));
  const choose = (mode) => {
    setPeek(null);
    audience.choose(mode);
    app.go("write/about");
  };

  return (
    <ViewFrame title="What is this resume for?" note="You can change this any time." dock={false} sheet="full">
      <Choices label="What this resume is for">
        {audience.choices.map((choice) => (
          <ChoiceCard
            key={choice.id}
            title={choice.title}
            text={choice.text}
            onPointerEnter={(e) => e.pointerType === "mouse" && show(choice.mode)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setPeek(null)}
            onFocus={() => show(choice.mode)}
            onBlur={() => setPeek(null)}
            onClick={() => choose(choice.mode)}
          />
        ))}
      </Choices>
      <Divider>or</Divider>
      <Choices>
        <ChoiceCard title="Bring in an old resume" text="PDF, Word or LinkedIn. It stays on this device." onClick={() => app.go("import")} />
      </Choices>
    </ViewFrame>
  );
}
