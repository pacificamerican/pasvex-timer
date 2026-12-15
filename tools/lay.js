(()=>{const st=document.getElementById('stage').getBoundingClientRect(),z=st.width/1920;
const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:Math.round((r.left-st.left)/z),y:Math.round((r.top-st.top)/z),r:Math.round((r.right-st.left)/z),b:Math.round((r.bottom-st.top)/z)}};
const ids=['#pill','#clock','#sub','#bar','#main','#rst','#hd','#pvlogo','#logo','#masc'],B={};ids.forEach(i=>B[i]=box(i));
const ov=(a,b)=>a.x<b.r&&b.x<a.r&&a.y<b.b&&b.y<a.b,issues=[];
const content=['#pill','#clock','#sub','#bar','#main','#rst'].filter(s=>document.querySelector(s).offsetParent);
for(let i=0;i<content.length;i++)for(let j=i+1;j<content.length;j++)if(ov(B[content[i]],B[content[j]]))issues.push(content[i]+' overlaps '+content[j]);
for(const c of [...content,'#hd'])for(const o of ['#logo','#masc','#pvlogo'])if(ov(B[c],B[o]))issues.push(c+' overlaps '+o);
for(const c of content){const b=B[c];if(b.x<0||b.y<0||b.r>1920||b.b>1080)issues.push(c+' off stage')}
const ck=document.getElementById('clock');for(const el of document.querySelectorAll('#clock,#sub,#pill,#ml,#rl'))if(el.offsetParent&&el.scrollWidth>el.clientWidth+1)issues.push(el.id+' text overflows');
const ink=(()=>{const r=document.createRange();r.selectNodeContents(ck);const b=r.getBoundingClientRect();return{x:Math.round((b.left-st.left)/z),r:Math.round((b.right-st.left)/z)}})();
if(ink.x<0||ink.r>1920)issues.push('clock ink off stage');
const inner=document.getElementById('scene');if(inner.scrollHeight>inner.clientHeight+1)issues.push('scene overflows vertically');
return{scale:+z.toFixed(3),clockInk:ink,main:B['#main'],rst:B['#rst'],clock:B['#clock'],issues}})()
