import GdkPixbuf from 'gi://GdkPixbuf';
import GLib from 'gi://GLib';
const root=ARGV[0];
const [,data]=GLib.file_get_contents(root+'/result.json');
const result=JSON.parse(new TextDecoder().decode(data));
if(!result.pass)throw Error(result.error);
const rect=result.frameRect;
const pixbuf=GdkPixbuf.Pixbuf.new_from_file(root+'/aod.png');
const pixels=pixbuf.get_pixels(),stride=pixbuf.rowstride,channels=pixbuf.n_channels;
let outside=0,colored=0;
for(let y=0;y<pixbuf.height;y++)for(let x=0;x<pixbuf.width;x++){
 const i=y*stride+x*channels,r=pixels[i],g=pixels[i+1],b=pixels[i+2];
 if((x<rect.x||x>=rect.x+rect.width||y<rect.y||y>=rect.y+rect.height)&&(r||g||b))outside++;
 if(b>r+10&&b>g+5)colored++;
}
if(outside)throw Error(`${outside} pixels lit outside window frame`);
if(!colored)throw Error('Blue progress lost its color');
print(JSON.stringify({outsideFrameBlack:true,coloredProgressPixels:colored}));

for(const name of ['grayscale.png','lockscreen.png']){
 const image=GdkPixbuf.Pixbuf.new_from_file(root+'/'+name),bytes=image.get_pixels();
 let lit=0;
 for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++){
  const i=y*image.rowstride+x*image.n_channels;
  if(bytes[i]!==bytes[i+1]||bytes[i]!==bytes[i+2])throw Error(`${name} contains color`);
  if(bytes[i])lit++;
 }
 if(!lit)throw Error(`${name} is blank`);
}
print('Grayscale verified for live windows and native lockscreen');

const mixed=GdkPixbuf.Pixbuf.new_from_file(root+'/mixed-aod.png');
const mixedBytes=mixed.get_pixels();
function pixel(x,y){const i=y*mixed.rowstride+x*mixed.n_channels;return Array.from(mixedBytes.slice(i,i+3));}
const surfaces=[],strokes=[],bars=[];
for(let panel=0;panel<3;panel++){
 const x=60+panel%2*440,y=60+Math.floor(panel/2)*240;
 const surface=pixel(x+320,y+190),stroke=pixel(x+43,y+80),bar=pixel(x+150,y+128);
 if(Math.max(...surface)>1)throw Error(`Mixed panel ${panel} background remains lit: ${surface}`);
 if(Math.min(...stroke)<50)throw Error(`Mixed panel ${panel} lost filled text: ${stroke}`);
 if(bar[2]<50||bar[2]<bar[0]+15||bar[2]<bar[1]+5)throw Error(`Mixed panel ${panel} lost blue progress: ${bar}`);
 surfaces.push(surface);strokes.push(stroke);bars.push(bar);
}
let photoSum=0,photoPixels=0;
for(let y=360;y<500;y++)for(let x=540;x<890;x++){
 photoSum+=Math.max(...pixel(x,y));photoPixels++;
}
const photoMean=photoSum/photoPixels;
if(photoMean>8)throw Error(`Picture is still broadly illuminated: ${photoMean}`);
const mixedGray=GdkPixbuf.Pixbuf.new_from_file(root+'/mixed-grayscale.png'),grayBytes=mixedGray.get_pixels();
for(let y=60;y<540;y++)for(let x=60;x<940;x++){
 const i=y*mixedGray.rowstride+x*mixedGray.n_channels;
 if(grayBytes[i]!==grayBytes[i+1]||grayBytes[i]!==grayBytes[i+2])throw Error('Mixed grayscale contains color');
}
print(JSON.stringify({mixedSurfaces:surfaces,filledStrokes:strokes,coloredBars:bars,photoMean}));
