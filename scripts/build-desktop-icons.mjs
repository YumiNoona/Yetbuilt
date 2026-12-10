import {Resvg} from '@resvg/resvg-js';
import {readFileSync,writeFileSync} from 'node:fs';
const svg=readFileSync('dist/assets/brand/yetbuilt.svg','utf8'),sizes=[16,24,32,48,64,128,256],images=sizes.map(width=>Buffer.from(new Resvg(svg,{fitTo:{mode:'width',value:width}}).render().asPng()));
const header=Buffer.alloc(6+16*sizes.length);header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);let offset=header.length;
images.forEach((png,index)=>{const at=6+index*16;header[at]=header[at+1]=sizes[index]===256?0:sizes[index];header.writeUInt16LE(1,at+4);header.writeUInt16LE(32,at+6);header.writeUInt32LE(png.length,at+8);header.writeUInt32LE(offset,at+12);offset+=png.length});
writeFileSync('studio/icons/icon.ico',Buffer.concat([header,...images]));console.log('Built branded Windows icon at seven resolutions.');
