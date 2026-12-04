const $=id=>document.getElementById(id),Q=s=>[...document.querySelectorAll(s)];
const NUM=['cw','ch','cx','cy','fx','fy','fw','fh','size','nib','rot','ox','oy','zref','press','lift','vd','vt','acc','from','to','batch'];
const S={font:'single:greatvibes',fill:0,card:0,ink:'#1c2454',cur:0,wrap:true,theme:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'};
const SINGLE=[...['greatvibes','allure','invite','alexbrush','decorous','brush','society','dancing','charm','bird','casual','delight','mistral'].filter(k=>NATURAL[k]).map(k=>['single:'+k,NATURAL[k].name+' · '+NATURAL[k].desc]),['single:futural','Chữ in kỹ thuật (nét đơn)']];
const validFont=k=>k==='custom'||!!FONTDATA[k]||SINGLE.some(f=>f[0]===k);
const FONTS=[['DancingScript','Chữ múa'],['GreatVibes','Great Vibes'],['Charm','Charm'],['Charmonman','Charmonman'],['AlexBrush','Alex Brush'],['Allura','Allura'],['PlayfairDisplay','Chữ in cổ điển']];
const parsed={};let custom=null,anim=0;
const bytes=k=>Uint8Array.from(atob(FONTDATA[k]),c=>c.charCodeAt(0)).buffer;
const isSingle=k=>k.startsWith('single:');
const fontOf=k=>isSingle(k)?strokeFont(k.slice(7)):parsed[k]||(parsed[k]=opentype.parse(bytes(k)));
function font(){if(S.font==='custom')return custom.font;return fontOf(S.font)}
function cfg(){const c={};for(const k of NUM)c[k]=parseFloat($(k).value);c.hatch=S.fill;c.wrap=S.wrap;return c}
const names=()=>$('names').value.normalize('NFC').split('\n').map(s=>s.trim()).filter(Boolean);
function range(){const n=names().length,c=cfg(),a=Math.max(1,Math.floor(c.from)||1),b=Math.min(n,Math.floor(c.to)||n);return[a,Math.max(a-1,b)]}
const say=t=>$('msg').textContent=t;
function store(){try{localStorage.setItem('thiep2',JSON.stringify({s:{...S,font:S.font==='custom'?'DancingScript':S.font},v:Object.fromEntries([...NUM,'names'].map(k=>[k,$(k).value]))}))}catch(e){}}
const restore=(d,keepTheme)=>{const{theme,...rest}=d.s||{};Object.assign(S,rest);if(!validFont(S.font))S.font=SINGLE[0][0];if(!keepTheme&&theme)S.theme=theme;for(const k in d.v)if($(k))$(k).value=d.v[k]};
try{const d=JSON.parse(localStorage.getItem('thiep2'));if(d)restore(d)}catch(e){}
const fmt=s=>s<90?Math.round(s)+' giây':s<5400?Math.round(s/60)+' phút':(s/3600).toFixed(1).replace('.',',')+' giờ';
function status(name,c){const r=layout(font(),name,{...c,hatch:0});if(r.missing)return{cls:'bad',t:'thiếu chữ '+r.missing,err:'font thiếu ký tự '+r.missing};
const e=check(r.paths,c);if(e)return{cls:'bad',t:'ngoài tầm',err:e};const two=r.lines>1?'2 dòng, ':'';return r.fit<.995?{cls:r.fit<.75?'warn':'',t:two+'cỡ '+Math.round(r.fit*100)+'%'}:{cls:'',t:two+'đủ cỡ'}}
function guests(){const c=cfg(),ul=$('guests'),[a,b]=range();ul.textContent='';names().forEach((n,i)=>{const s=status(n,c),li=document.createElement('li'),bt=document.createElement('button');
if(i===S.cur)bt.className='on';if(i+1<a||i+1>b)bt.style.opacity=.45;
for(const [tag,tx,cl] of [['i',i+1],['span',n],['span',s.t,'chip '+s.cls]]){const e=document.createElement(tag);e.textContent=tx;if(cl)e.className=cl;bt.append(e)}
bt.onclick=()=>{S.cur=i;refresh()};li.append(bt);ul.append(li)})}
let cur={paths:[]};
function totals(){const c=cfg(),all=names(),[a,b]=range(),list=all.slice(a-1,b),n=list.length;$('sN').textContent=n;
if(!n){$('sT').textContent=$('sA').textContent='–';return}
const k=Math.min(n,6),smp=Array.from({length:k},(_,i)=>list[Math.floor(i*n/k)]);
const t=smp.reduce((s,x)=>s+estimate(layout(font(),x,c).paths,c),0)/k;$('sT').textContent=fmt(t);$('sA').textContent=fmt(t*n)}
const cv=$('cv'),stage=$('stage'),V={mode:'bed',s:3,x:90,y:90};
const CARD=[['#fffdf8','#e6dcc6'],['#9c1f28','#7a121b'],['#f7dcd9','#e3b4b1']];
const size=()=>[stage.clientWidth,stage.clientHeight];
const SX=x=>size()[0]/2+(x-V.x)*V.s,SY=y=>size()[1]/2-(y-V.y)*V.s;
const world=(px,py)=>{const[W,H]=size();return[V.x+(px-W/2)/V.s,V.y-(py-H/2)/V.s]};
function fitCalc(x0,y0,x1,y1){const[W,H]=size(),t=$('top').offsetHeight+20,b=$('bottom').offsetHeight+24,h=Math.max(120,H-t-b),s=Math.max(.5,Math.min((W-24)/(x1-x0),h/(y1-y0)));
return{s,x:(x0+x1)/2,y:(y0+y1)/2+(t+h/2-H/2)/s}}
const bedFit=()=>fitCalc(-9,-14,186,185);
function applyView(){if(V.mode==='bed')Object.assign(V,bedFit());else if(V.mode==='text'){const c=cfg();Object.assign(V,fitCalc(c.cx+c.fx-3,c.cy+c.fy-4,c.cx+c.fx+c.fw+3,c.cy+c.fy+c.fh+5))}}
function setMode(m){V.mode=m;applyView();paint()}
function zoomAt(px,py,f){const[wx,wy]=world(px,py),[W,H]=size();V.s=Math.min(90,Math.max(bedFit().s*.5,V.s*f));V.x=wx-(px-W/2)/V.s;V.y=wy+(py-H/2)/V.s;V.mode='free';paint()}
function box(g,x,y,w,h,r){g.beginPath();g.roundRect(SX(x),SY(y+h),w*V.s,h*V.s,r*V.s)}
let progress=null;
function paint(){const[W,H]=size(),d=window.devicePixelRatio||1;if(!W||!H)return;if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
const g=cv.getContext('2d'),s=V.s,c=cfg(),css=getComputedStyle(document.documentElement);g.setTransform(d,0,0,d,0,0);g.fillStyle=css.getPropertyValue('--cv');g.fillRect(0,0,W,H);
g.fillStyle=css.getPropertyValue('--dot');for(let x=(SX(0)%24+24)%24;x<W;x+=24)for(let y=(SY(0)%24+24)%24;y<H;y+=24)g.fillRect(x,y,1.5,1.5);
// tấm bàn
const V_=n=>css.getPropertyValue(n).trim();
g.save();g.shadowColor='rgba(0,0,0,.22)';g.shadowBlur=30;g.shadowOffsetY=10;g.fillStyle=V_('--bed');box(g,-2,-2,184,184,9);g.fill();box(g,60,-8,60,9,4.5);g.fill();g.restore();
g.save();box(g,-2,-2,184,184,9);g.clip();
const grid=(step,col)=>{g.strokeStyle=col;g.lineWidth=1;g.beginPath();for(let i=0;i<=180;i+=step){g.moveTo(SX(i),SY(0));g.lineTo(SX(i),SY(180));g.moveTo(SX(0),SY(i));g.lineTo(SX(180),SY(i))}g.stroke()};
grid(10,V_('--bedln'));grid(60,V_('--bedln2'));g.restore();
g.font='500 10.5px "Be Vietnam Pro",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=V_('--mu');const st=s>7?10:30;
for(let i=0;i<=180;i+=st){g.fillText(i,SX(i),SY(-6.5));g.fillText(i,SX(-6),SY(i))}
if(s>1.8){g.fillStyle=V_('--mu');g.font=`600 ${Math.min(13,3*s)}px "Be Vietnam Pro",sans-serif`;g.fillText('PHÍA TRƯỚC',SX(90),SY(-12.5))}
// gá chữ L và thiệp
g.fillStyle='rgba(20,184,166,.9)';g.beginPath();[[-5,-5],[60,-5],[60,0],[0,0],[0,60],[-5,60]].forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](SX(c.cx+x),SY(c.cy+y)));g.fill();
g.save();g.shadowColor='rgba(15,23,42,.28)';g.shadowBlur=Math.min(26,4*s);g.shadowOffsetY=Math.min(8,1.2*s);g.fillStyle=CARD[S.card][0];box(g,c.cx,c.cy,c.cw,c.ch,1.2);g.fill();g.restore();
g.strokeStyle=CARD[S.card][1];g.lineWidth=Math.max(1,.35*s);box(g,c.cx+4,c.cy+4,c.cw-8,c.ch-8,.5);g.stroke();
if(s>14){g.save();box(g,c.cx,c.cy,c.cw,c.ch,.8);g.clip();g.strokeStyle='rgba(125,125,125,.16)';g.lineWidth=1;g.beginPath();const[a,t]=world(0,0),[b,u]=world(W,H);
for(let x=Math.floor(a);x<=b;x++){g.moveTo(SX(x),0);g.lineTo(SX(x),H)}for(let y=Math.floor(u);y<=t;y++){g.moveTo(0,SY(y));g.lineTo(W,SY(y))}g.stroke();g.restore()}
// vùng bút không với tới
const rx0=Math.max(0,c.ox),rx1=Math.min(180,180+c.ox),ry0=Math.max(0,c.oy),ry1=Math.min(180,180+c.oy);
const dead=[[0,0,rx0,180],[rx1,0,180-rx1,180],[rx0,0,rx1-rx0,ry0],[rx0,ry1,rx1-rx0,180-ry1]].filter(r=>r[2]>0&&r[3]>0);
for(const[x,y,w,h]of dead){g.save();g.beginPath();g.rect(SX(x),SY(y+h),w*s,h*s);g.clip();g.fillStyle='rgba(100,116,139,.2)';g.fill();g.strokeStyle='rgba(128,138,155,.3)';g.lineWidth=1;g.beginPath();
const L=SX(x),T=SY(y+h),ww=w*s,hh=h*s;for(let k=-hh;k<ww;k+=11){const q=L+k;if(q+hh<0||q>W)continue;g.moveTo(q,T+hh);g.lineTo(q+hh,T)}g.stroke();
if(hh>18&&ww>110){g.fillStyle=V_('--mu');g.font='500 11px "Be Vietnam Pro",sans-serif';g.fillText('Bút không với tới',L+ww/2,T+hh/2)}g.restore()}
// khung ghi
const fl=c.cx+c.fx,fb=c.cy+c.fy,gold=S.card===1?'#ffdc8a':'#d0244f';g.strokeStyle=gold;g.lineWidth=1.3;g.setLineDash([6,5]);g.strokeRect(SX(fl),SY(fb+c.fh),c.fw*s,c.fh*s);g.setLineDash([]);
// nét bút
const P=cur.paths;let total=0;if(progress!=null)for(const p of P)total+=p.length-1;let left=progress==null?Infinity:total*progress,tip=null;
g.strokeStyle=S.ink;g.lineWidth=Math.max(.8,c.nib*s);g.lineCap=g.lineJoin='round';g.beginPath();
for(const p of P){if(left<=0)break;g.moveTo(SX(p[0][0]),SY(p[0][1]));for(let i=1;i<p.length&&left>0;i++,left--){g.lineTo(SX(p[i][0]),SY(p[i][1]));tip=p[i]}}g.stroke();
// nhãn kích thước và tay nắm
const label=`Khung ${c.fw} × ${c.fh} mm`+(cur.w?`, chữ ${cur.w.toFixed(0)} × ${cur.h.toFixed(1).replace('.',',')} mm`:'');g.font='600 11px "Be Vietnam Pro",sans-serif';const tw=g.measureText(label).width+16,lx=SX(fl+c.fw/2)-tw/2,ly=SY(fb+c.fh)-34;
g.fillStyle='rgba(17,19,26,.85)';g.beginPath();g.roundRect(lx,ly,tw,21,7);g.fill();g.fillStyle='#fff';g.fillText(label,lx+tw/2,ly+11);
for(const[hx,hy,sq]of[[fl,fb+c.fh,false],[fl+c.fw,fb,true]]){g.fillStyle='#fff';g.strokeStyle='#d0244f';g.lineWidth=2.5;g.beginPath();if(sq)g.roundRect(SX(hx)-6,SY(hy)-6,12,12,3);else g.arc(SX(hx),SY(hy),7,0,7);g.fill();g.stroke()}
if(progress!=null&&progress<1&&tip){g.save();g.translate(SX(tip[0]),SY(tip[1]));g.rotate(.6);g.shadowColor='rgba(0,0,0,.4)';g.shadowBlur=10;g.fillStyle='#e8ebf0';g.beginPath();g.moveTo(0,0);g.lineTo(-7,-22);g.lineTo(7,-22);g.fill();g.fillStyle='#262c38';g.beginPath();g.roundRect(-9,-105,18,84,5);g.fill();g.fillStyle='#d0244f';g.fillRect(-9,-44,18,6);g.restore()}
$('zv').textContent=Math.round(s/bedFit().s*100)+'%';$('vBed').classList.toggle('on',V.mode==='bed');$('vText').classList.toggle('on',V.mode==='text')}
function compute(){const c=cfg(),all=names();S.cur=Math.min(Math.max(0,S.cur),Math.max(0,all.length-1));const n=all[S.cur];$('who').textContent=n?`${S.cur+1}/${all.length}  ${n.replace(/\|/g,' ')}`:'Chưa có tên';
cur=n?layout(font(),n,c):{paths:[]};$('sizeV').textContent=String(c.size).replace('.',',');$('nc').textContent=all.length?all.length+' tên':'';
samples(n?n.replace(/\|/g,' '):'Chị Hồng Nhung');
if(!n)return say('Nhập tên ở mục Khách mời để xem trước.');
say(checkCfg({...c,from:1,to:1,batch:1})||(cur.missing?'Font này thiếu ký tự: '+cur.missing+altHint(cur.missing):check(cur.paths,c))||'')}
function altHint(miss){for(const[k,l]of [...SINGLE,...FONTS]){if(k===S.font)continue;try{const f=fontOf(k);if([...miss].every(ch=>f.charToGlyphIndex(ch)>0))return`. Thử font “${l}”.`}catch(e){}}return''}
let timer;
function stop(){cancelAnimationFrame(anim);progress=null}
function refresh(){stop();compute();marks();applyView();paint();clearTimeout(timer);timer=setTimeout(()=>{guests();totals()},120);store()}
function marks(){Q('#fill button').forEach(b=>b.classList.toggle('on',+b.dataset.v===S.fill));Q('[data-card]').forEach(b=>b.classList.toggle('on',+b.dataset.card===S.card));
Q('[data-ink]').forEach(b=>b.classList.toggle('on',b.dataset.ink===S.ink));Q('#fonts button').forEach(b=>b.classList.toggle('on',b.dataset.f===S.font));
$('wrapT').checked=S.wrap;$('fill').classList.toggle('off',isSingle(S.font));$('fillNote').hidden=!isSingle(S.font);document.documentElement.dataset.theme=S.theme;const v=$('cw').value+'x'+$('ch').value;$('preset').value=[...$('preset').options].some(o=>o.value===v)?v:''}
function fontButton(key,label,family){const b=document.createElement('button');b.dataset.f=key;const a=document.createElement('span');a.className='s';a.style.fontFamily=`"${family}"`;const m=document.createElement('small');m.textContent=label;b.append(a,m);b.onclick=()=>{S.font=key;refresh()};return b}
function sample(el,key,text){const r=layout(strokeFont(key),text,{rot:0,size:14,fx:0,fy:0,fw:400,fh:40,cx:0,cy:0,wrap:false,hatch:0});if(!r.paths.length){el.textContent=text;return}
let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of r.paths)for(const q of p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
const d=r.paths.map(p=>'M'+p.map(q=>(q[0]-x0).toFixed(1)+' '+(y1-q[1]).toFixed(1)).join('L')).join('');
el.innerHTML=`<svg viewBox="-1 -1 ${(x1-x0+2).toFixed(1)} ${(y1-y0+2).toFixed(1)}" aria-hidden="true"><path d="${d}" stroke-width=".55"/></svg>`}
function samples(text){Q('#fonts .s').forEach(e=>e.dataset.single?sample(e,e.dataset.single,text):e.textContent=text)}
const grp=t=>{const d=document.createElement('div');d.className='grp';d.textContent=t;return d};
$('fonts').append(grp('Viết tay nét đơn (khuyên dùng): bút đi đúng một nét như người viết, nhanh và tự nhiên'));
for(const[k,label]of SINGLE){const b=fontButton(k,label,'');b.querySelector('.s').dataset.single=k.slice(7);b.querySelector('.s').style.fontFamily='';$('fonts').append(b)}
$('fonts').append(grp('Nét viền hoặc nét tô: chữ in đậm, viết lâu hơn'));
for(const[k,label]of FONTS){const f=new FontFace('f-'+k,bytes(k));document.fonts.add(f);f.load().catch(()=>{});$('fonts').append(fontButton(k,label,'f-'+k))}
if(!validFont(S.font))S.font=SINGLE[0][0];
$('font').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const buf=await f.arrayBuffer(),p=opentype.parse(buf.slice(0));layout(p,'Đặng Thị',cfg());
const fam='u'+Date.now(),ff=new FontFace(fam,buf);document.fonts.add(ff);await ff.load();custom={font:p};Q('#fonts [data-f=custom]').forEach(x=>x.remove());$('fonts').prepend(fontButton('custom',f.name,fam));S.font='custom';refresh()}catch(x){say('Không đọc được font này. Hãy thử một file .ttf khác.')}};
const phone=matchMedia('(max-width:860px)'),B=document.body;
function tab(t,toggle){const b=Q('nav button')[t],same=b.getAttribute('aria-selected')==='true';
if(phone.matches&&toggle&&same&&B.classList.contains('open')){B.classList.remove('open');return}
Q('nav button').forEach(x=>x.setAttribute('aria-selected',x===b));Q('.pane').forEach(p=>p.hidden=p.id!=='t'+t);B.classList.add('open');$('t'+t).parentNode.scrollTop=0}
Q('nav button').forEach(b=>b.onclick=()=>tab(+b.dataset.t,true));
B.classList.add('open');
const pop=$('pop'),shut=()=>{pop.hidden=true;$('more').setAttribute('aria-expanded','false')};
$('more').onclick=e=>{e.stopPropagation();pop.hidden=!pop.hidden;$('more').setAttribute('aria-expanded',String(!pop.hidden))};
addEventListener('click',e=>{if(!pop.contains(e.target))shut()});pop.addEventListener('click',shut);
$('help').onclick=()=>tab(4,false);
Q('input[type=number],input[type=range],select:not(#preset),textarea').forEach(e=>e.addEventListener('input',refresh));
$('wrapT').onchange=e=>{S.wrap=e.target.checked;refresh()};
$('theme').onclick=()=>{S.theme=S.theme==='dark'?'light':'dark';refresh()};
Q('#fill button').forEach(b=>b.onclick=()=>{S.fill=+b.dataset.v;refresh()});
Q('[data-card]').forEach(b=>b.onclick=()=>{S.card=+b.dataset.card;if(S.card===1)S.ink='#c99a2e';else if(S.ink==='#c99a2e')S.ink='#1c2454';refresh()});
Q('[data-ink]').forEach(b=>b.onclick=()=>{S.ink=b.dataset.ink;refresh()});
const clamp=(v,m)=>Math.round(Math.max(0,Math.min(Math.max(0,m),v)));
function setCard(w,h){$('cw').value=w;$('ch').value=h;$('cx').value=clamp((180-w)/2,180-w)||0;$('cy').value=Math.min(5,Math.max(0,180-h));
const fw=Math.min(+$('fw').value,w-20),fh=Math.min(+$('fh').value,h-20);$('fw').value=fw;$('fh').value=fh;$('fx').value=Math.round((w-fw)/2);$('fy').value=Math.round((h-fh)/2);refresh()}
$('preset').onchange=e=>{if(e.target.value)setCard(...e.target.value.split('x').map(Number))};
$('flip').onclick=()=>setCard(+$('ch').value,+$('cw').value);
$('center').onclick=()=>{$('fx').value=Math.round(($('cw').value-$('fw').value)/2);refresh()};
const step=d=>{const n=names().length;if(n){S.cur=(S.cur+d+n)%n;refresh()}};$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('play').onclick=()=>{stop();const t0=performance.now(),dur=5000;const f=t=>{progress=Math.min(1,Math.max(0,(t-t0)/dur));paint();if(progress<1)anim=requestAnimationFrame(f);else progress=null};anim=requestAnimationFrame(f)};
const mid=()=>[size()[0]/2,size()[1]/2];
$('zi').onclick=()=>zoomAt(...mid(),1.4);$('zo').onclick=()=>zoomAt(...mid(),1/1.4);
$('zv').onclick=$('vBed').onclick=()=>setMode('bed');$('vText').onclick=()=>setMode('text');
$('full').onclick=()=>{document.body.classList.toggle('wide');window.scrollTo(0,0)};
addEventListener('keydown',e=>{if(e.key==='Escape'){document.body.classList.remove('wide');shut()}});
const at=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(...at(e),Math.exp(-e.deltaY*(e.deltaMode?.05:.0016)))},{passive:false});
const pts=new Map();let drag=null,pinch=null;
function hit(px,py){const c=cfg(),l=SX(c.cx+c.fx),r=SX(c.cx+c.fx+c.fw),t=SY(c.cy+c.fy+c.fh),b=SY(c.cy+c.fy);
if(Math.hypot(px-r,py-b)<18)return'size';if(Math.hypot(px-l,py-t)<18)return'move';if(V.mode==='bed'&&px>l&&px<r&&py>t&&py<b)return'move';return'pan'}
const two=()=>{const[a,b]=[...pts.values()];return{d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}};
cv.onpointerdown=e=>{const p=at(e);pts.set(e.pointerId,p);try{cv.setPointerCapture(e.pointerId)}catch(x){}
if(pts.size===2){drag=null;pinch=two()}else if(pts.size===1){const c=cfg(),type=hit(...p);drag={type,p,c,vx:V.x,vy:V.y}}};
cv.onpointermove=e=>{const p=at(e),[wx,wy]=world(...p);$('pos').textContent=`X ${wx.toFixed(1)}   Y ${wy.toFixed(1)} mm`;
if(!pts.has(e.pointerId)){const h=hit(...p);cv.style.cursor=h==='size'?'nwse-resize':h==='move'?'move':'grab';return}
pts.set(e.pointerId,p);
if(pts.size===2&&pinch){const n=two();zoomAt(n.x,n.y,n.d/pinch.d);V.x-=(n.x-pinch.x)/V.s;V.y+=(n.y-pinch.y)/V.s;pinch=n;paint();return}
if(!drag)return;const dx=(p[0]-drag.p[0])/V.s,dy=-(p[1]-drag.p[1])/V.s;if(Math.hypot(dx,dy)*V.s<3&&!drag.live)return;drag.live=true;const c=drag.c;
if(drag.type==='pan'){V.mode='free';V.x=drag.vx-(p[0]-drag.p[0])/V.s;V.y=drag.vy+(p[1]-drag.p[1])/V.s;cv.style.cursor='grabbing';paint();return}
if(V.mode==='text')V.mode='free';
if(drag.type==='move'){$('fx').value=clamp(c.fx+dx,c.cw-c.fw);$('fy').value=clamp(c.fy+dy,c.ch-c.fh)}
else{const top=c.fy+c.fh,w=Math.max(10,clamp(c.fw+dx,c.cw-c.fx)),h=Math.max(5,clamp(c.fh-dy,top));$('fw').value=w;$('fh').value=h;$('fy').value=Math.round(top-h)}
refresh()};
cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(!pts.size)drag=null;else drag=null};
cv.ondblclick=()=>setMode(V.mode==='bed'?'text':'bed');
cv.onkeydown=e=>{const k=e.key,m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[k];
if(k==='+'||k==='=')zoomAt(...mid(),1.3);else if(k==='-')zoomAt(...mid(),1/1.3);else if(k==='0')setMode('bed');else if(k==='1')setMode('text');else if(m){V.mode='free';V.x+=m[0]*30/V.s;V.y+=m[1]*30/V.s;paint()}else return;e.preventDefault()};
// ---- nhập danh sách thông minh ----
const DNAME={'\t':'Tab',';':'dấu chấm phẩy',',':'dấu phẩy'};
let lastTable=null;
function report(r,src){const m=$('impMsg'),sel=$('impCol');lastTable=r.kind==='table'?r:null;sel.hidden=!lastTable;sel.textContent='';
if(!r.names.length){m.textContent='Không tìm thấy tên nào'+(src?' trong '+src:'')+'.';m.className='imp bad';return}
let t=`Đã nhận ${r.names.length} tên`+(src?' từ '+src:'');
if(r.kind==='list')t+=`, tự tách theo ${DNAME[r.d]}`;
if(r.kind==='table'){t+=`, lấy cột “${r.cols[r.col]}”`+(r.header?'':' (không có dòng tiêu đề)');r.cols.forEach((c,i)=>{const o=new Option(c||'Cột '+(i+1),i);o.selected=i===r.col;sel.append(o)})}
if(r.dups)t+=`, bỏ ${r.dups} tên trùng`;m.textContent=t+'.';m.className='imp'}
let undoVal=null;
function load(r,src){undoVal=$('names').value;$('undoImp').hidden=false;$('names').value=r.names.join('\n');$('from').value=1;$('to').value='';S.cur=0;refresh();report(r,src)}
$('impCol').onchange=e=>{if(!lastTable)return;const r=lastTable;r.col=+e.target.value;Object.assign(r,fromCol(r.rows,r.header,r.col));load(r,'')};
async function readText(f){const buf=await f.arrayBuffer(),u=new Uint8Array(buf);
if(u[0]===255&&u[1]===254)return new TextDecoder('utf-16le').decode(buf);if(u[0]===254&&u[1]===255)return new TextDecoder('utf-16be').decode(buf);
try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){try{return new TextDecoder('windows-1258').decode(buf)}catch(x){return new TextDecoder().decode(buf)}}}
// đọc .xlsx: zip + XML, không cần thư viện
async function unzip(buf){const dv=new DataView(buf),u=new Uint8Array(buf),td=new TextDecoder();let e=u.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw 0;
const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};
for(let i=0;i<n;i++){const m=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true),name=td.decode(u.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
if(!/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(name))continue;
const ds=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),raw=u.subarray(ds,ds+cs);
files[name]=td.decode(m===0?raw:await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}return files}
async function readXlsx(f){const z=await unzip(await f.arrayBuffer()),xml=t=>new DOMParser().parseFromString(t,'application/xml'),txt=el=>[...el.getElementsByTagName('t')].filter(t=>!t.closest('rPh')).map(t=>t.textContent).join('');
const sst=z['xl/sharedStrings.xml']?[...xml(z['xl/sharedStrings.xml']).getElementsByTagName('si')].map(txt):[];
let path='xl/worksheets/sheet1.xml';try{const wb=xml(z['xl/workbook.xml']),sh=wb.getElementsByTagName('sheet')[0],id=sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
const rel=[...xml(z['xl/_rels/workbook.xml.rels']).getElementsByTagName('Relationship')].find(r=>r.getAttribute('Id')===id),t=rel&&rel.getAttribute('Target');if(t)path=t.startsWith('/')?t.slice(1):'xl/'+t.replace(/^\.?\//,'')}catch(e){}
const sheet=z[path]||Object.entries(z).find(([k])=>k.includes('worksheets/'))?.[1];if(!sheet)throw 0;
const col=r=>{let c=0;for(const ch of r.replace(/\d/g,''))c=c*26+ch.charCodeAt(0)-64;return c-1},rows=[];
for(const row of xml(sheet).getElementsByTagName('row')){const out=[];for(const c of row.getElementsByTagName('c')){const t=c.getAttribute('t'),v=c.getElementsByTagName('v')[0];let x='';
if(t==='s')x=sst[+(v&&v.textContent)]||'';else if(t==='inlineStr')x=txt(c);else if(v)x=v.textContent;out[col(c.getAttribute('r'))]=x.trim()}
if(out.some(Boolean))rows.push(Array.from(out,x=>x||''))}
return rows}
async function importFile(f){if(!f)return;tab(0,false);if(/\.json$/i.test(f.name))return loadProject(f);if(/\.xls[xm]$/i.test(f.name)){try{return load(fromRows(await readXlsx(f)),f.name)}catch(e){const m=$('impMsg');m.textContent='Không đọc được file Excel này. Hãy copy cột tên rồi dán vào khung danh sách, hoặc lưu thành .csv.';m.className='imp bad';return}}
if(/\.(xls|ods|docx?|pdf)$/i.test(f.name)){const m=$('impMsg');m.textContent='Chưa đọc được định dạng .'+f.name.split('.').pop()+'. Hãy lưu thành .xlsx hoặc .csv, hoặc copy cột tên rồi dán vào khung danh sách.';m.className='imp bad';return}
load(parseNames(await readText(f)),f.name)}
$('list').onchange=async e=>{await importFile(e.target.files[0]);e.target.value=''};
// kéo thả file vào bất kỳ đâu
let dz=0;const hasFiles=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
addEventListener('dragenter',e=>{if(hasFiles(e)){dz++;B.classList.add('dz')}});
addEventListener('dragleave',e=>{if(hasFiles(e)&&--dz<=0){dz=0;B.classList.remove('dz')}});
addEventListener('dragover',e=>{if(hasFiles(e))e.preventDefault()});
addEventListener('drop',e=>{if(!hasFiles(e))return;e.preventDefault();dz=0;B.classList.remove('dz');importFile(e.dataTransfer.files[0])});
// dán danh sách: tự tách dấu phẩy, Excel, v.v.
$('names').addEventListener('paste',e=>{const t=e.clipboardData&&e.clipboardData.getData('text');if(!t)return;const r=parseNames(t);if(r.kind==='lines'||!r.names.length)return;
e.preventDefault();const ta=e.target,pre=ta.value.slice(0,ta.selectionStart),post=ta.value.slice(ta.selectionEnd),join=(pre&&!pre.endsWith('\n')?'\n':'');
ta.setRangeText(join+r.names.join('\n')+(post&&!post.startsWith('\n')?'\n':''),ta.selectionStart,ta.selectionEnd,'end');refresh();report(r,'')});
$('tidy').onclick=()=>{const r=parseNames($('names').value);if(!r.names.length)return;load(r,'')};
// lưu file: trong trang claude.ai dùng quyền downloads, mở file trực tiếp thì tải thẳng
const dl=window.claude&&window.claude.use?window.claude.use('downloads'):undefined;
async function save(filename,blob,done){try{if(dl===undefined){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click()}
else{const d=await dl;if(!d)return say('Chế độ xem này không cho tải file. Hãy mở trang trên claude.ai bằng trình duyệt máy tính.');await d.save({filename,data:blob})}say(done)}
catch(e){say(e&&e.code==='declined'?'Bạn đã hủy tải file.':'Chưa tải được file. Hãy thử lại hoặc mở bằng trình duyệt máy tính.')}}
function plan(){const c=cfg(),all=names(),[a,b]=range(),list=all.slice(a-1,b);if(!list.length)return{err:'Không có tên nào trong khoảng đã chọn.'};
const e=checkCfg({...c,from:a,to:b});if(e)return{err:e};const per=Math.max(1,Math.floor(c.batch)||30),jobs=[];
for(let i=0;i<list.length;i++){const r=layout(font(),list[i],c),err=r.missing?'font thiếu ký tự '+r.missing:check(r.paths,c)||(r.paths.length?null:'không có nét nào');
if(err){S.cur=a-1+i;refresh();return{err:list[i]+': '+err}}jobs.push({name:list[i],paths:r.paths})}
const files=[],order=[];for(let i=0;i<jobs.length;i+=per){const part=jobs.slice(i,i+per),fn=`thiep_${String(a+i).padStart(3,'0')}-${String(a+i+part.length-1).padStart(3,'0')}.gcode`;
files.push([fn,gcode(part,c)]);order.push(fn,...part.map((j,k)=>`  ${a+i+k}. ${j.name}`))}
const n=files.length;files.push(['thu_tu_thiep.txt',order.join('\r\n')]);return{c,jobs,files,n}}
const checkAll=(files,c)=>{const res=files.filter(f=>f[0].endsWith('.gcode')).map(f=>validateGcode(f[1],c));return{err:res.flatMap(r=>r.err),warn:res.flatMap(r=>r.warn),moves:res.reduce((a,r)=>a+r.st.moves,0),minZ:Math.min(...res.map(r=>r.st.minZ)),maxZ:Math.max(...res.map(r=>r.st.maxZ)),maxF:Math.max(...res.map(r=>r.st.maxF))}};
const gd=$('gd'),vrow=(cl,t)=>{const d=document.createElement('div');d.className=cl;d.textContent=t;return d};
$('gen').onclick=()=>{const p=plan();if(p.err)return say(p.err);const v=checkAll(p.files,p.c),sec=p.jobs.reduce((a,j)=>a+estimate(j.paths,p.c),0);
$('gdSum').textContent=`${p.jobs.length} thiệp, ${p.n} file G-code, khoảng ${fmt(sec)} viết (chưa tính thời gian thay thiệp).`;
const box=$('gdVal');box.textContent='';
if(v.err.length)v.err.forEach(e=>box.append(vrow('v-bad',e)));
else box.append(vrow('v-ok',`Đạt kiểm tra an toàn: ${v.moves} lệnh di chuyển, Z từ ${v.minZ.toFixed(1)} đến ${v.maxZ.toFixed(1)} mm, tốc độ tối đa F${v.maxF}. Không có lệnh gia nhiệt, đùn nhựa hay dò mặt bàn.`));
v.warn.forEach(w=>box.append(vrow('v-warn',w)));
$('gdPre').textContent=p.files[0][1].split('\n').slice(0,160).join('\n')+'\n...';$('gdOk').checked=false;$('gdGo').disabled=true;
$('gdGo').onclick=()=>{if(!$('gdOk').checked||v.err.length)return;gd.close();save('thiep_gcode.zip',zip(p.files),`Đã tải ${p.jobs.length} thiệp trong ${p.n} file G-code. Giải nén rồi chép vào thẻ nhớ.`)};
gd.showModal?gd.showModal():$('gdGo').onclick()};
$('gdOk').onchange=()=>{$('gdGo').disabled=!$('gdOk').checked||!!$('gdVal').querySelector('.v-bad')};
$('gdNo').onclick=()=>gd.close();
function quick(name,paths,file,done){const c=cfg(),e=checkCfg({...c,from:1,to:1,batch:1})||check(paths,c);if(e)return say(e);const g=gcode([{name,paths}],c),v=validateGcode(g,c);if(!v.ok)return say(v.err[0]);save(file+'.zip',zip([[file+'.gcode',g]]),done)}
$('cal').onclick=()=>quick('canh ga',calPaths(cfg()),'canh_ga','Đã tải file canh gá.');
$('ptest').onclick=()=>quick('thu do an but',pressPaths(cfg()),'thu_do_an_but','Đã tải file thử độ ấn bút. Hàng càng nhiều vạch nhỏ thì ấn càng sâu (0 đến 1 mm). Chọn hàng nét đẹp nhất rồi nhập vào ô "Ấn thêm" ở mục Máy.');
$('stl').onclick=()=>save('ga_chu_L.zip',zip([['ga_chu_L.stl',jigSTL()]]),'Đã tải gá chữ L.');
new ResizeObserver(()=>{applyView();paint()}).observe(stage);
new ResizeObserver(()=>{applyView();paint()}).observe($('bottom'));
refresh();document.fonts.ready.then(()=>{applyView();paint()});

// ---- lưu / mở dự án, hồ sơ máy, in lại, hoàn tác, checklist ----
const snapshot=()=>({app:'thiep-writer',ver:1,s:{...S,font:S.font==='custom'?'DancingScript':S.font},v:Object.fromEntries([...NUM,'names'].map(k=>[k,$(k).value]))});
$('psave').onclick=()=>save('thiep_du_an.json',new Blob([JSON.stringify(snapshot(),null,1)],{type:'application/json'}),'Đã lưu dự án. Mở lại bằng "Mở dự án" hoặc kéo thả file vào trang.');
async function loadProject(f){try{const d=JSON.parse(await f.text());if(d.app!=='thiep-writer'||!d.v)throw 0;restore(d,true);S.cur=0;refresh();tab(0,false);const m=$('impMsg');m.textContent='Đã mở dự án '+f.name+'.';m.className='imp'}catch(e){const m=$('impMsg');m.textContent='File này không phải dự án của Thiệp Writer.';m.className='imp bad';tab(0,false)}}
$('popen').onclick=()=>$('pfile').click();$('pfile').onchange=async e=>{await loadProject(e.target.files[0]);e.target.value=''};
const PK=['ox','oy','zref','press','lift','vd','vt','acc'];let profs={};try{profs=JSON.parse(localStorage.getItem('thiep2prof'))||{}}catch(e){}
const profSave=()=>{try{localStorage.setItem('thiep2prof',JSON.stringify(profs))}catch(e){}};
function profList(sel){const s=$('prof');s.textContent='';s.append(new Option(Object.keys(profs).length?'Chọn hồ sơ đã lưu…':'Chưa có hồ sơ nào',''));Object.keys(profs).forEach(k=>s.append(new Option(k,k)));s.value=sel||''}
$('prof').onchange=e=>{const p=profs[e.target.value];if(!p)return;PK.forEach(k=>{if(p[k]!==undefined)$(k).value=p[k]});refresh()};
$('profSave').onclick=()=>{const n=$('profName').value.trim();if(!n)return say('Hãy đặt tên cho hồ sơ.');profs[n]=Object.fromEntries(PK.map(k=>[k,$(k).value]));profSave();profList(n);$('profName').value='';say('Đã lưu hồ sơ “'+n+'”.')};
$('profDel').onclick=()=>{const k=$('prof').value;if(!k)return;delete profs[k];profSave();profList()};profList();
$('onlyCur').onclick=()=>{$('from').value=$('to').value=S.cur+1;refresh()};$('allCur').onclick=()=>{$('from').value=1;$('to').value='';refresh()};
$('undoImp').onclick=()=>{if(undoVal===null)return;$('names').value=undoVal;undoVal=null;$('undoImp').hidden=true;S.cur=0;refresh();$('impMsg').textContent='Đã hoàn tác, trả lại danh sách trước khi nhập.';$('impMsg').className='imp'};
let chk=[];try{chk=JSON.parse(localStorage.getItem('thiep2chk'))||[]}catch(e){}
Q('#t4 li').forEach((li,i)=>{li.classList.toggle('done',chk.includes(i));li.onclick=()=>{li.classList.toggle('done');chk=Q('#t4 li').flatMap((x,k)=>x.classList.contains('done')?[k]:[]);try{localStorage.setItem('thiep2chk',JSON.stringify(chk))}catch(e){}}});
