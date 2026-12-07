// Facts mirror ~/assisstant/portfolio-in/FACTS.md, the résumé and each project's own repo notes.
// Named with permission: Max Estates, RIMC, Linaker (Kapil), ADISPL (Rahul). Screenshots use demo data only.
// Keep it short: `short` is one plain sentence, `approach` and `outcome` at most three lines each.
export type CaseStudy = {
  slug: string; // /work/<slug>
  title: string;
  short: string; // what it is
  context: string; // who it's for · when
  status?: "Live" | "Live demo" | "Preview" | "Prototype";
  role?: string;
  result?: string;
  stats?: { n: string; l: string }[];
  image?: { src: string; alt: string; width: number; height: number; caption: string };
  video?: { src: string; poster: string; caption: string; label: string };
  gallery?: { src: string; alt: string; caption: string }[]; // 1600×1000 demo-data screenshots
  links?: { label: string; href: string }[];
  problem: string;
  approach: string[];
  outcome: string[];
  architecture: string;
  tech: string[];
  github?: string;
};

// Home-page proof cards, strongest first.
export const proof: CaseStudy[] = [
  {
    slug: "gate-pass",
    title: "School visitor gate-pass system",
    short: "Parents request a visit on their phone, staff approve it, and the pass goes straight to the card readers at the gate.",
    context: "RIMC, Dehradun · handed over 3 Dec 2026",
    status: "Live",
    role: "Built and installed it myself: backend, Android app, office page and the gate-reader link.",
    result: "The barrier opened on a phone pass in the live gate trial on 3 Nov 2026. Handed over on 3 Dec 2026 and paid.",
    stats: [
      { n: "3 → 1", l: "roles in one Expo app" },
      { n: "3 Nov", l: "barrier opened in the live trial" },
      { n: "3 Dec", l: "handed over and paid" },
    ],
    image: {
      src: "/work/gate-pass.jpg",
      alt: "Three phone screens with demo data: a parent's QR pass, a section master's approval sheet, and the guard's Inside now screen",
      width: 1600,
      height: 1000,
      caption: "Parent, approver and guard screens. Demo data, not real cadets or parents.",
    },
    video: {
      src: "/work/gate-trial.mp4",
      poster: "/work/gate-trial.jpg",
      caption: "Live gate trial, 3 Nov 2026: a pass issued by the system is scanned at the gate reader, and the barrier lifts. Faces and the number plate are blurred.",
      label: "Watch the gate trial (6 s)",
    },
    problem:
      "Card readers and barriers were already installed at the gates, but nothing issued passes to them, and visit approvals ran on paper and email.",
    approach: [
      "One Expo codebase for three roles: parents request a visit, section masters and officers approve it, guards check people in and out.",
      "On final approval the FastAPI backend pushes the pass to each gate reader over the vendor's API, and removes it again when it expires.",
      "Made for low-end Android phones and patchy data: one action per screen, Hindi and English, and cards the phone can read aloud.",
    ],
    outcome: [
      "Live gate trial passed on 3 Nov 2026: the barrier opened on a pass issued from the app.",
      "Handed over on 3 Dec 2026 and paid. It runs on the school's own server, with an office page and nightly encrypted backups.",
      "Parent self-registration switches on once the school's SMS and Aadhaar-check accounts are ready.",
    ],
    architecture:
      "Expo app → FastAPI + SQLite on the campus server → TimeWatch reader API → barrier. Gate punches and FASTag vehicle reads come back into the office page. Phones reach the server through a Cloudflare tunnel, with no inbound port open.",
    tech: ["Expo / React Native", "FastAPI", "SQLite", "TimeWatch API", "Cloudflare Tunnel"],
  },
  {
    slug: "max-estates",
    title: "AI-CCTV security dashboard",
    short: "One screen that turns camera alerts into something a guard can act on at 3 am.",
    context: "Max Estates, Dehradun · live since Sep 2026",
    status: "Live",
    role: "Built, installed and support it: backend, guard screen, patrol timers and reports.",
    result: "The guard team has used it every day since September 2026.",
    stats: [
      { n: "8 → 1", l: "cameras on one screen" },
      { n: "7", l: "alert types" },
      { n: "EN / HI", l: "voice alerts" },
    ],
    image: {
      src: "/work/max-estates-guard.jpg",
      alt: "Guard screen: alerts needing checking, each with one-tap 'real problem' or 'all fine' buttons",
      width: 1600,
      height: 1111,
      caption: "The guard screen. Demo data, not residents' records.",
    },
    video: {
      src: "/work/max-estates-flow.mp4",
      poster: "/work/max-estates-flow.jpg",
      caption: "A guard checks two alerts: one tap, a short Undo window, then a one-tap reason. Demo data with made-up camera names.",
      label: "Watch a guard check an alert (16 s)",
    },
    gallery: [
      {
        src: "/work/max-estates-tv.jpg",
        alt: "Wall-TV view: a red banner reading 15 alerts need checking above the main camera and a strip of eight camera tiles",
        caption: "The wall-TV view: one line the whole room can read. The cameras show a test pattern here, not real footage.",
      },
      {
        src: "/work/max-estates-history.jpg",
        alt: "Alert history with filters by date, status and type; checked alerts show who checked them and the reason",
        caption: "Alert history: every alert, who checked it and why, with filters, print and download.",
      },
      {
        src: "/work/max-estates-analytics.jpg",
        alt: "Analytics page: a plain-words summary of the week's alerts above six number tiles",
        caption: "Analytics in plain words for the manager: what happened, how fast guards checked, and patrols kept.",
      },
      {
        src: "/work/max-estates-patrol.jpg",
        alt: "Patrol page: a day timeline for each checkpoint showing rounds made and missed",
        caption: "Patrol timers: rounds made and missed at each checkpoint, by day and night.",
      },
    ],
    problem:
      "An AI camera box could spot intrusions, falls, animals and empty posts, but nobody could act on those alerts. Guards needed one screen they could use half-asleep, and management needed to know whether the patrol route was actually walked.",
    approach: [
      "Made it for guards: one button to check an alert, six seconds to undo a mis-tap, and a wall-TV view that shows ALL CLEAR or how many alerts are waiting.",
      "Added patrol timers that notice when nobody has passed a camera, with Excel, CSV and PDF reports.",
      "Gave head office a view-only sign-in over the private network.",
    ],
    outcome: [
      "I installed it on the guard-room PC. The guard team has used it daily since September 2026.",
      "I support it remotely.",
    ],
    architecture:
      "AI box → HTTP callback → Node.js on the guard-room PC → SQLite → guard screen and reports. It installs from a desktop icon and starts on boot.",
    tech: ["Node.js", "SQLite", "HTTP callbacks"],
  },
  {
    slug: "construction-erp",
    title: "Construction ERP modernisation",
    short: "Modernised a decade-old system used by about 20 companies. One slow page went from 15.6 s to 2.4 s.",
    context: "ProjAuto · part-time contract, Mar 2026 – present",
    status: "Live",
    role: "Team lead: 711 of 1,100 commits, and I mentor five developers.",
    result: "One list page 15.6 s → 2.4 s (175 → 12 queries). Tests 0 → 1,435. Six CI/CD pipelines.",
    stats: [
      { n: "711 / 1,100", l: "commits written by me" },
      { n: "0 → 1,435", l: "automated tests" },
      { n: "15.6s → 2.4s", l: "one list page" },
    ],
    problem: "Pages took tens of seconds, companies could reach each other's data, and nobody could change the code safely.",
    approach: [
      "Audited 53 list endpoints and found 39 with N+1 queries, then fixed the worst first. The user list went from 30 s to 2.5 s.",
      "Closed the holes that let one company reach another's data, in eight services.",
      "Built six CI/CD pipelines from nothing, and a phone app that turned a paper timesheet into a 30-second action.",
    ],
    outcome: ["The code went from 631k lines to 156k, with 1,435 automated tests where there were none.", "I mentor five developers on the team."],
    architecture: "Spring Boot 3 and React, one system shared by many companies, with guarded production deploys and a React Native field app.",
    tech: ["Java 17", "Spring Boot", "React", "React Native"],
  },
  {
    slug: "lead-reply-agent",
    title: "AI lead-reply agent",
    short: "Answers property leads in English, Hindi or Hinglish, books a call, and hands the chat to a person when it isn't sure.",
    context: "Demo for a made-up Dehradun housing project · Nov 2026",
    status: "Live demo",
    role: "I wrote the brief and made the product calls. The code was written with Claude; the repo says who wrote what.",
    result: "20 of 20 scripted test conversations pass, including voice notes, prompt injection and repeated messages.",
    stats: [
      { n: "20 / 20", l: "test conversations pass" },
      { n: "~3 s", l: "to reply" },
      { n: "₹0", l: "to run, on free tiers" },
    ],
    image: {
      src: "/work/lead-reply.jpg",
      alt: "Chat page of the demo: the assistant greets a lead and offers suggested questions in English and Hindi",
      width: 1600,
      height: 1000,
      caption: "The chat page. The business is made up.",
    },
    links: [
      { label: "Try the demo", href: "https://lead-reply-agent.gta6-india.workers.dev" },
      { label: "Code", href: "https://github.com/AnirudhChandan/lead-reply-agent" },
    ],
    problem:
      "Property leads message at all hours and a slow reply loses them. The owner also needs to see whether a bot is worth paying for.",
    approach: [
      "The model must return JSON that matches a schema, and the code checks it again. A bad answer hands off instead of sending junk.",
      "It answers only from the business's facts file, so it never invents a price, offer or date.",
      "Every message carries a unique id, so a webhook delivered three times still gets one reply.",
    ],
    outcome: [
      "20/20 scripted conversations pass (70 checks), in English, Hindi and Hinglish, two of them with real voice clips.",
      "The owner page shows reply time, booking rate, handoffs and AI cost per lead.",
    ],
    architecture:
      "Chat page → Cloudflare Worker → Workers AI (a Gemma model, Whisper for voice notes) → JSON checked against the schema → D1. A cron job sends one polite follow-up to quiet leads.",
    tech: ["Cloudflare Workers", "D1 (SQLite)", "Workers AI", "JSON schema"],
    github: "https://github.com/AnirudhChandan/lead-reply-agent",
  },
  {
    slug: "linaker-motel",
    title: "Art Deco motel website",
    short: "A scroll-through website for a 1936 motel in Victoria, Australia: you walk up the drive to the door, then pick a room.",
    context: "Linaker Art Deco Motel, Beechworth · Dec 2026",
    status: "Preview",
    role: "Design and build, including the 3D scenes, rendered from Blender scripts.",
    result: "Preview is up for the owner's review. Not launched yet: the copy and room facts wait on his sign-off.",
    image: {
      src: "/work/linaker.jpg",
      alt: "Motel website hero: a misty tree-lined drive leading to a 1936 building, with the name LINAKER and a Check dates button",
      width: 1600,
      height: 1000,
      caption: "The first scene of the walk. Preview site, not launched.",
    },
    links: [{ label: "Open the preview", href: "https://linaker-preview.gta6-india.workers.dev" }],
    problem: "The motel's old site was a dated brochure. The owner wants more direct bookings from people who find Beechworth online.",
    approach: [
      "Scrolling walks you from the gate to the front door, then down the corridor of rooms, in frames rendered from Blender.",
      "Every room, event and price lives in one data file the owner can edit.",
      "A plain mode without the 3D, and pages for groups, access and special occasions.",
    ],
    outcome: ["The preview is live for the owner's review. It is not launched, and some facts on it are still drafts."],
    architecture: "Astro static site; Blender scripts render the walk frames; a small Cloudflare Worker stores sign-ups in KV.",
    tech: ["Astro", "Blender (Python)", "Cloudflare Workers"],
  },
  {
    slug: "living-building",
    title: "“Living Building” 3D website",
    short: "A website for a security-systems installer where scrolling builds one house, system by system: network, cameras, entry, fire.",
    context: "ADISPL, Dehradun · Nov 2026",
    status: "Preview",
    role: "Design and build: the 3D model, the scroll scenes and the pages.",
    result: "28 pages in English and Hindi. The preview is up; not launched on the client's domain yet.",
    image: {
      src: "/work/adispl.jpg",
      alt: "3D cut-away house with orange wedges showing where each camera points, beside a panel of camera ranges",
      width: 1600,
      height: 800,
      caption: "The cameras scene: where each camera points and how far it sees. Logos removed.",
    },
    links: [{ label: "Open the preview", href: "https://adispl-preview.gta6-india.workers.dev" }],
    problem: "A systems integrator's clients can't picture what they are buying: the cables, cameras and readers end up inside walls.",
    approach: [
      "One 3D building that reveals one system at a time as you scroll, with real figures such as rack size, recorder channels and camera range.",
      "A switch shows what the cameras see at night.",
      "Every page in English and Hindi.",
    ],
    outcome: ["28 pages in English and Hindi, live on a preview address for the client's review. Not launched on adispl.in yet."],
    architecture: "Astro pages; a three.js scene loads one compressed building model and moves the camera with the scroll.",
    tech: ["Astro", "three.js", "Blender"],
  },
  {
    slug: "wedding-photos",
    title: "Wedding photo QR app",
    short: "Guests scan a QR code at the venue, add photos and videos, and see everyone else's, with no app or login.",
    context: "A family wedding, 13 Dec 2026",
    status: "Live",
    role: "Built and deployed it myself on Cloudflare's free tier.",
    result: "Live for the wedding. The worst-case cloud bill is capped at about $0.45 a month.",
    image: {
      src: "/work/wedding-photos.jpg",
      alt: "Phone screen of the guest gallery with a few test uploads",
      width: 1600,
      height: 1000,
      caption: "The guest gallery with test uploads. The family's name is removed.",
    },
    problem: "Paid wedding-photo apps cost about ₹7,000. The family wanted ₹0, and no app or sign-up for guests.",
    approach: [
      "Every upload reserves its bytes in D1 before it is written to R2, so storage can never pass a 40 GB cap.",
      "Daily limits per network stop one phone from flooding it, and uploads close a week after the wedding.",
      "A private link lets the family delete photos and download every original into a folder.",
    ],
    outcome: ["Live. An automated test passed against the live site, and the cap and limits were confirmed there."],
    architecture: "Phone browser → Cloudflare Worker → R2 for photos, D1 for byte counters → gallery and an LED-wall slideshow.",
    tech: ["Cloudflare Workers", "R2", "D1"],
  },
];

