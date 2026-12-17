// Copies text for the person to paste somewhere else. Resolves to true when it
// worked; false means they must copy it themselves (the caller shows the text).
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fall through to the old way, which works without permission in a click.
  }
  try {
    const box = Object.assign(document.createElement("textarea"), { value: text });
    box.setAttribute("readonly", "");
    box.style.cssText = "position:fixed;opacity:0;top:0";
    document.body.append(box);
    box.select();
    const done = document.execCommand?.("copy") === true;
    box.remove();
    return done;
  } catch {
    return false;
  }
}
