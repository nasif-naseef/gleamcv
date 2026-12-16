import { useEffect, useRef, useState } from "react";
import { createRoom } from "./flow";
import "./room.css";

// Waits until the page can be used (loaded, and the browser has nothing better
// to do) before the first frame is drawn, so the room never delays typing.
function afterUsable(run) {
  let cancelled = false;
  let idle = 0;
  let timer = 0;
  const go = () => {
    const ric = window.requestIdleCallback;
    if (ric) idle = ric(() => !cancelled && run(), { timeout: 2000 });
    else timer = window.setTimeout(() => !cancelled && run(), 300);
  };
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener("load", go);
    if (idle) window.cancelIdleCallback?.(idle);
    window.clearTimeout(timer);
  };
}

// The background: the window-light picture. `pace` 0.5 in the editor, 1 on a
// page that is only looked at. data-room says what is showing: "flow" (WebGL),
// "css" (the CSS window) or "pending" (before the first frame).
export default function Room({ pace = 0.5, onSlow, onReady }) {
  const host = useRef(null);
  const room = useRef(null);
  const [mode, setMode] = useState("pending");

  useEffect(() => {
    const stop = afterUsable(() => {
      const made = createRoom(host.current, {
        pace,
        onSlow,
        onLost: () => {
          room.current = null;
          setMode("css");
        },
      });
      room.current = made;
      setMode(made ? "flow" : "css");
      onReady?.(made);
    });
    // Typing holds the picture still, so it never competes with the page.
    const onInput = () => room.current?.still(1700);
    document.addEventListener("input", onInput, { capture: true, passive: true });
    return () => {
      stop();
      document.removeEventListener("input", onInput, { capture: true });
      room.current?.destroy();
      room.current = null;
    };
    // The room is made once; pace changes go through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    room.current?.pace(pace);
  }, [pace, mode]);

  return (
    <div className="room" ref={host} data-room={mode} aria-hidden="true">
      <div className="room-window">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
    </div>
  );
}
