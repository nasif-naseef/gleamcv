// The moving background, with no React in it, so the landing page can use it too.
//
//   import { createRoom } from "./flow.js";
//   const room = createRoom(hostElement, { pace: 0.5 });   // null without WebGL
//
// The room draws the window-light picture (shader.js) on one small canvas
// inside `host`. It follows the colour and the light or dark setting, and a
// change in colour spreads from where it was clicked. It runs at about 30
// frames a second, holds still while someone types (room.still()), stops in a
// hidden tab, steps its resolution down and then stops on a slow machine, and
// draws one still frame with reduced motion.
//
// Colour comes from `read()`: { dark, h, c }. The default reads --h, --c and
// data-theme on <html>, the way ui/tint.js and ui/theme.js write them, and the
// room redraws whenever those attributes change.
import { FRAGMENT, VERTEX, ramp } from "./shader";

const FRAME = 0.03; // seconds between drawn frames: about 30 a second
const SPREAD = 1.25; // seconds for a colour change to cross the screen
const SLOW = 0.06; // an average frame this long (under 17 a second) is too slow
const SETTLE = 600; // ms after the start or a resize in which slow frames are not counted
const JUDGE = 6; // frames to average before deciding a machine is too slow
const MIN_SCALE = 0.45; // below this resolution scale, stop moving
const IGNORE = "button,a,input,textarea,select,summary,[role=button],.glass,.sheet";

const num = (value, fallback) => (Number.isFinite(Number.parseFloat(value)) ? Number.parseFloat(value) : fallback);

// What the room is tinted with right now.
export function readRoot(root = document.documentElement, win = window) {
  const set = root.dataset.theme;
  const dark = set === "dark" || (set !== "light" && win.matchMedia?.("(prefers-color-scheme: dark)").matches === true);
  const style = win.getComputedStyle(root);
  return {
    dark,
    h: num(root.style.getPropertyValue("--h") || style.getPropertyValue("--h"), 232),
    c: num(root.style.getPropertyValue("--c") || style.getPropertyValue("--c"), 0.115),
  };
}

