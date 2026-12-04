const BED=180;
function flatten(cmds){const out=[];let p=null,x=0,y=0;
for(const c of cmds){if(c.type==='M'){p=[[c.x,c.y]];out.push(p)}else if(c.type==='L')p.push([c.x,c.y]);
else if(c.type==='Q'||c.type==='C'){for(let i=1;i<=10;i++){const t=i/10,u=1-t;
p.push(c.type==='Q'?[u*u*x+2*u*t*c.x1+t*t*c.x,u*u*y+2*u*t*c.y1+t*t*c.y]:[u*u*u*x+3*u*u*t*c.x1+3*u*t*t*c.x2+t*t*t*c.x,u*u*u*y+3*u*u*t*c.y1+3*u*t*t*c.y2+t*t*t*c.y])}}
else if(c.type==='Z'){if(p){p.push(p[0].slice());x=p[0][0];y=p[0][1]}continue}
x=c.x;y=c.y}
return out.filter(a=>a.length>1)}
function hatchFill(polys,step){const out=[];if(!(step>0))return out;let lo=1e9,hi=-1e9;for(const p of polys)for(const q of p){lo=Math.min(lo,q[1]);hi=Math.max(hi,q[1])}
let flip=false;for(let y=lo+step/2;y<hi;y+=step){const xs=[];for(const p of polys)for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];
if((a[1]<=y)!==(b[1]<=y))xs.push([a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]),b[1]>a[1]?1:-1])}
xs.sort((a,b)=>a[0]-b[0]);let w=0,s=0;const seg=[];for(const [x,d] of xs){if(w===0)s=x;w+=d;if(w===0&&x-s>0.05)seg.push([[s,y],[x,y]])}
if(flip){seg.reverse();seg.forEach(g=>g.reverse())}flip=!flip;out.push(...seg)}
return out}
function layout(font,name,c){
const missing=[...name].filter(ch=>ch!==' '&&ch!=='|'&&font.charToGlyphIndex(ch)===0).join('');
const side=c.rot===90||c.rot===270,aw=side?c.fh:c.fw,ah=side?c.fw:c.fh;
const make=lines=>{const polys=[];lines.forEach((ln,i)=>{const L=flatten(font.getPath(ln,0,0,100).commands);let lo=1e9,hi=-1e9;for(const p of L)for(const q of p){lo=Math.min(lo,q[0]);hi=Math.max(hi,q[0])}
for(const p of L)polys.push(p.map(q=>[q[0]-(lo+hi)/2,-q[1]-i*125]))});
let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of polys)for(const q of p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
return{polys,x0,x1,y0,y1,lines:lines.length,k:Math.min(c.size/100,aw/(x1-x0),ah/(y1-y0))}};
const manual=name.split('|').map(t=>t.trim()).filter(Boolean);let m=make(manual.length?manual:['']);
if(!m.polys.length)return{paths:[],missing,fit:1,lines:1,w:0,h:0};
if(c.wrap&&manual.length===1&&m.k<.75*c.size/100){const w=manual[0].split(/ +/),one=m.k;for(let i=1;i<w.length;i++){const t=make([w.slice(0,i).join(' '),w.slice(i).join(' ')]);if(t.k>m.k&&t.k>one*1.1)m=t}}
const{polys,x0,x1,y0,y1,k}=m;
const mx=c.cx+c.fx+c.fw/2,my=c.cy+c.fy+c.fh/2,a=c.rot*Math.PI/180,co=Math.round(Math.cos(a)),si=Math.round(Math.sin(a));
const placed=polys.map(p=>p.map(q=>{const u=(q[0]-(x0+x1)/2)*k,v=(q[1]-(y0+y1)/2)*k;return[mx+u*co-v*si,my+u*si+v*co]}));
return{paths:placed.concat(hatchFill(placed,c.hatch)),missing,fit:k/(c.size/100),lines:m.lines,w:(x1-x0)*k,h:(y1-y0)*k}}
function check(paths,c){for(const p of paths)for(const q of p){const X=q[0]-c.ox,Y=q[1]-c.oy;
if(!(X>=0&&X<=BED&&Y>=0&&Y<=BED))return`Ngoài tầm với của máy (đầu phun X${X.toFixed(1)} Y${Y.toFixed(1)}). Hãy dời thiệp / vùng ghi.`}return null}
function checkCfg(c){if(Object.entries(c).some(([k,v])=>k!=='from'&&k!=='to'&&!isFinite(v)))return'Có ô số đang bỏ trống.';
if(c.zref<10||c.zref>150)return'Z canh bút phải trong khoảng 10-150.';if(c.press<0||c.press>2)return'Ấn thêm phải trong khoảng 0-2.';if(c.lift<1)return'Nhấc bút tối thiểu 1 mm.';
const mx=c.cx+c.fx+c.fw/2-c.ox,my=c.cy+c.fy+c.fh/2-c.oy;if(mx<0||mx>BED||my<0||my>BED)return'Tâm vùng ghi ngoài tầm với của máy.';return null}
const hop=(p,q,c)=>!!q&&c.lift>1&&Math.hypot(q[0][0]-p[p.length-1][0],q[0][1]-p[p.length-1][1])<4;
function gcode(jobs,c){const f=n=>n.toFixed(2),zd=c.zref-c.press,zu=c.zref+c.lift,zs=c.zref+20,T=c.vt*60,D=c.vd*60;
const park=`G1 Z${f(zs)} F900\nG1 X0 Y${BED} F${T}`;
const mx=c.cx+c.fx+c.fw/2-c.ox,my=c.cy+c.fy+c.fh/2-c.oy;
const g=['; Pen plot A1 mini - KHONG dun nhua','M104 S0','M140 S0','M106 S0','G90','G21',
'G28 ; homing - CHUA lap but, CHUA dat giay','M104 S0',`G1 Z${f(zs)} F900`,`G1 X${f(mx)} Y${f(my)} F${T}`,`G1 Z${f(c.zref)} F600`,
'M400 U1 ; dat thiep 1, ha but cham mat thiep, siet lai, bam Resume'];
jobs.forEach((j,i)=>{g.push(`; --- ${i+1}: ${ascii(j.name)}`);if(i)g.push(`M400 U1 ; thay thiep so ${i+1}, bam Resume`);g.push(`G1 Z${f(zs)} F900`);
let first=true;j.paths.forEach((p,pi)=>{g.push(`G1 X${f(p[0][0]-c.ox)} Y${f(p[0][1]-c.oy)} F${T}`);
if(first){g.push(`G1 Z${f(zu)} F900`);first=false}g.push(`G1 Z${f(zd)} F600`);
for(let n=1;n<p.length;n++)g.push(`G1 X${f(p[n][0]-c.ox)} Y${f(p[n][1]-c.oy)} F${D}`);g.push(`G1 Z${f(hop(p,j.paths[pi+1],c)?c.zref+1:zu)} F900`)});
g.push(park)});
g.push('M400 U1 ; xong - thao but roi bam Resume','M400','M84');return g.join('\n')+'\n'}
function calPaths(c){const x=c.cx,y=c.cy,a=c.cx+c.fx,b=c.cy+c.fy;
return[[[x,y+40],[x,y],[x+40,y]],[[a,b],[a+c.fw,b],[a+c.fw,b+c.fh],[a,b+c.fh],[a,b]]]}
function jigSTL(){const v=[[0,0],[65,0],[65,5],[5,5],[5,65],[0,65]],H=1.2,t=[];
const tri=[[0,1,2],[0,2,3],[0,3,4],[0,4,5]];
for(const [a,b,c] of tri){t.push([[...v[a],0],[...v[c],0],[...v[b],0]],[[...v[a],H],[...v[b],H],[...v[c],H]])}
v.forEach((p,i)=>{const q=v[(i+1)%v.length];t.push([[...p,0],[...q,0],[...q,H]],[[...p,0],[...q,H],[...p,H]])});
return'solid ga\n'+t.map(f=>'facet normal 0 0 0\nouter loop\n'+f.map(p=>'vertex '+p.join(' ')).join('\n')+'\nendloop\nendfacet').join('\n')+'\nendsolid ga\n'}
const ascii=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[^ -~]/g,'?');
function estimate(paths,c){let t=0,prev=null;paths.forEach((p,i)=>{if(prev)t+=Math.hypot(p[0][0]-prev[0],p[0][1]-prev[1])/c.vt;
for(let k=1;k<p.length;k++)t+=Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1])/c.vd;const h=hop(p,paths[i+1],c)?1.5:c.lift+.5;t+=h/15+h/10+.05;prev=p[p.length-1]});return t}
const CRC=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0});
function zip(files){const enc=new TextEncoder(),parts=[],dir=[];let off=0;
const u=(n,v)=>Array.from({length:n},(_,i)=>(v>>>(8*i))&255);
for(const [name,text] of files){const nb=enc.encode(name),d=enc.encode(text);let c=~0;for(const b of d)c=CRC[(c^b)&255]^(c>>>8);c=~c>>>0;
const meta=[...u(2,20),...u(2,0x800),...u(2,0),...u(2,0),...u(2,0x5B84),...u(4,c),...u(4,d.length),...u(4,d.length),...u(2,nb.length),...u(2,0)];
const lh=new Uint8Array([...u(4,0x04034b50),...meta]);parts.push(lh,nb,d);
dir.push(new Uint8Array([...u(4,0x02014b50),...u(2,20),...meta,...u(2,0),...u(2,0),...u(2,0),...u(4,0),...u(4,off)]),nb);off+=lh.length+nb.length+d.length}
const ds=dir.reduce((a,b)=>a+b.length,0);
const end=new Uint8Array([...u(4,0x06054b50),...u(4,0),...u(2,files.length),...u(2,files.length),...u(4,ds),...u(4,off),...u(2,0)]);
return new Blob([...parts,...dir,end],{type:'application/zip'})}
