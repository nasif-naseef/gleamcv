import { memo, useId, useMemo, useState } from "react";
import ResumePreview from "./preview/ResumePreview";
import { NUDGES, applyCard, dealStyles, newSeed } from "../resume/seed";

const IdeaThumb = memo(function IdeaThumb({ resume, card }) {
  const shown = useMemo(() => applyCard(resume, card), [resume, card]);
  return (
    <span className="tpl-thumb" aria-hidden="true" inert>
      <span className="tpl-thumb-sheet">
        <ResumePreview resume={shown} />
      </span>
    </span>
  );
});

// Style ideas, dealt from a seed (seed.js): three looks to try, each a
// template with its own colours, font and spacing. "Deal again" gives three
// more that repeat none shown from this seed; the nudges steer the next hand.
// The seed is plain words, so the same ideas can be dealt again, or by an agent.
function StyleIdeas({ resume, onApply }) {
  const id = useId();
  const [seed, setSeed] = useState(() => newSeed());
  const [round, setRound] = useState(0);
  const [seen, setSeen] = useState([]);
  const [nudges, setNudges] = useState([]);
  const hand = useMemo(
    () => dealStyles({ seed, round, nudges, exclude: seen, mode: resume.mode }),
    // `seen` changes only with `round`, so the hand on screen stays put until then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed, round, nudges, resume.mode]
  );
  const again = (next = nudges) => {
    setSeen((s) => [...s, ...hand.cards.map((c) => c.code)]);
    setRound((r) => r + 1);
    setNudges(next);
  };
  const fresh = (value) => {
    setSeed(value);
    setRound(0);
    setSeen([]);
  };
  const toggle = (n) => again(nudges.includes(n) ? nudges.filter((x) => x !== n) : [...nudges, n]);

  return (
    <section className="tpl-group tpl-ideas" aria-labelledby={`${id}-title`}>
      <h3 className="tpl-group-title" id={`${id}-title`}>
        Style ideas
      </h3>
      <p className="tpl-ideas-note">
        Three looks dealt from a seed. The same seed deals the same looks, so you can come back to one.
      </p>
      <div className="tpl-ideas-tools">
        <label className="tpl-ideas-seed">
          <span>Seed</span>
          <input className="input" value={seed} spellCheck={false} onChange={(e) => fresh(e.target.value)} />
        </label>
        <button type="button" className="btn btn-secondary" onClick={() => again()}>
          Deal again
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => fresh(newSeed())}>
          New seed
        </button>
      </div>
      <div className="tpl-nudges" role="group" aria-label="Steer the next ideas">
        {NUDGES.map((n) => (
          <button key={n.id} type="button" aria-pressed={hand.nudges.includes(n.id)} onClick={() => toggle(n.id)}>
            {n.label}
          </button>
        ))}
      </div>
      <div className="tpl-grid">
        {hand.cards.map((card) => (
          <div key={card.code} className="tpl-card tpl-idea">
            <IdeaThumb resume={resume} card={card} />
            <span className="tpl-card-text">
              <span className="tpl-card-name">{card.label}</span>
              <small>{card.thesis}</small>
            </span>
            <button type="button" className="btn btn-primary tpl-idea-use" onClick={() => onApply(card)}>
              Use this style
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export default StyleIdeas;
