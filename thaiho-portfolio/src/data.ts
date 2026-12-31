export type Link = { label: string; url: string };
export type Stop = {
  id: string; title: string;
  /** The name printed on the board beside the part. */
  label: string;
  when?: string; text: string[]; made?: string; links?: Link[];
  /** Which part sits on the board here. */
  part: "none" | "port" | "station" | "screen" | "arm" | "ledger" | "crates" | "audio" | "folders" | "header" | "edge";
  side: "left" | "right";
};
const gh = "https://github.com/thaiho110";

export const stops: Stop[] = [
  { id: "work", label: "Netcompany", title: "Netcompany, by day", when: "Since May 2026", part: "port", side: "right",
    text: ["I’m an Associate Consultant at Netcompany in Vietnam. It’s client work, so the details stay there.", "Everything further along this board I can show you."] },
  { id: "weather", label: "Weather", title: "A weather station for one street", when: "2025", part: "station", side: "left",
    text: ["I didn’t trust the forecast for my part of Ho Chi Minh City, so I built my own station.", "An ESP32 reads temperature, humidity, pressure, UV and light, then sends it over Wi-Fi to a live dashboard and a spreadsheet for later."],
    made: "C++, ESP32, MQTT, Node-RED", links: [{ label: "Code", url: `${gh}/ESP32-Weather-Station` }, { label: "Build diary", url: `${gh}/ESP32-Weather-Station/blob/main/Dev_Blog.md` }] },
  { id: "metal", label: "Bare metal", title: "An operating system with nothing under it", when: "2024, university team", part: "screen", side: "right",
    text: ["A small system for the Raspberry Pi, written in C with no operating system to lean on.", "I worked on the command line with history and tab completion, the serial link, and the graphics driver that draws text, images, video and a game."],
    made: "C, ARM assembly, QEMU" },
  { id: "robot", label: "Robot", title: "Seeing inside a robot arm", when: "2025, university team", part: "arm", side: "left",
    text: ["A mixed reality app that puts an industrial robot’s live data beside the robot itself.", "I built the link between the headset and ABB’s robot controller, and tested it against a simulated arm first."],
    made: "C#, Unity, HoloLens 2, ABB RobotStudio", links: [{ label: "University showcase", url: "https://www.rmitvn-showcase.com/infinityspark" }] },
  { id: "kept", label: "Kept", title: "Kept, for knowing where money went", when: "2026", part: "ledger", side: "right",
    text: ["A finance tracker that takes bank exports and photos of receipts, spots duplicates and sorts the rest.", "One Java backend serves the web, desktop and phone apps, with dashboards to show me when something goes wrong."],
    made: "Java, Spring Boot, PostgreSQL, React Native, Grafana", links: [{ label: "Code", url: `${gh}/finance-tracker` }] },
  { id: "icarus", label: "Icarus", title: "Tidying a survival game", when: "2026", part: "crates", side: "left",
    text: ["Icarus fills your base with crates of loose items, so I wrote a desktop app that reads the save files, sorts the crates and makes a backup before every save.", "Its crafting planner also runs as a website, so it works on a phone without the game."],
    made: "Rust, JavaScript", links: [{ label: "Open the planner", url: "https://thaiho110.github.io/icarus-planner/" }] },
  { id: "audio", label: "Audio", title: "One app, written twice", when: "2026", part: "audio", side: "right",
    text: ["A desktop audio downloader for my own uploads and openly licensed work. I made it in Python, then again in Rust.", "Both share nearly the same interface, which made it a fair way to learn what each language is good at."],
    made: "Python, Rust, Tauri" },
  { id: "folders", label: "Folders", title: "A portfolio anyone can set up", when: "2026", part: "folders", side: "left",
    text: ["A website builder for people who have never made one. They press a button, choose a password and fill in their folders.", "Each person gets their own copy, so nobody has to trust me with their photos."],
    made: "TypeScript, Next.js, PostgreSQL", links: [{ label: "Code and guide", url: `${gh}/folder-portfolio` }] },
  { id: "about", label: "Hello", title: "How I got here", part: "header", side: "right",
    text: ["I studied software engineering at RMIT Vietnam and started close to the hardware: drivers, interrupts and small ARM boards.", "Then I kept following the signal up, through servers and into the browser. I still like knowing what happens at both ends.", "I speak Vietnamese and English, and I write mods for a Vietnamese cultivation game."],
    links: [{ label: "CV (PDF)", url: "/Thai-Ho-CV.pdf" }, { label: "Game mods", url: `${gh}/vktt-gia-pha-mod` }] },
];

export const email = "thaiho500@gmail.com";
export const contacts: Link[] = [
  { label: "GitHub", url: gh }, { label: "LinkedIn", url: "https://www.linkedin.com/in/thaiho110" }, { label: "dev.to", url: "https://dev.to/thaiho110" },
];
