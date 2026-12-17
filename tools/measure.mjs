import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const S = import.meta.dirname;
const src = readFileSync(`${S}/template.html`, "utf8");
const code = src.slice(src.indexOf("const LEVEL="), src.indexOf("let ac=null")) + src.slice(src.indexOf("function tone("), src.indexOf("function cue("));
const chainSrc = src.slice(src.indexOf("if(!ac){try{"), src.indexOf("}catch(e){return null}}"));
const page = `<!DOCTYPE html><html><body><script>
let ac,out;
${code}
const RATE=48000;
async function render(k,withChain){
  ac=new OfflineAudioContext(1,RATE*4,RATE);
  if(withChain){${chainSrc.replace("if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)();", "")}}
  else{out=ac.createGain();out.gain.value=.9;out.connect(ac.destination)}
  play(k,0.05);
  return ac.startRendering();
}
async function kweight(buf,small){
  const c=new OfflineAudioContext(1,buf.length,RATE),s=c.createBufferSource();s.buffer=buf;
  let src=s;if(small){for(let i=0;i<2;i++){const f=c.createBiquadFilter();f.type='highpass';f.frequency.value=300;f.Q.value=.707;src.connect(f);src=f}}
  const hs=c.createBiquadFilter();hs.type='highshelf';hs.frequency.value=1500;hs.gain.value=4;
  const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=38;hp.Q.value=.5;
  src.connect(hs).connect(hp).connect(c.destination);s.start();return c.startRendering();
}
function stats(raw,kw){
  const a=raw.getChannelData(0),b=kw.getChannelData(0),W=RATE*.4;let peak=0;for(const x of a)peak=Math.max(peak,Math.abs(x));
  let best=0,acc=0;for(let i=0;i<b.length;i++){acc+=b[i]*b[i];if(i>=W)acc-=b[i-W]*b[i-W];if(i>=W-1)best=Math.max(best,acc/W)}
  return{peak:+(20*Math.log10(peak||1e-9)).toFixed(1),loud:+(-0.691+10*Math.log10(best||1e-12)).toFixed(1)};
}
window.measure=async(withChain,small)=>{const r={};for(const k of Object.keys(SOUNDS)){const raw=await render(k,withChain);const s=stats(raw,await kweight(raw,small));r[k]=small?s.loud:s}return r};
</script></body></html>`;
writeFileSync(`${S}/measure.html`, page);
const plan = [{ eval: "measure(true)", label: "through output chain" }, { eval: "measure(true,true)", label: "through chain, 300 Hz high-pass (small speaker)" }];
console.log(execFileSync("node", [`${S}/shoot.mjs`, `${S}/measure.html`, `${S}/out`, JSON.stringify(plan)], { encoding: "utf8" }));
