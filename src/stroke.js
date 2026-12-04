// Font NÉT ĐƠN: bút chỉ đi qua mỗi nét đúng một lần, không có viền hai lớp.
//  - NATURAL: chữ viết tay thật (EMS / Mistral SingleLine, OFL). Font gốc chỉ có Latin-1 nên dấu tiếng Việt
//    được ghép lại bằng chính hình dấu lấy từ font đó (é è õ â ă ö), cộng dấu hỏi / móc / chấm tự dựng.
//  - HERSHEY: chữ in nét đơn kỹ thuật (public domain), dùng khi cần chữ thật gọn.
// Toạ độ chung của hai loại: y hướng xuống, đường cơ sở y=22, đỉnh chữ hoa y=1, x tính theo cùng đơn vị.
const BASE=22,SPACE=9,GAP=2.4;
const U={ACUTE:'́',GRAVE:'̀',TILDE:'̃',HOOK:'̉',CIRC:'̂',BREVE:'̆',HORN:'̛',DOT:'̣',DIAER:'̈'};
const TONES={[U.ACUTE]:'acute',[U.GRAVE]:'grave',[U.TILDE]:'tilde',[U.HOOK]:'hook'};
const clone=ss=>ss.map(a=>a.map(p=>p.slice()));
const bounds=ss=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const s of ss)for(const p of s){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}return{x0,x1,y0,y1}};
const put=(ss,dx,dy)=>ss.map(a=>a.map(p=>[p[0]+dx,p[1]+dy]));
// (x, đỉnh) của chữ: x là tâm của nửa trên. PHẢI giống hàm anchor() trong tools/make_natural.py
function anchor(ss){const ps=ss.flat();let top=1e9;for(const p of ps)top=Math.min(top,p[1]);const band=top+.5*(BASE-top);let lo=1e9,hi=-1e9;for(const p of ps)if(p[1]<=band){lo=Math.min(lo,p[0]);hi=Math.max(hi,p[0])}return[(lo+hi)/2,top]}
const midX=ss=>{const b=bounds(ss);return(b.x0+b.x1)/2};
const cache={};

function pseudo(key,name,F,glyph,adv,space){const gl={},get=ch=>ch in gl?gl[ch]:(gl[ch]=glyph(ch));
return{single:true,key,name,
charToGlyphIndex(ch){return ch===' '||get(ch)?1:0},
getPath(text,x,y,size){const k=size/30,cmds=[];let px=x;for(const ch of text){if(ch===' '){px+=space*k;continue}const g=get(ch);if(!g)continue;
for(const st of g.s)st.forEach((p,i)=>cmds.push({type:i?'L':'M',x:px+p[0]*k,y:y+(p[1]-BASE)*k}));px+=adv(g)*k}return{commands:cmds}}}}

// ---------- chữ viết tay thật + dấu ghép từ chính font ----------
function naturalFont(key){const N=NATURAL[key],sc=N.xh/10.3;
const hook=(M,upper)=>{const a=M.acute,b=bounds(a),H=(b.y1-b.y0)*1.2,cx=midX(a)*.5;
return[[[-.3,-.6],[-.24,-.88],[0,-1],[.24,-.9],[.3,-.66],[.18,-.42],[.04,-.26],[.02,0]].map(q=>[cx+q[0]*H*.95,b.y1+q[1]*H])]};
function glyph(ch){const d=N.g[ch];if(d)return{s:clone(d[1]),adv:d[0]};
const nf=ch.normalize('NFD'),base=nf[0],marks=[...nf.slice(1)];if(!marks.length||!N.g[base])return null;
const known=new Set([...Object.keys(TONES),U.CIRC,U.BREVE,U.HORN,U.DOT,U.DIAER]);if(marks.some(m=>!known.has(m)))return null;
const shape=marks.find(m=>m===U.CIRC||m===U.BREVE),tone=marks.find(m=>TONES[m]),horn=marks.includes(U.HORN),dot=marks.includes(U.DOT),dia=marks.includes(U.DIAER);
const upper=base!==base.toLowerCase(),M=N.m[upper?'up':'lo'];if(!M)return null;
const plainCh=base==='i'&&(tone||dia)?'ı':base,plain=N.g[plainCh];if(!plain)return null;
let s,adv=plain[0];
if(shape){const pc=N.g[(base+shape).normalize('NFC')];if(!pc)return null;s=clone(pc[1]);adv=pc[0]}else s=clone(plain[1]);
const[cx,top0]=anchor(clone(plain[1]));let X=cx,Y=top0,stack=0;
if(shape){const sm=M[shape===U.CIRC?'circ':'breve'];if(!sm)return null;X=cx+midX(sm);Y=bounds(s).y0;stack=1}
if(horn){const r=plain[1].flat().filter(p=>p[1]<=top0+.6*(BASE-top0));if(!r.length)return null;let q=r[0];for(const p of r)if(p[0]>q[0])q=p;
s.push(put([[[-.3,.4],[1.1,-.5],[2.2,-1.8],[2.6,-3.5]].map(p=>[p[0]*sc,p[1]*sc])],q[0],q[1])[0])}
if(tone){const nm=TONES[tone],m=nm==='hook'?hook(M,upper):M[nm];if(!m)return null;
const off=stack?(nm==='acute'?2.1:nm==='grave'?-2.1:0)*sc:0,dy=stack?Y-sc-bounds(m).y1:Y;for(const st of put(m,(stack?X:cx)+off,dy))s.push(st)}
if(dia){if(!M.diaer)return null;for(const st of put(M.diaer,cx,top0))s.push(st)}
if(dot){const b=bounds(s),low=s.flat().filter(p=>p[1]>=BASE-6),x=low.length?(Math.min(...low.map(p=>p[0]))+Math.max(...low.map(p=>p[0])))/2:cx,y=Math.max(BASE,b.y1)+2*sc;s.push([[x-.15,y],[x+.45,y-.5]])}
return{s,adv}}
return pseudo(key,N.name,N,glyph,g=>g.adv,N.g[' ']?N.g[' '][0]:SPACE)}

