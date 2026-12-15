import { readFileSync, writeFileSync } from "node:fs";
const [, , dir, out, practice, swap] = process.argv;
const r = (f) => readFileSync(`${dir}/${f}`, "utf8").trim();
let h = r("template.html").split("__FONT__").join(r("font.css")).split("__LOGO__").join(r("logo.txt")).split("__MASC__").join(r("masc.txt")).split("__PVLOGO__").join(r("pvlogo.txt")).split("__DAY__").join(r("day.css").replace("opacity:0;", ""));
h = h.split("__BUILD__").join(process.env.BUILD || "dev");
if (practice) h = h.replace("const PRACTICE=10*60*1000,SWAP=2*60*1000,", `const PRACTICE=${practice},SWAP=${swap},`);
writeFileSync(out, h);
console.log(out, h.length);
