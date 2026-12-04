// Nạp các file nguồn dạng script (khai báo toàn cục) vào một vm để kiểm thử
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..'),opentype=require(path.join(root,'vendor/opentype.min.js'));
const ctx=vm.createContext({console,TextEncoder,TextDecoder,Blob});
ctx.HERSHEY=JSON.parse(fs.readFileSync(path.join(root,'vendor/hershey.json'),'utf8'));
ctx.NATURAL={...JSON.parse(fs.readFileSync(path.join(root,'vendor/natural.json'),'utf8')),...(fs.existsSync(path.join(root,'vendor/centerline.json'))?JSON.parse(fs.readFileSync(path.join(root,'vendor/centerline.json'),'utf8')):{})};
for(const f of['core','names','safety','stroke'])vm.runInContext(fs.readFileSync(path.join(root,'src',f+'.js'),'utf8')+
`;Object.assign(globalThis,{${f==='core'?'layout,gcode,check,checkCfg,estimate,optimize,rdp,travel,calPaths,pressPaths,hatchFill,flatten,BED':f==='names'?'parseNames,fromRows,tidy,uniq':f==='safety'?'validateGcode':'strokeFont'}})`,ctx);
const font=n=>opentype.parse(fs.readFileSync(path.join(root,'fonts',n+'.ttf')).buffer.slice(0));
const cfg=(o={})=>({cw:120,ch:170,cx:30,cy:5,fx:20,fy:75,fw:80,fh:20,size:14,nib:.4,rot:0,ox:0,oy:-30,zref:35,press:.5,lift:4,vd:25,vt:100,acc:1000,from:1,to:NaN,batch:30,hatch:0,wrap:true,...o});
module.exports={ctx,font,cfg,...Object.fromEntries(['layout','gcode','check','checkCfg','estimate','optimize','rdp','travel','calPaths','pressPaths','parseNames','fromRows','validateGcode','strokeFont'].map(k=>[k,(...a)=>ctx[k](...a)]))};