// ---------- Hershey (in nét đơn) với dấu tự ghép ----------
const HMARKS={ // gốc (0,0) là giữa-đáy dấu, y âm là lên trên
  [U.ACUTE]:[[-1.6,0],[2.6,-4.6]],[U.GRAVE]:[[-2.6,-4.6],[1.6,0]],
  [U.HOOK]:[[-1.8,-3.6],[-.9,-4.9],[.8,-5.1],[1.7,-4],[1.2,-2.9],[.1,-2.2],[.1,-1.2]],
  [U.TILDE]:[[-3.4,-2.2],[-2.4,-3.7],[-1.1,-3.9],[0,-3],[1.1,-2.1],[2.4,-2],[3.4,-3.2]],
  [U.CIRC]:[[-3.2,0],[0,-3.8],[3.2,0]],[U.BREVE]:[[-3.2,-3.4],[-2.2,-1.5],[0,-.7],[2.2,-1.5],[3.2,-3.4]]};
const ABOVE=new Set([U.CIRC,U.BREVE]);
function hersheyFont(key){const F=HERSHEY[key];if(!F)throw new Error('font nét đơn không có: '+key);
const raw=c=>{const g=F.g[c];return g?{s:clone(g[1]),adv:g[0]}:null};const xh=bounds(raw('x').s).y0;
function glyph(ch){const nf=ch.normalize('NFD'),base=nf[0],marks=[...nf.slice(1)];let g;
if(ch==='đ'||ch==='Đ'){g=raw(ch==='đ'?'d':'D');if(!g)return null;const s=g.s,b=bounds(s);
if(ch==='đ'){const up=s.flat().filter(p=>p[1]<=8),sx=up.length?Math.max(...up.map(p=>p[0])):b.x1;s.push([[sx-4,6.2],[sx+2,5.2]])}else{const nr=s.flat().filter(p=>Math.abs(p[1]-11.5)<3.5),sx=nr.length?Math.min(...nr.map(p=>p[0])):b.x0;s.push([[sx-2.5,11.5],[sx+5,11.5]])}return{s,adv:g.adv}}
if(!/^[\x21-\x7e]$/.test(base)||marks.some(m=>!(m in HMARKS)&&m!==U.DOT&&m!==U.HORN))return null;
g=raw(base);if(!g)return null;let s=g.s;const adv=g.adv;if(!marks.length)return{s,adv};
const above=marks.some(m=>TONES[m]||ABOVE.has(m));
if((base==='i'||base==='j')&&above)s=s.filter(a=>Math.max(...a.map(p=>p[1]))>=xh-1.5);
const b=bounds(s),top=b.y0,upper=s.flat().filter(p=>p[1]<=top+(BASE-top)*.4),cx=upper.reduce((a,p)=>a+p[0],0)/(upper.length||1);
const add=(shape,x,y)=>s.push(shape.map(p=>[x+p[0],y+p[1]]));
if(marks.includes(U.HORN)){const r=s.flat().filter(p=>p[1]<=top+(BASE-top)*.6),xr=Math.max(...r.map(p=>p[0]));s.push([[xr-.4,top+3],[xr+2.4,top+1.6],[xr+3.2,top-1.2]])}
const yb=top-GAP;let cap=null;
for(const m of marks)if(ABOVE.has(m)){add(HMARKS[m],cx,yb);cap=yb-4}
const tone=marks.find(m=>TONES[m]);
if(tone){let x=cx,y=yb;if(cap!==null){if(tone===U.ACUTE){x=cx+3.4;y=top-GAP-.6}else if(tone===U.GRAVE){x=cx-3.4;y=top-GAP-.6}else y=cap-1}add(HMARKS[tone],x,y)}
if(marks.includes(U.DOT)){const y=Math.max(BASE,b.y1)+1.6;s.push([[cx-.2,y],[cx+.3,y+1.1]])}
return{s,adv}}
return pseudo(key,F.name,F,glyph,g=>g.adv+.4,F.g[' ']?F.g[' '][0]:SPACE)}

function strokeFont(key){if(cache[key])return cache[key];
return cache[key]=(typeof NATURAL!=='undefined'&&NATURAL[key])?naturalFont(key):hersheyFont(key)}