export function createRoom(host, options = {}) {
  const win = options.window ?? window;
  const doc = win.document;
  const read = options.read ?? (() => readRoot(doc.documentElement, win));
  const watch = options.watch ?? doc.documentElement;
  if (!host) return null;

  const canvas = doc.createElement("canvas");
  let gl = null;
  try {
    gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  } catch {
    gl = null;
  }
  if (!gl) return null;

  let program = null;
  try {
    program = link(gl);
  } catch (error) {
    options.onError?.(error);
    return null;
  }
  canvas.className = "room-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);

  const motion = win.matchMedia?.("(prefers-reduced-motion: reduce)");
  let calm = motion?.matches === true;
  const uniform = (name) => (program[name] ??= gl.getUniformLocation(program.p, name));

  const mouse = [0, 0];
  const aim = [0, 0];
  const taps = [0, 1, 2].map(() => [0, 0, 9, 0]);
  let T = 40; // seconds into the loop
  let rate = 1; // 0 (still) to 1 (moving), eased
  let want = 1; // where rate is heading
  let speed = options.pace ?? 1;
  let scale = 1; // resolution scale, stepped down on slow machines
  let last = 0;
  let raf = 0;
  let holdTimer = 0;
  let holding = false;
  let gaveUp = false;
  let dead = false;
  let slow = 0; // the recent average frame time, in seconds
  let seen = 0; // frames counted since the last step
  let settleAt = 0; // timestamp before which frames are not judged; 0: set on the next frame
  let states = []; // the colours on screen: the last one is the newest, earlier ones are being covered
  let from = [0, 0]; // where the last click was, in picture coordinates

  const toPicture = (x, y) => [(x - win.innerWidth / 2) / win.innerHeight, 0.5 - y / win.innerHeight];

  function size() {
    const k = Math.min(1, 1500 / win.innerWidth) * (win.devicePixelRatio > 1.5 ? 1 : 0.8) * scale;
    canvas.width = Math.max(2, Math.round(win.innerWidth * k));
    canvas.height = Math.max(2, Math.round(win.innerHeight * k));
  }

  function draw(state, wave) {
    gl.useProgram(program.p);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniform("r"), canvas.width, canvas.height);
    gl.uniform1f(uniform("T"), T);
    gl.uniform1f(uniform("lit"), state.dark ? 0 : 1);
    gl.uniform2f(uniform("m"), mouse[0], mouse[1]);
    gl.uniform4fv(uniform("P"), taps.flat());
    state.ramp.forEach((color, i) => gl.uniform3fv(uniform(`c${i}`), color));
    gl.uniform4fv(uniform("w"), wave);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Draws every colour still on screen, oldest first; each newer one is a
  // circle growing from the click on top of the older one.
  function paint() {
    if (dead) return;
    canvas.dataset.drawn = "";
    const reach = ((win.innerWidth / win.innerHeight) * 0.5 + 1.1) * 1.5;
    states.forEach((state, i) => {
      const settled = i === 0 || state.t >= 1;
      draw(state, settled ? [0, 0, -1, 1] : [state.x, state.y, (1 - (1 - state.t) ** 2.2) * reach + 0.02, 0.42]);
    });
  }

  // A colour spreading or a tap ringing: still worth drawing while the picture holds.
  const busy = () => states.length > 1 || taps.some((tap) => tap[3] && tap[2] < 5);

  function frame(now) {
    raf = 0;
    if (dead) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    if (dt < FRAME) {
      raf = win.requestAnimationFrame(frame);
      return;
    }
    last = now;
    // A slower machine gets a softer picture first, then a still one. The
    // slower the machine, the sooner it is judged (a few frames, not a count of
    // seconds), so the page is not left slow while the room makes up its mind.
    if (!settleAt) settleAt = now + SETTLE;
    if (!gaveUp && now > settleAt) {
      slow = slow ? slow * 0.85 + dt * 0.15 : dt;
      if (++seen >= JUDGE && slow > SLOW) {
        seen = 0;
        slow = 0;
        settleAt = 0;
        if (scale > MIN_SCALE) {
          scale *= 0.7;
          size();
        } else {
          gaveUp = true;
          want = 0;
          options.onSlow?.();
        }
      }
    }
    rate += (want - rate) * Math.min(1, dt * 3.2);
    T += dt * rate * speed;
    for (const i of [0, 1]) mouse[i] += (aim[i] - mouse[i]) * Math.min(1, dt * 2.4);
    taps.forEach((tap) => (tap[2] += dt));
    states.forEach((state) => (state.t = Math.min(1, state.t + dt / SPREAD)));
    const top = states.findLastIndex((state) => state.t >= 1);
    if (top > 0) states.splice(0, top);
    paint();
    const moving = rate > 0.02 || want > 0 || busy();
    if (moving && !doc.hidden) raf = win.requestAnimationFrame(frame);
  }

  function wake() {
    if (dead) return;
    if (calm) {
      // One still picture: the newest colour, drawn once.
      states = states.slice(-1);
      states.forEach((state) => (state.t = 1));
      size();
      paint();
      return;
    }
    if (!raf && !doc.hidden) {
      last = win.performance.now();
      raf = win.requestAnimationFrame(frame);
    }
  }

  // The colour change: a new state that spreads from the last click.
  function sync() {
    if (dead) return;
    const now = read();
    const newest = states.at(-1);
    if (newest && newest.dark === now.dark && newest.h === now.h && newest.c === now.c) return;
    states.push({ ...now, ramp: ramp(now.dark, now.h, now.c), x: from[0], y: from[1], t: states.length ? 0 : 1 });
    if (states.length > 4) states.shift();
    wake();
  }

  function pulse(x, y, power = 1) {
    if (calm || gaveUp || dead) return;
    const [a, b] = toPicture(x, y);
    taps.sort((p, n) => n[2] - p[2]);
    taps[0].splice(0, 4, a, b, 0, power);
    if (!holding) want = 1;
    wake();
  }

  // Holds the picture still for `ms`, then lets it move again. Called on every
  // key press in a field, so it must cost nothing when already still.
  function still(ms = 1600) {
    if (calm || gaveUp || dead) return;
    want = 0;
    // Stop at once: easing to a stop kept drawing for a second or more under
    // the first keys, and some of those draws landed on a key's paint.
    if (rate > 0.02) {
      rate = 0;
      if (raf && !busy()) {
        win.cancelAnimationFrame(raf);
        raf = 0;
      }
    }
    holding = true;
    win.clearTimeout(holdTimer);
    holdTimer = win.setTimeout(() => {
      holding = false;
      if (gaveUp) return;
      want = 1;
      wake();
    }, ms);
  }

  const onDown = (event) => {
    from = toPicture(event.clientX, event.clientY);
    if (!event.target.closest?.(IGNORE)) pulse(event.clientX, event.clientY, 1);
  };
  const onClick = (event) => {
    const target = event.target.closest?.("[data-pulse]");
    if (!target) return;
    const box = target.getBoundingClientRect();
    pulse(box.x + box.width / 2, box.y + box.height / 2, 0.8);
  };
  const onMove = (event) => {
    if (event.pointerType !== "mouse") return;
    aim[0] = event.clientX / win.innerWidth - 0.5;
    aim[1] = 0.5 - event.clientY / win.innerHeight;
  };
  const onResize = () => {
    seen = 0;
    slow = 0;
    settleAt = 0;
    size();
    paint();
    wake();
  };
  const onMotion = () => {
    calm = motion.matches === true;
    if (calm) {
      win.cancelAnimationFrame(raf);
      raf = 0;
    }
    wake();
  };
  const onLost = (event) => {
    event.preventDefault();
    destroy();
    options.onLost?.();
  };

  win.addEventListener("pointerdown", onDown, { passive: true });
  win.addEventListener("click", onClick, { passive: true });
  win.addEventListener("pointermove", onMove, { passive: true });
  win.addEventListener("resize", onResize);
  doc.addEventListener("visibilitychange", wake);
  motion?.addEventListener?.("change", onMotion);
  canvas.addEventListener("webglcontextlost", onLost);
  const darkQuery = win.matchMedia?.("(prefers-color-scheme: dark)");
  darkQuery?.addEventListener?.("change", sync);
  const watcher = new win.MutationObserver(sync);
  watcher.observe(watch, { attributes: true, attributeFilter: ["data-theme", "style"] });

  function destroy() {
    if (dead) return;
    dead = true;
    win.cancelAnimationFrame(raf);
    win.clearTimeout(holdTimer);
    win.removeEventListener("pointerdown", onDown);
    win.removeEventListener("click", onClick);
    win.removeEventListener("pointermove", onMove);
    win.removeEventListener("resize", onResize);
    doc.removeEventListener("visibilitychange", wake);
    motion?.removeEventListener?.("change", onMotion);
    darkQuery?.removeEventListener?.("change", sync);
    canvas.removeEventListener("webglcontextlost", onLost);
    watcher.disconnect();
    try {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      // Already gone.
    }
    canvas.remove();
  }

  size();
  sync();
  return {
    canvas,
    pulse,
    still,
    destroy,
    // Speed: 1 is the landing page, 0.5 the editor.
    pace: (n) => {
      speed = n;
    },
    get info() {
      return { scale, rate, colours: states.length, width: canvas.width, gaveUp, calm };
    },
  };
}

// Compiles and links the picture's program. Throws with the compiler's words if it fails.
function link(gl) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`room shader: ${gl.getShaderInfoLog(shader)}`);
    gl.attachShader(p, shader);
  }
  gl.bindAttribLocation(p, 0, "a");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`room program: ${gl.getProgramInfoLog(p)}`);
  gl.useProgram(p);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return { p };
}
