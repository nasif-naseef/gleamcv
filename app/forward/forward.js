// The forwarding page that stands where GleamCV used to live on GitHub Pages
// (see move.js for the whole story). It decides in this order:
//
//   a share link (#r=...)          -> the same link on the home address
//   nothing saved in this browser  -> the same page on the home address
//   resumes saved here, not sent   -> carry them over in the address, then go
//   resumes saved here, sent before-> show the choices: open again, save files,
//                                     delete the old copy
//
// With scripts off nothing here runs: the page shows a link to the new address.
import { EDITOR_URL } from "../src/site.js";
import { backupFiles, clearOldCopy, forwardRoute, moveAway } from "../src/move.js";

const $ = (id) => document.getElementById(id);
const show = (id, on = true) => ($(id).hidden = !on);

function say(text) {
  $("note").textContent = text;
}

function choices(intro) {
  show("going", false);
  show("choices");
  if (intro) say(intro);
  $("open").focus();
}

function download(files) {
  for (const { filename, text } of files) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  }
}

async function main() {
  let route = null;
  let storage = null;
  try {
    storage = window.localStorage;
    route = forwardRoute(window.location, storage);
  } catch {
    // No storage at all (a locked-down browser): there is nothing saved here to carry.
  }
  if (!route) {
    window.location.replace(EDITOR_URL + (window.location.hash.startsWith("#r=") ? window.location.hash : ""));
    return;
  }
  if (route.to === "go") {
    window.location.replace(route.url);
    return;
  }
  const open = async () => {
    show("choices", false);
    show("going");
    if (!(await moveAway(window, storage))) {
      choices("Your resumes are too big to carry in an address. Save them as files, then open them in GleamCV from Your resumes, with Open file.");
    }
  };
  $("open").addEventListener("click", open);
  $("save").addEventListener("click", () => {
    const files = backupFiles(storage);
    download(files);
    say(files.length ? `Saved ${files.length === 1 ? "1 file" : `${files.length} files`} to your downloads.` : "There is nothing written in these resumes yet.");
  });
  $("delete").addEventListener("click", () => {
    show("sure");
    $("really").focus();
  });
  $("keep").addEventListener("click", () => {
    show("sure", false);
    $("open").focus();
  });
  $("really").addEventListener("click", () => {
    clearOldCopy(storage);
    window.location.replace(EDITOR_URL + (window.location.pathname.includes("/welcome/") ? "welcome/" : ""));
  });
  if (route.to === "ask") choices();
  else await open();
}

main();
