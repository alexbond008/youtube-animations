// Shared helpers for the p1_lane scenes (AI layer of the graphics spec).
const Q = new URLSearchParams(location.search);
const W = +(Q.get('w')||1920), H = +(Q.get('h')||1080);
const stage = document.getElementById('stage');
stage.style.width = W+'px'; stage.style.height = H+'px';
const svg = document.getElementById('svg');
svg.setAttribute('width',W); svg.setAttribute('height',H); svg.setAttribute('viewBox',`0 0 ${W} ${H}`);

const C = {bg:'#0E0E10',card:'#16161A',border:'#2A2A30',text:'#F5F5F7',sec:'#A1A1AA',dim:'#6B6B75',
  acc:'#D97757',blue:'#4DA3FF',green:'#3DDC97',red:'#FF5A4E',amber:'#F5B800',row:'#1F1F25',edge:'#3A3A44'};
const NS='http://www.w3.org/2000/svg';
function el(tag, attrs={}, parent=svg){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);parent.appendChild(e);return e;}
function txt(parent, s, attrs){const e=el('text',attrs,parent);e.textContent=s;return e;}
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,u)=>a+(b-a)*u;
function bez(x1,y1,x2,y2){return function(x){if(x<=0)return 0;if(x>=1)return 1;let t=x;for(let i=0;i<12;i++){const cx=3*x1*t*(1-t)**2+3*x2*t*t*(1-t)+t**3-x;const dx=3*x1*(1-t)**2+6*(x2-x1)*t*(1-t)+3*(1-x2)*t*t;if(Math.abs(dx)<1e-6)break;t-=cx/dx;t=clamp(t);}return 3*y1*t*(1-t)**2+3*y2*t*t*(1-t)+t**3;}}
const ease=bez(.2,.8,.2,1);
const easeIO=bez(.65,0,.35,1);
const FR=1001/30000;
const prog=(t,s,d)=>clamp((t-s)/d);
const E=(t,s,d)=>ease(prog(t,s,d));
// "lands at" helper: entrance of d seconds that finishes exactly at time `land`
const L_IN=(t,land,d=0.33)=>E(t,land-d,d);
function mix(hexA,hexB,u){const a=parseInt(hexA.slice(1),16),b=parseInt(hexB.slice(1),16);const r=Math.round(lerp(a>>16,b>>16,u)),g=Math.round(lerp((a>>8)&255,(b>>8)&255,u)),bl=Math.round(lerp(a&255,b&255,u));return '#'+((1<<24)+(r<<16)+(g<<8)+bl).toString(16).slice(1);}
const defs=el('defs');
defs.innerHTML=`
<filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="20" stdDeviation="30" flood-color="#000" flood-opacity=".55"/></filter>
<filter id="shadowS" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#000" flood-opacity=".5"/></filter>
<radialGradient id="glow"><stop offset="0" stop-color="${C.acc}" stop-opacity=".5"/><stop offset=".5" stop-color="${C.acc}" stop-opacity=".15"/><stop offset="1" stop-color="${C.acc}" stop-opacity="0"/></radialGradient>
`;
// pop transform: scale 0.92->1 around (cx,cy)
function popT(cx,cy,p,extra=''){const s=lerp(0.92,1,p);return `translate(${cx},${cy}) scale(${s}) ${extra}`;}
function card(parent,x,y,w,h,attrs={}){return el('rect',Object.assign({x,y,width:w,height:h,rx:16,fill:C.card,stroke:C.border,'stroke-width':1,filter:'url(#shadow)'},attrs),parent);}
function fontsReady(){return (async()=>{await Promise.all(['400','500','600','700','800'].map(w=>document.fonts.load(w+' 20px Inter')).concat([document.fonts.load('400 20px JBM'),document.fonts.load('500 20px JBM')]));await document.fonts.ready;return true;})();}
