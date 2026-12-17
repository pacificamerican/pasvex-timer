import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [, , file, outDir, planJson, W = "1920", H = "1080", touch = ""] = process.argv;
let server = null, target = /^https?:/.test(file) ? file : "file://" + file;
if (file.startsWith("serve:")) {
	const root = file.slice(6), types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
	server = createServer((req, res) => {
		const p = root + (decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
		if (process.env.OFFLINE && existsSync(root + "/.offline")) { req.socket.destroy(); return; }
		if (!p.startsWith(root) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
		res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" }); res.end(readFileSync(p));
	});
	await new Promise((r) => server.listen(0, "127.0.0.1", r));
	target = `http://127.0.0.1:${server.address().port}/`;
}
const plan = JSON.parse(planJson);
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
	"--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`,
	`--window-size=${W},${H}`, "--autoplay-policy=no-user-gesture-required", "--mute-audio", "about:blank",
], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 50 && !ws; i++) {
	await sleep(200);
	try {
		const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === "page");
		if (t) ws = new WebSocket(t.webSocketDebuggerUrl);
	} catch {}
}
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
	const m = JSON.parse(e.data);
	if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send("Emulation.setDeviceMetricsOverride", { width: +W, height: +H, deviceScaleFactor: 1, mobile: !!touch });
if (touch) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 10 });
await send("Page.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: `
window.__snd=[];
const _s=OscillatorNode.prototype.start;
OscillatorNode.prototype.start=function(when){this.__t=when;window.__snd.push({at:+(when-this.context.currentTime).toFixed(2),f:Math.round(this.frequency.value),wall:Math.round(performance.now())});return _s.apply(this,arguments)};
const _p=OscillatorNode.prototype.stop;
OscillatorNode.prototype.stop=function(when){if(when===undefined){window.__stopped=(window.__stopped||0)+1;(window.__early=window.__early||[]).push({f:Math.round(this.frequency.value),lead:+((this.__t-this.context.currentTime)*1000).toFixed(1)})}return _p.apply(this,arguments)};
` });
await send("Page.navigate", { url: target });
await sleep(1500);
const log = [];
const center = async (sel) => evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
for (const step of plan) {
	if (step.key) {
		const k = step.key, named = k.length > 1, code = named ? k : k === " " ? "Space" : "Key" + k.toUpperCase();
		const vk = k === "ArrowRight" ? 39 : k === " " ? 32 : k.toUpperCase().charCodeAt(0);
		await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(named ? {} : { text: k }) });
		await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk });
	}
	if (step.focus) await evaluate(`document.querySelector(${JSON.stringify(step.focus)}).focus();1`);
	if (step.click) {
		const [x, y] = await center(step.click);
		await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
		await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
	}
	if (step.tap) {
		const [x, y] = await center(step.tap);
		await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
		await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
	}
	if (step.down) {
		const [x, y] = await center(step.down);
		if (touch) await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
		else await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
		globalThis.lastPt = [x, y];
	}
	if (step.moveOff) {
		const [x, y] = [globalThis.lastPt[0], globalThis.lastPt[1] - 300];
		if (touch) await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
		else await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left" });
		globalThis.lastPt = [x, y];
	}
	if (step.up) {
		const [x, y] = globalThis.lastPt;
		if (touch) await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
		else await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
	}
	if (step.write) writeFileSync(step.write[0], step.write[1]);
	if (step.reload) await send("Page.reload", {});
	if (step.lifecycle) await send("Page.setWebLifecycleState", { state: step.lifecycle });
	if (step.wait) await sleep(step.wait);
	if (step.eval) log.push(`${step.label || "eval"}: ${JSON.stringify(await evaluate(step.eval))}`);
	if (step.shot) {
		const r = await send("Page.captureScreenshot", { format: "jpeg", quality: 80 });
		writeFileSync(join(outDir, step.shot + ".jpg"), Buffer.from(r.result.data, "base64"));
		log.push(`shot ${step.shot}`);
	}
}
console.log(log.join("\n"));
ws.close();
chrome.kill();
if (server) server.close();
process.exit(0);
