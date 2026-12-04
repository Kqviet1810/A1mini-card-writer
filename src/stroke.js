// Font nét đơn (Hershey) + tự ghép dấu tiếng Việt. Dùng cho bút: mỗi nét chỉ vẽ một lần.
// Toạ độ Hershey: y hướng xuống, đường cơ sở y=22, đỉnh chữ hoa y=1.
const BASE=22,SPACE=9,GAP=2.4;
const MARKS={ // hình dấu, gốc (0,0) là giữa-đáy dấu, y âm là lên trên
  '́':[[[-1.6,0],[2.6,-4.6]]],
  '̀':[[[-2.6,-4.6],[1.6,0]]],
  '̉':[[[-1.8,-3.6],[-.9,-4.9],[.8,-5.1],[1.7,-4],[1.2,-2.9],[.1,-2.2],[.1,-1.2]]],
  '̃':[[[-3.4,-2.2],[-2.4,-3.7],[-1.1,-3.9],[0,-3],[1.1,-2.1],[2.4,-2],[3.4,-3.2]]],
  '̂':[[[-3.2,0],[0,-3.8],[3.2,0]]],
  '̆':[[[-3.2,-3.4],[-2.2,-1.5],[0,-.7],[2.2,-1.5],[3.2,-3.4]]]};
const TONES=new Set(['́','̀','̉','̃']),ABOVE=new Set(['̂','̆']),DOT='̣',HORN='̛';
const bounds=ss=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const s of ss)for(const p of s){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}return{x0,x1,y0,y1}};
const cache={};
function strokeFont(key){if(cache[key])return cache[key];const F=HERSHEY[key];if(!F)throw new Error('font nét đơn không có: '+key);
const raw=c=>{const g=F.g[c];return g?{s:g[1].map(a=>a.map(p=>p.slice())),adv:g[0]}:null};
const xh=bounds(raw('x').s).y0;
function glyph(ch){const nf=ch.normalize('NFD'),base=nf[0],marks=[...nf.slice(1)];let g;
if(ch==='đ'||ch==='Đ'){g=raw(ch==='đ'?'d':'D');if(!g)return null;let s=g.s.map(a=>a.map(p=>p.slice()));const b=bounds(s);
if(ch==='đ'){const up=s.flat().filter(p=>p[1]<=8),sx=up.length?Math.max(...up.map(p=>p[0])):b.x1;s.push([[sx-4,6.2],[sx+2,5.2]])}else{const nr=s.flat().filter(p=>Math.abs(p[1]-11.5)<3.5),sx=nr.length?Math.min(...nr.map(p=>p[0])):b.x0;s.push([[sx-2.5,11.5],[sx+5,11.5]])}return{s,adv:g.adv}}
if(!/^[\x21-\x7e]$/.test(base)||marks.some(m=>!(m in MARKS)&&m!==DOT&&m!==HORN))return null;
g=raw(base);if(!g)return null;let s=g.s.map(a=>a.map(p=>p.slice())),adv=g.adv;if(!marks.length)return{s,adv};
const hasAbove=marks.some(m=>TONES.has(m)||ABOVE.has(m));
if((base==='i'||base==='j')&&hasAbove)s=s.filter(a=>Math.max(...a.map(p=>p[1]))>=xh-1.5); // bỏ chấm trên chữ i
let b=bounds(s),top=b.y0;const upper=s.flat().filter(p=>p[1]<=top+(BASE-top)*.4),cx=upper.reduce((a,p)=>a+p[0],0)/(upper.length||1);
const put=(shape,x,y)=>s.push(shape.map(a=>[x+a[0],y+a[1]]));
if(marks.includes(HORN)){const r=s.flat().filter(p=>p[1]<=top+(BASE-top)*.6),xr=Math.max(...r.map(p=>p[0]));s.push([[xr-.4,top+3],[xr+2.4,top+1.6],[xr+3.2,top-1.2]])}
let yb=top-GAP,cap=null;
for(const m of marks)if(ABOVE.has(m)){put(MARKS[m][0],cx,yb);cap=yb-4}
const tone=marks.find(m=>TONES.has(m));
if(tone){const shape=MARKS[tone][0];let x=cx,y=yb;if(cap!==null){if(tone==='́'){x=cx+3.4;y=top-GAP-.6}else if(tone==='̀'){x=cx-3.4;y=top-GAP-.6}else y=cap-1}s.push(shape.map(p=>[x+p[0],y+p[1]]))}
if(marks.includes(DOT)){const y=Math.max(BASE,b.y1)+1.6;s.push([[cx-.2,y],[cx+.3,y+1.1]])}
return{s,adv}}
const gl={};const get=ch=>ch in gl?gl[ch]:(gl[ch]=glyph(ch));
const font={single:true,key:key,name:F.name,
charToGlyphIndex(ch){return get(ch)?1:0},
getPath(text,x,y,size){const k=size/30,cmds=[];let px=x;for(const ch of text){if(ch===' '){px+=(F.g[' ']?F.g[' '][0]:SPACE)*k;continue}const g=get(ch);if(!g)continue;
for(const st of g.s){st.forEach((p,i)=>cmds.push({type:i?'L':'M',x:px+p[0]*k,y:y+(p[1]-BASE)*k}))}px+=(g.adv+.4)*k}return{commands:cmds}}};
return cache[key]=font}
