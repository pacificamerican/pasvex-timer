import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const S = import.meta.dirname;
const st = readFileSync(`${S}/st.js`, "utf8").trim(), lay = readFileSync(`${S}/lay.js`, "utf8").trim();
const snd = "window.__snd.splice(0).map(s=>s.at).join(' ')";
const t0 = "(window.__t0=window.__t0||performance.now(),((performance.now()-window.__t0)/1000).toFixed(1)+'s')";
const run = (name, file, plan, W = 1920, H = 1080, touch = "") => {
	console.log(`\n=== ${name} (${W}x${H}${touch ? " touch" : ""})`);
	const p = plan.map((s) => ({ ...s, eval: s.eval === "st" ? `[${t0},${st}]` : s.eval === "lay" ? lay : s.eval === "snd" ? snd : s.eval }));
	console.log(execFileSync("node", [`${S}/shoot.mjs`, file, `${S}/out`, JSON.stringify(p), String(W), String(H), touch], { encoding: "utf8", timeout: 300000 }));
};
const which = process.argv[2];
const real = `${S}/../docs/index.html`, fast = `${S}/test-fast.html`, tiny = `${S}/test-tiny.html`;
if (which === "cycles") run("two full cycles, practice 3 s / swap 6 s", tiny, [
	{ eval: "st", label: "ready" },
	{ tap: "#main", wait: 1000, eval: "st", label: "practice 1" },
	{ wait: 2500, eval: "st", label: "time's up 1" },
	{ wait: 4000, eval: "st", label: "swap 1" },
	{ wait: 2000, eval: "st", label: "practice 2 (auto)" },
	{ wait: 3000, eval: "st", label: "time's up 2" },
	{ wait: 4000, eval: "st", label: "swap 2" },
	{ wait: 2000, eval: "st", label: "practice 3 (auto)" },
	{ eval: "window.__snd.map(s=>(s.wall/1000).toFixed(1)+'s:'+s.at).length", label: "oscillators scheduled" },
], 1920, 1080, "touch");
if (which === "sounds") run("sound schedule from start (real lengths)", real, [
	{ click: "#main", wait: 400 }, { eval: "[...new Set(window.__snd.map(s=>Math.round(s.at)))].join(' ')", label: "cue times (s from now, rounded)" },
]);
if (which === "swap") run("swap phase, pause/resume, fast forward", fast, [
	{ click: "#main", wait: 300 }, { key: "ArrowRight", wait: 200 }, { key: "ArrowRight", wait: 200, eval: "st", label: "ff x2 (0:12)" },
	{ key: "ArrowRight", wait: 400, eval: "st", label: "ff x3 -> time's up" }, { eval: "lay", label: "layout time's up", shot: "s-over" },
	{ wait: 4200, eval: "st", label: "swap" }, { eval: "lay", label: "layout swap", shot: "s-swap" },
	{ key: " ", wait: 300, eval: "st", label: "pause in swap" }, { eval: "lay", label: "layout paused swap", shot: "s-swap-paused" },
	{ wait: 2500, eval: "st", label: "2.5 s later" },
	{ key: " ", wait: 300, eval: "st", label: "resume in swap" },
	{ wait: 1200, eval: "st", label: "1.2 s later" },
	{ key: "ArrowRight", wait: 300, eval: "st", label: "ff in swap (0:12)" }, { eval: "snd", label: "sounds" },
	{ wait: 2000, eval: "st", label: "get ready" }, { eval: "lay", label: "layout get ready", shot: "s-getready" },
	{ key: "ArrowRight", wait: 300, eval: "st", label: "ff -> next practice" },
	{ key: " ", wait: 300 }, { key: "ArrowRight", wait: 300 }, { key: "ArrowRight", wait: 300 }, { key: "ArrowRight", wait: 300, eval: "st", label: "ff x3 while paused" },
	{ key: "r", wait: 300, eval: "st", label: "R key (immediate)" },
]);
if (which === "hold") for (const touch of ["", "touch"]) run("tap pause, hold restart", fast, [
	{ down: "#main", wait: 150 }, { up: true, wait: 300, eval: "st", label: "tap Start" },
	{ down: "#main", wait: 150 }, { up: true, wait: 300, eval: "st", label: "tap Pause (one tap)" },
	{ down: "#main", wait: 150 }, { up: true, wait: 300, eval: "st", label: "tap Resume" },
	{ down: "#rst", wait: 300 }, { up: true, wait: 300, eval: "st", label: "short tap Restart (nudge only)" },
	{ down: "#rst", wait: 1000, eval: "st", label: "holding Restart 1 s", shot: `h-holding${touch}` }, { up: true, wait: 1500, eval: "st", label: "lifted at 1 s, 1.5 s later" },
	{ down: "#rst", wait: 600 }, { moveOff: true, wait: 2000, eval: "st", label: "slid off at 0.6 s, 2 s later" }, { up: true, wait: 200, eval: "st", label: "after lift" },
	{ down: "#rst", wait: 2300, eval: "st", label: "held Restart 2.3 s" }, { up: true, wait: 300, eval: "st", label: "after lift" },
	{ down: "#main", wait: 150 }, { up: true, wait: 300 }, { down: "#main", wait: 150 }, { up: true, wait: 300, eval: "st", label: "start then tap pause" },
	{ down: "#rst", wait: 2300, eval: "st", label: "held Restart while paused" }, { up: true, wait: 200 },
], 1920, 1080, touch);
if (which === "small") for (const [W, H] of [[1920, 1080], [1280, 720], [1024, 768], [800, 1280]]) run(`layout ${W}`, fast, [
	{ eval: "lay", label: "ready", shot: `L-ready-${W}` },
	{ tap: "#main", wait: 300, eval: "lay", label: "running" },
	{ key: "ArrowRight", wait: 200 }, { key: "ArrowRight", wait: 200 }, { key: "ArrowRight", wait: 400, eval: "lay", label: "time's up", shot: `L-over-${W}` },
	{ wait: 4200, eval: "lay", label: "swap", shot: `L-swap-${W}` },
	{ down: "#rst", wait: 1000, eval: "lay", label: "swap + holding restart", shot: `L-hold-${W}` }, { up: true, wait: 300 },
	{ tap: "#main", wait: 300, eval: "lay", label: "paused swap", shot: `L-paused-${W}` },
], W, H, "touch");
