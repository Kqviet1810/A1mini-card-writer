// Phân tích danh sách khách mời (thuần JS, chạy được cả trong Node để kiểm thử)
const plain=x=>x.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').toLowerCase().trim();
function splitRow(line,d){const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const ch=line[i];
if(q){if(ch==='"'){if(line[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}else if(ch==='"'&&!cur.trim())q=true;else if(ch===d){out.push(cur);cur=''}else cur+=ch}
out.push(cur);return out.map(x=>x.trim())}
function tidy(x){x=x.normalize('NFC').replace(/^[\s\-–—•*·]+/,'').replace(/^\(?\d{1,4}\s*[\.\):\-–]+\s*/,'').replace(/^\d{1,4}\s+(?=\p{L})/u,'').replace(/^["“”']+|["“”']+$/g,'').replace(/[ \t ]+/g,' ').trim();return /\p{L}/u.test(x)?x:''}
function uniq(list){const seen=new Set(),out=[];let dups=0;for(const x of list.map(tidy)){if(!x)continue;const k=x.toLowerCase();if(seen.has(k)){dups++;continue}seen.add(k);out.push(x)}return{names:out,dups}}
const NAMEKEY=/ho va ten|ho ten|ten khach|khach moi|khach|full ?name|nguoi nhan|^ten$|^name$/,HEADKEY=/^(stt|tt|so tt|ten|name|ho ten|ho va ten|khach|khach moi|full ?name|nguoi nhan|quan he|xung ho|ghi chu|email|sdt|so dien thoai|dia chi)$/;
const ONEHEAD=/^(ho va ten|ho ten|ten|ten khach|khach moi|danh sach khach moi|danh sach khach|name|full ?name|nguoi nhan)$/;
function pickCol(rows,header){const n=Math.max(...rows.map(r=>r.length));
if(header){const k=rows[0].findIndex(c=>NAMEKEY.test(plain(c)));if(k>=0)return k}
const data=header?rows.slice(1):rows;let best=0,bs=-1;
for(let c=0;c<n;c++){const cells=data.map(r=>r[c]||'').filter(Boolean);if(!cells.length)continue;const txt=cells.filter(x=>/\p{L}{2}/u.test(x)&&!/^[\d\s.,\-+()\/@]+$/.test(x)&&!/@/.test(x));
const sc=txt.length/data.length*10+Math.min(cells.reduce((a,x)=>a+x.length,0)/cells.length,30)/10+(cells.some(x=>/\s/.test(x))?1:0);if(sc>bs+1e-9){bs=sc;best=c}}return best}
function mkTable(rows){const header=rows.length>1&&rows[0].some(c=>HEADKEY.test(plain(c))),col=pickCol(rows,header);
return{kind:'table',rows,header,col,cols:header?rows[0]:rows[0].map((_,i)=>'Cột '+(i+1)),...fromCol(rows,header,col)}}
function parseNames(text){const lines=text.replace(/^﻿/,'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!lines.length)return{names:[],dups:0,kind:'lines'};
const forms=['\t',';',','].map(d=>{const rows=lines.map(l=>splitRow(l,d)),cnt=rows.map(r=>r.length),m={};cnt.forEach(c=>m[c]=(m[c]||0)+1);
const mode=+Object.keys(m).sort((a,b)=>m[b]-m[a]||b-a)[0];return{d,rows,mode,fit:m[mode]/lines.length}});
if(lines.length===1){const f=forms.find(f=>f.mode>1);if(f){const parts=lines[0].split(/\s*[;,\t]\s*/);return{...uniq(parts),kind:'list',d:f.d}}}
else{const f=forms.find(f=>f.mode>=2&&f.fit>=.8);if(f)return{d:f.d,...mkTable(f.rows)}}
const hd=lines.length>1&&ONEHEAD.test(plain(lines[0]));return{...uniq(hd?lines.slice(1):lines),kind:'lines',header:hd}}
const fromCol=(rows,header,col)=>uniq((header?rows.slice(1):rows).map(r=>r[col]||''));
function fromRows(rows){const w=Math.max(0,...rows.map(r=>r.length));if(!w)return{names:[],dups:0,kind:'lines'};if(w===1){const l=rows.map(r=>r[0]),hd=l.length>1&&ONEHEAD.test(plain(l[0]));return{...uniq(hd?l.slice(1):l),kind:'lines',header:hd}};return mkTable(rows.map(r=>Array.from({length:w},(_,i)=>r[i]||'')))}
