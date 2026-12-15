const CACHE = "pasvex-timer";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener("install", (e) => {
	e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const fresh = (url) =>
	Promise.race([
		fetch(url, { cache: "no-store" }),
		new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 4000)),
	]);

self.addEventListener("fetch", (e) => {
	const req = e.request;
	const url = new URL(req.url);
	if (req.method !== "GET" || url.origin !== location.origin) return;
	url.search = "";
	const key = req.mode === "navigate" ? new URL("./", location.href).href : url.href;
	e.respondWith(
		fresh(url.href)
			.then((res) => {
				if (res.ok) {
					const copy = res.clone();
					caches.open(CACHE).then((c) => c.put(key, copy));
				}
				return res;
			})
			.catch(() => caches.match(key).then((hit) => hit || caches.match(new URL("./", location.href).href))),
	);
});
