import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import ResumePreview from "./preview/ResumePreview";
import { REGISTERS, applyCard, changeCard, dealStyles, newSeed } from "../resume/deal";

const RECENT_KEY = "style-seeds:v1";
const ROLE_NAMES = { dealt: "Dealt from your seed", pick: "Shortlist's pick", challenger: "Challenger", usual: "Always here" };
// Words the "what's missing" chips add to the steer.
const MISSING = ["warmer", "cooler", "serif", "sans", "two columns", "one column", "fits on one page", "bolder", "quieter"];

function readRecent() {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(list) ? list.filter((s) => typeof s === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}
function remember(seed) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([seed, ...readRecent().filter((s) => s !== seed)].slice(0, 6)));
  } catch {
    /* storage full or blocked: recent seeds are a convenience */
  }
}
// A seed in the address (?seed=calm-river-12) is dealt first, so a hand can be shared.
function seedFromAddress() {
  try {
    return new URLSearchParams(window.location.search).get("seed")?.slice(0, 60) || null;
  } catch {
    return null;
  }
}
function putSeedInAddress(seed) {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("seed", seed);
    window.history.replaceState(window.history.state, "", url);
  } catch {
    /* no history (tests, file pages): the seed still works here */
  }
}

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

function IdeaCard({ resume, card, onUse }) {
  const id = useId();
  const [changing, setChanging] = useState(false);
  const [words, setWords] = useState("");
  const changed = useMemo(() => (words.trim() ? changeCard(card, words) : { card, unknown: [] }), [card, words]);
  return (
    <article className={`tpl-card tpl-idea tpl-idea--${card.role}`} aria-labelledby={`${id}-name`}>
      <IdeaThumb resume={resume} card={changed.card} />
      <span className="tpl-card-text">
        <span className="tpl-idea-role">{ROLE_NAMES[card.role]}</span>
        <span className="tpl-card-name" id={`${id}-name`}>
          {changed.card.label}
        </span>
        <small>{card.thesis}</small>
        {card.verdict && <small className="tpl-idea-verdict">{card.verdict}</small>}
        <small className="tpl-idea-risk">{card.risk}</small>
      </span>
      {changing && (
        <label className="tpl-idea-change">
          <span>Change it</span>
          <input
            className="input"
            value={words}
            placeholder="darker, in a serif, in green"
            onChange={(e) => setWords(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onUse(changed.card)}
          />
          {changed.unknown.length > 0 && <small className="tpl-idea-unknown">Not used: {changed.unknown.join(", ")}</small>}
        </label>
      )}
      <span className="tpl-idea-actions">
        <button type="button" className="btn btn-primary" onClick={() => onUse(changed.card)}>
          {changing && words.trim() ? "Use with this change" : "Use this style"}
        </button>
        {!changing && (
          <button type="button" className="btn btn-ghost" onClick={() => setChanging(true)}>
            Change it first
          </button>
        )}
      </span>
    </article>
  );
}

// Style ideas (deal.js): a seed deals a hand of five whole looks: the seed's
// own roll, Shortlist's pick, two challengers and the usual. Re-roll the same,
// safer or bolder, steer with plain words, and take a card as it is or with a
// change. Nothing shown comes back on a re-roll; after two, the hand asks
// what's missing. The seed is plain words, so the same hand can be dealt again,
// shared in the address, or dealt by an AI assistant.
function StyleIdeas({ resume, onApply }) {
  const id = useId();
  const steerRef = useRef(null);
  const [seed, setSeed] = useState(() => seedFromAddress() ?? newSeed());
  const [round, setRound] = useState(0);
  const [register, setRegister] = useState("plain");
  const [steer, setSteer] = useState("");
  const [dealtSteer, setDealtSteer] = useState("");
  const [seen, setSeen] = useState([]);
  const [recent, setRecent] = useState(readRecent);
  const hand = useMemo(
    () => dealStyles({ seed, round, register, steer: dealtSteer, exclude: seen, mode: resume.mode }),
    // `seen` changes only with `round`, so the hand on screen stays put until then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed, round, register, dealtSteer, resume.mode]
  );
  useEffect(() => putSeedInAddress(seed), [seed]);

  const reroll = (next) => {
    setSeen((s) => [...s, ...hand.cards.filter((c) => c.role !== "usual").map((c) => c.code)]);
    setRound((r) => r + 1);
    setRegister(next);
    setDealtSteer(steer);
  };
  const fresh = (value) => {
    setSeed(value);
    setRound(0);
    setSeen([]);
    setRegister("plain");
  };
  const use = (card) => {
    remember(seed);
    setRecent(readRecent());
    onApply(card);
  };
  const addWord = (word) => {
    setSteer((s) => (s.trim() ? `${s.trim().replace(/,$/, "")}, ${word}` : word));
    steerRef.current?.focus();
  };

  return (
    <section className="tpl-group tpl-ideas" aria-labelledby={`${id}-title`}>
      <h3 className="tpl-group-title" id={`${id}-title`}>
        Style ideas
      </h3>
      <p className="tpl-ideas-note">
        A seed deals five looks: its own roll, our pick, two that argue with it, and the usual. The same seed always deals the same hand.
      </p>
      <div className="tpl-ideas-tools">
        <label className="tpl-ideas-seed">
          <span>Seed</span>
          <input className="input" value={seed} spellCheck={false} list={`${id}-recent`} onChange={(e) => fresh(e.target.value)} />
          <datalist id={`${id}-recent`}>
            {recent.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <button type="button" className="btn btn-ghost" onClick={() => fresh(newSeed())}>
          New seed
        </button>
      </div>
      {hand.ask && (
        <div className="tpl-ideas-ask" role="status">
          <p>{hand.ask}</p>
          <div className="tpl-nudges" role="group" aria-label="Add to the steer">
            {MISSING.map((w) => (
              <button key={w} type="button" onClick={() => addWord(w)}>
                {w}
              </button>
            ))}
          </div>
        </div>
      )}
      {hand.exhausted && (
        <p className="tpl-ideas-note" role="status">
          That's every look for this steer. Clear the steer or try a new seed.
        </p>
      )}
      <div className="tpl-grid">
        {hand.cards.map((card) => (
          <IdeaCard key={`${hand.round}-${card.code}`} resume={resume} card={card} onUse={use} />
        ))}
      </div>
      <div className="tpl-ideas-reroll">
        <label className="tpl-ideas-steer">
          <span>Steer the next hand</span>
          <input
            ref={steerRef}
            className="input"
            value={steer}
            placeholder="warmer, serif, fits on one page"
            onChange={(e) => setSteer(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && reroll(register)}
          />
        </label>
        <div className="tpl-ideas-registers" role="group" aria-label="Re-roll">
          {REGISTERS.map((r) => (
            <button key={r.id} type="button" className="btn btn-secondary" onClick={() => reroll(r.id)}>
              {r.label}
            </button>
          ))}
        </div>
        {hand.unknown.length > 0 && <small className="tpl-idea-unknown">Not used from the steer: {hand.unknown.join(", ")}</small>}
      </div>
    </section>
  );
}

export default StyleIdeas;
