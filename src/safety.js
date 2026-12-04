// Kiểm tra an toàn G-code trước khi cho tải (thuần JS, chạy được cả trong Node)
const OK_CMD=new Set(['G0','G1','G21','G28','G29.2','G90','M104','M106','M140','M18','M204','M220','M400','M73']);
function validateGcode(text,c){const err=[],warn=[],st={lines:0,moves:0,pauses:0,minZ:Infinity,maxZ:-Infinity,maxF:0},add=(n,m)=>{if(err.length<12)err.push(`Dòng ${n}: ${m}`)};
const zmin=Math.max(1,c.zref-2),D=c.vd*60+1;let x=null,y=null,z=null,homed=false,home=0,cold={M104:false,M140:false},lastZ=null;
text.split('\n').forEach((raw,i)=>{const n=i+1,line=raw.split(';')[0].trim().toUpperCase();if(!line)return;st.lines++;
const w=line.split(/\s+/),cmd=w[0],par={};for(const t of w.slice(1))par[t[0]]=t.slice(1);
if(!OK_CMD.has(cmd))return add(n,`lệnh ${cmd} không nằm trong danh sách cho phép (không đùn nhựa, không gia nhiệt, không dò mặt bàn)`);
if(cmd==='G28'){if(++home>1)add(n,'homing nhiều hơn một lần');homed=true;return}
if(cmd==='M104'||cmd==='M140'){if(par.S!=='0')add(n,`${cmd} phải là S0 (chạy nguội)`);else cold[cmd]=true;return}
if(cmd==='M106'&&par.S!=='0')return add(n,'M106 phải là S0');
if(cmd==='M400'&&par.U==='1'){st.pauses++;return}
if(cmd==='M204'&&!(+par.S>=100&&+par.S<=6000))return add(n,'gia tốc M204 ngoài khoảng 100-6000');
if(cmd==='G0'||cmd==='G1'){if(!homed)return add(n,'di chuyển trước khi homing');
for(const k of Object.keys(par))if(!'XYZF'.includes(k))return add(n,`tham số ${k} không được phép (nghi đùn nhựa)`);
st.moves++;const nx=par.X===undefined?x:+par.X,ny=par.Y===undefined?y:+par.Y,nz=par.Z===undefined?z:+par.Z,F=par.F===undefined?null:+par.F;
if([nx,ny,nz].some(v=>v!==null&&!isFinite(v))||(F!==null&&!isFinite(F)))return add(n,'số không hợp lệ');
if(nx!==null&&!(nx>=0&&nx<=BED))add(n,`X=${nx} ngoài vùng 0-${BED}`);if(ny!==null&&!(ny>=0&&ny<=BED))add(n,`Y=${ny} ngoài vùng 0-${BED}`);
if(nz!==null){if(nz<zmin)add(n,`Z=${nz} thấp hơn mức an toàn ${zmin.toFixed(1)} (bút có thể đâm xuống bàn)`);if(nz>BED)add(n,`Z=${nz} vượt ${BED}`);st.minZ=Math.min(st.minZ,nz);st.maxZ=Math.max(st.maxZ,nz);lastZ=nz}
if(F!==null){st.maxF=Math.max(st.maxF,F);const zOnly=par.Z!==undefined&&par.X===undefined&&par.Y===undefined;if(zOnly&&F>1800)add(n,`tốc độ Z F${F} quá nhanh (tối đa 1800)`);if(!zOnly&&F>12000)add(n,`tốc độ XY F${F} quá nhanh (tối đa 12000)`)}
const moveXY=(par.X!==undefined||par.Y!==undefined)&&x!==null&&(nx!==x||ny!==y);
if(moveXY&&nz!==null&&nz<=c.zref+.05&&F!==null&&F>D)add(n,`đang hạ bút mà chạy nhanh F${F}`);
x=nx;y=ny;z=nz}});
if(!homed)err.push('Thiếu G28 (homing)');if(!cold.M104||!cold.M140)err.push('Thiếu M104 S0 / M140 S0 (phải chạy nguội)');
if(st.pauses<2)err.push('Thiếu các điểm dừng M400 U1 để lắp bút và thay thiệp');
if(lastZ===null||lastZ<c.zref+5)err.push('Cuối file bút chưa được nhấc lên đủ cao');
if(!/M18 X Y Z/.test(text))warn.push('Cuối file không có M18 X Y Z');
return{ok:!err.length,err,warn,st}}
