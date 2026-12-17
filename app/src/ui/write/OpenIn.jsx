import { useId, useState } from "react";
import { copyText } from "../clipboard";
import { AGENTS, openAgent } from "./agents";

// Links that take a message to the person's own AI in a new tab. The message is always copied too: some
// apps take no message from a link, and some lose it when they ask the person to sign in.
//   connected: the message needs the GleamCV connector, so leave out apps that cannot have one.
export default function OpenIn({ text, connected = false }) {
  const id = useId();
  const [opened, setOpened] = useState(null);
  const agents = AGENTS.filter((a) => !connected || a.add);
  const direct = agents.filter((a) => openAgent(a, text).filled).map((a) => a.name);
  const told = direct.length
    ? `${new Intl.ListFormat("en").format(direct)} open with the text filled in, for you to read and send. In the others, paste it.`
    : "This text is too long for a link, so it is copied. Paste it there.";
  return (
    <div className="open-in">
      <p className="ask-note" id={id}>
        Open it in
      </p>
      <ul aria-labelledby={id}>
        {agents.map((agent) => {
          const { href, filled } = openAgent(agent, text);
          return (
            <li key={agent.id}>
              <a
                className="open-link press"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={async () => setOpened({ name: agent.name, filled, copied: await copyText(text) })}
              >
                {agent.name}
                <span className="visually-hidden"> (opens a new tab)</span>
              </a>
            </li>
          );
        })}
      </ul>
      <p className="ask-note" role="status">
        {!opened
          ? told
          : opened.filled
            ? `The message is filled in at ${opened.name}. Read it and press send.${opened.copied ? " If the box is empty, paste it: it is copied too." : ""}`
            : opened.copied
              ? `Copied. Paste it in ${opened.name}.`
              : `Copy the message and paste it in ${opened.name}.`}
      </p>
    </div>
  );
}
