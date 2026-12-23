// TEMPORARY: says which test is running and, if one runs too long, what keeps the process busy.
import { beforeEach, afterEach } from "vitest";
let current = "";
let since = Date.now();
beforeEach((ctx) => { current = ctx.task.name; since = Date.now(); console.log(`HANGWATCH start ${new Date().toISOString()} ${current}`); });
afterEach((ctx) => { console.log(`HANGWATCH end ${((Date.now() - since) / 1000).toFixed(1)}s ${ctx.task.name} ${ctx.task.result?.state}`); current = ""; });
const timer = setInterval(() => {
  if (current && Date.now() - since > 75_000) {
    const handles = process._getActiveHandles().map((h) => h.constructor?.name + (h.remoteAddress ? `:${h.remoteAddress}:${h.remotePort}` : h.address?.()?.port ? `:listen ${h.address().port}` : ""));
    console.log(`HANGWATCH stuck ${((Date.now() - since) / 1000).toFixed(0)}s in "${current}" handles=${JSON.stringify(handles)} requests=${process._getActiveRequests().length}`);
  }
}, 15_000);
timer.unref();
