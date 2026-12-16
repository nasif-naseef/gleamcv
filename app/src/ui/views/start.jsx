import { useApp } from "../context";
import { ChoiceCard, Choices, Divider } from "../controls";
import ViewFrame from "../ViewFrame";

// "What is this resume for?" Asked once. The answer sets the resume's mode
// (section order, hints, the template we suggest). The writing-screens package
// builds the full screen (the template shows as you hover a choice); this is
// the working core, so the first visit can be walked through today.
export default function View() {
  const app = useApp();
  const { audience } = app;
  return (
    <ViewFrame title="What is this resume for?" note="You can change this any time." dock={false} sheet="full">
      <Choices label="What this resume is for">
        {audience.choices.map((choice) => (
          <ChoiceCard
            key={choice.id}
            title={choice.title}
            text={choice.text}
            onClick={() => {
              audience.choose(choice.mode);
              app.go("write/about");
            }}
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
