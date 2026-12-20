// A warm paper calendar with two ink rings and one important day.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const u=(x+.5)/n, v=(y+.5)/n;
    const box=(cx,cy,w,h,r)=>Math.hypot(Math.max(0,Math.abs(u-cx)-w/2+r),Math.max(0,Math.abs(v-cy)-h/2+r))<=r;
    let color=0x333c36;
    if(box(.5,.53,.68,.6,.075)) color=0xfaf8f2;
    if (box(.5,.405,.68,.022,0)) color=0x333c36;
    for(const cx of [.335,.665]){
      if(box(cx,.25,.11,.21,.055)) color=0x333c36;
      if(box(cx,.25,.06,.16,.03)) color=0xfaf8f2;
    }
    for(const cx of [.32,.5,.68]) for (const cy of [.535,.695]) {
      const marked=cx===.5 && cy===.535;
      if(Math.hypot(u-cx,v-cy)<(marked ? .062 : .031)) color=marked?0xb94233:0x49544c;
    }
    data.writeUIntBE(color,y*(n*3+1)+1+x*3,3);
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png,{flag:'wx'});
}
