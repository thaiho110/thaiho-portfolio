// Turns scripts/cv.html into public/Thai-Ho-CV.pdf, using the Edge or Chrome already on this computer.
import { execFileSync } from "node:child_process"; import { existsSync } from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url"; import { tmpdir } from "node:os"; import { join } from "node:path";
const browser = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find(existsSync);
if (!browser) throw new Error("Install Edge or Chrome to make the PDF.");
const file = (p) => fileURLToPath(new URL(p, import.meta.url));
execFileSync(browser, ["--headless=new", "--disable-gpu", "--allow-file-access-from-files", `--user-data-dir=${join(tmpdir(), "cv-browser")}`, "--no-pdf-header-footer", `--print-to-pdf=${file("../public/Thai-Ho-CV.pdf")}`, pathToFileURL(file("./cv.html")).href], { stdio: "ignore", timeout: 60000 });
console.log("Saved public/Thai-Ho-CV.pdf");
