import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const S = import.meta.dirname, site = `${S}/test-site`;
const st = readFileSync(`${S}/st.js`, "utf8").trim();
const t0 = "((performance.now())/1000).toFixed(1)+'s'";
const probe = `[${t0},window.__mark||'',document.querySelector('#tapnote').hidden?'':'TAP NOTE',${st}]`;
const run = (name, plan, env = {}) => {
	console.log(`\n=== ${name}`);
	const p = plan.map((s) => ({ ...s, eval: s.eval === "st" ? probe : s.eval }));
	console.log(execFileSync("node", [`${S}/shoot.mjs`, `serve:${site}`, `${S}/out`, JSON.stringify(p), "1920", "1080", "touch"], { encoding: "utf8", timeout: 300000, env: { ...process.env, ...env } }));
};
const ver = JSON.parse(readFileSync(`${site}/version.json`, "utf8")).build;
const which = process.argv[2];
const sw = "navigator.serviceWorker.ready.then(r=>!!r.active)";
if (which === "update") run("self-update after a practice (practice 3 s / swap 8 s)", [
	{ wait: 1000, eval: sw, label: "service worker active" },
	{ eval: "fetch('manifest.webmanifest').then(r=>r.json()).then(m=>m.display+' '+m.icons.length+' icons')", label: "manifest" },
	{ eval: "window.__mark='old page';1" },
	{ tap: "#main", wait: 1000, eval: "st", label: "practice running" },
	{ write: [`${site}/version.json`, JSON.stringify({ build: "newer" })], wait: 2600, eval: "st", label: "time's up (version.json now newer)" },
	{ wait: 3500, eval: "st", label: "after update check (page should have reloaded)" },
	{ eval: "localStorage.getItem('pasvex-timer-resume')", label: "saved state cleared" },
	{ wait: 3000, eval: "st", label: "swap continues" },
	{ wait: 2500, eval: "st", label: "next practice started by itself" },
	{ write: [`${site}/version.json`, JSON.stringify({ build: ver }) + "\n"] },
]);
if (which === "same") run("no update when version unchanged", [
	{ eval: "window.__mark='same page';1" },
	{ tap: "#main", wait: 7500, eval: "st", label: "4.5 s into swap" },
]);
if (which === "noautoplay") run("reload without autoplay permission", [
	{ tap: "#main", wait: 1000 },
	{ write: [`${site}/version.json`, JSON.stringify({ build: "newer2" })], wait: 6200, eval: "st", label: "after reload (sound blocked?)", shot: "tapnote" },
	{ tap: "#clock", wait: 600, eval: "st", label: "after a tap" },
	{ write: [`${site}/version.json`, JSON.stringify({ build: ver }) + "\n"] },
], { NOAUTOPLAY: "1" });
if (which === "offline") run("offline reload uses the cached copy", [
	{ wait: 1500, eval: sw, label: "service worker active" },
	{ reload: true, wait: 1500, eval: "!!navigator.serviceWorker.controller", label: "controlled after reload" },
	{ write: [`${site}/.offline`, ""], reload: true, wait: 6000, eval: "st", label: "reloaded with server unreachable" },
	{ eval: "(()=>{require=0})", label: "noop" },
], { OFFLINE: "1" });