// Linked in one line under the cards; each still has its own page.
export const also: CaseStudy[] = [
  {
    slug: "document-workflow",
    title: "Document workflow platform",
    short: "Checks a shipment's paperwork against itself and sends only the doubtful cases to a person.",
    context: "Client work for a shipping-software company · 2026",
    stats: [
      { n: "412", l: "automated tests" },
      { n: "13", l: "document types" },
      { n: "0", l: "engine changes for a 2nd industry" },
    ],
    problem:
      "Customers receive shipping paperwork as PDFs, scans and spreadsheets, and someone has to check that the documents for one shipment agree with each other.",
    approach: [
      "Put the checking rules in a settings file the customer can edit, so a new rule needs no deployment.",
      "Kept each customer's data apart in the database itself, so a query that forgets to filter returns nothing.",
      "Made AI optional. It never decides alone, and every human override is recorded with a reason.",
    ],
    outcome: [
      "When the client changed direction after the demo, a whole second area (purchase orders, goods receipts and invoices) was added through settings alone.",
    ],
    architecture: "Ingest → classify → extract → validate → review only when needed → deliver.",
    tech: ["Python", "FastAPI", "PostgreSQL", "Celery", "Docker"],
  },
  {
    slug: "pydb",
    title: "PyDB",
    short: "A small database I wrote to learn how they work. It survives being killed mid-write.",
    context: "Open source · my own project",
    problem: "I wanted to understand what a database does between a SQL statement and the disk, so instead of using one I built one.",
    approach: [
      "Stored data in fixed 8 KB pages, with B-Tree indexes for fast lookups.",
      "Saved every insert to a write-ahead log before counting it as done.",
      "Made checkpoints write a new file and swap it in, so the data file is never half-written.",
    ],
    outcome: [
      "Tests kill the writer mid-workload and mid-checkpoint, and no confirmed insert is lost.",
      "The first version failed that test and lost every committed write. The fix is on the blog.",
      "A TypeScript B+Tree built on the same ideas runs live in the Lab.",
    ],
    architecture: "Insert → log start → change pages in memory → log commit. On restart, redo every committed insert since the last checkpoint and drop the rest.",
    tech: ["Python", "B-Tree", "WAL", "pytest", "CI"],
    github: "https://github.com/AnirudhChandan/PyDB",
  },
  {
    slug: "nexus-chat",
    title: "Nexus Chat",
    short: "A real-time chat backend that stays responsive when the database slows down.",
    context: "Open source · my own project",
    problem: "Real-time chat has to stay responsive when write volume spikes or the database slows down.",
    approach: [
      "A queue separates receiving messages from saving them.",
      "Read receipts collect in Redis and save in 10-second batches.",
      "Video calls use WebRTC, with the socket server only connecting the two people.",
    ],
    outcome: ["About 99% fewer read-receipt writes.", "The socket layer never waits on the database."],
    architecture: "Socket.IO gateway → BullMQ → worker → range-partitioned Postgres. Receipts → Redis → batched flush.",
    tech: ["Node.js", "Socket.IO", "PostgreSQL", "Redis", "BullMQ", "WebRTC"],
    github: "https://github.com/AnirudhChandan/nexus-chat",
  },
];

export const works = [...proof, ...also];
