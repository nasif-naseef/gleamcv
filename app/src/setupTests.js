import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// Vitest runs without globals, so Testing Library can't register this itself.
afterEach(cleanup);

// jsdom has <dialog> but not its methods: open and close it the way a browser
// does, firing "close" so React's onClose runs.
if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}

// A screen is loaded the first time it is opened. In a full run on a busy machine that can take
// longer than the default second (the look screen brings 108 templates), so wait up to five.
configure({ asyncUtilTimeout: 5000 });
