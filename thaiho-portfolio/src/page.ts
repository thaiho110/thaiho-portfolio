import { injectSpeedInsights } from "@vercel/speed-insights";
if (import.meta.env.PROD && location.hostname.endsWith("vercel.app")) injectSpeedInsights();

const root = document.documentElement;
const lights = document.querySelector<HTMLButtonElement>("#lights")!;
const show = () => lights.setAttribute("aria-pressed", String(root.dataset.lights === "off"));
show();
lights.addEventListener("click", () => {
  if (root.dataset.lights === "off") delete root.dataset.lights; else root.dataset.lights = "off";
  try { localStorage.lights = root.dataset.lights ?? "on"; } catch { /* private window */ }
  show();
});

// Choosing a project closes the list, then the page travels to it.
const list = document.querySelector<HTMLElement>("#projects")!;
list.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) list.hidePopover(); });

const mail = document.querySelector<HTMLAnchorElement>("#mail")!, said = document.querySelector("#copied")!;
document.querySelector("#copy")!.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(mail.textContent!); said.textContent = "Copied"; }
  catch { getSelection()?.selectAllChildren(mail); said.textContent = "Address selected. Copy it from here."; }
  setTimeout(() => { said.textContent = ""; }, 4000);
});

// The words are already on the page. The board joins them when it is ready, and is left out if 3D isn't available.
const canvas = document.querySelector<HTMLCanvasElement>("#board")!;
async function load(tries = 4): Promise<typeof import("./scene/board")> {
  try { return await import("./scene/board"); }
  catch (e) { // a download was cut off: wait a little longer each time, then ask again
    if (tries <= 1) throw e;
    await new Promise((r) => setTimeout(r, (5 - tries) * 700));
    return load(tries - 1);
  }
}
load().then(({ start }) => start(canvas)).then(() => { root.dataset.board = "on"; }).catch((e) => { console.warn("Showing the page without the 3D board:", e); canvas.remove(); });
