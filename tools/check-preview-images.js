import GdkPixbuf from 'gi://GdkPixbuf';
import GLib from 'gi://GLib';
const root=ARGV[0];
if(ARGV[1]!=='--text-only'){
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

const blueFiles=['blue-original.png','blue-neutral.png','blue-dim.png','blue-disabled.png','blue-restored.png'];
const blueImages=blueFiles.map(name=>GdkPixbuf.Pixbuf.new_from_file(root+'/'+name));
const blueBytes=blueImages.map(image=>image.get_pixels());
let dimmedBlue=0;
for(let y=0;y<blueImages[0].height;y++)for(let x=0;x<blueImages[0].width;x++){
 const colors=blueImages.map((image,index)=>{
  const offset=y*image.rowstride+x*image.n_channels;
  return Array.from(blueBytes[index].slice(offset,offset+3));
 });
 const [original,neutral,dimmed,disabled,restored]=colors;
 for(let c=0;c<3;c++)
  if(original[c]!==neutral[c]||original[c]!==restored[c])throw Error('Neutral/removed blue effect changes original output');
 for(let c=0;c<2;c++)
  if(original[c]!==dimmed[c]||original[c]!==disabled[c])throw Error('Blue control changes red or green');
 if(disabled[2]!==0)throw Error('Blue disabled output still contains blue');
 if(original[2]>32){
  if(dimmed[2]<=0||dimmed[2]>=original[2])throw Error('Blue dimming is not between off and normal');
  dimmedBlue++;
 }
}
if(dimmedBlue<10000)throw Error('Blue fixture has insufficient colored pixels');
const blueOutput=[];
for(const name of ['live-blue-off.png','live-blue-off-progress.png','lockscreen-blue-off.png']){
 const image=GdkPixbuf.Pixbuf.new_from_file(root+'/'+name),bytes=image.get_pixels();
 let lit=0,blue=0;
 for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++){
  const i=y*image.rowstride+x*image.n_channels;
  if(bytes[i]||bytes[i+1])lit++;
  if(bytes[i+2])blue++;
 }
 if(blue||!lit)throw Error(`${name}: blue=${blue}, remaining lit=${lit}`);
 blueOutput.push({name,bluePixels:blue,litPixels:lit});
}
const liveBefore=GdkPixbuf.Pixbuf.new_from_file(root+'/live-blue-off.png');
const liveAfter=GdkPixbuf.Pixbuf.new_from_file(root+'/live-blue-off-progress.png');
const liveBeforeBytes=liveBefore.get_pixels(),liveAfterBytes=liveAfter.get_pixels();
let changed=0;
for(let i=0;i<liveBeforeBytes.length;i++)if(liveBeforeBytes[i]!==liveAfterBytes[i])changed++;
if(changed<10)throw Error('Blue effect freezes live content updates');
print(JSON.stringify({dimmedBluePixels:dimmedBlue,blueOutput,liveChangedChannels:changed,redGreenUnchanged:true,neutralUnchanged:true}));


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

const rounded=GdkPixbuf.Pixbuf.new_from_file(root+'/rounded-aod.png'),roundBytes=rounded.get_pixels();
let edgePeak=0;
for(let y=60;y<380;y++)for(let x=1040;x<1440;x++){
 if(x>=1092&&x<1356&&y>=142&&y<232)continue;
 const i=y*rounded.rowstride+x*rounded.n_channels;
 edgePeak=Math.max(edgePeak,roundBytes[i],roundBytes[i+1],roundBytes[i+2]);
}
if(edgePeak>1)throw Error(`Rounded corners/shadow lit the background: ${edgePeak}`);
print(JSON.stringify({roundedCornerAndShadowPeak:edgePeak}));
for(const [x,y,kind] of [[1503,140,'text'],[1610,188,'progress']]){
 const i=y*rounded.rowstride+x*rounded.n_channels;
 if(Math.max(roundBytes[i],roundBytes[i+1],roundBytes[i+2])<50)throw Error(`Translucent surface lost ${kind}`);
}

if(GLib.file_test(root+'/content-aod.png',GLib.FileTest.EXISTS)){
 const content=GdkPixbuf.Pixbuf.new_from_file(root+'/content-aod.png'),bytes=content.get_pixels();
 let outsideLit=0,outlineLit=0;
 for(let y=0;y<content.height;y++)for(let x=0;x<content.width;x++){
  const i=y*content.rowstride+x*content.n_channels,peak=Math.max(bytes[i],bytes[i+1],bytes[i+2]);
  if((x<40||x>=content.width-40||y<40||y>=40+Math.round((content.width-80)*9/16))&&peak)outsideLit++;
  if(y===40&&x>=80&&x<content.width-80&&peak>20)outlineLit++;
 }
 if(outsideLit)throw Error(`Content preview exposes ${outsideLit} wallpaper/panel pixels`);
 if(outlineLit<content.width-220)throw Error(`Content preview lost window outline: ${outlineLit}`);
 print(JSON.stringify({contentWallpaperBlack:true,outlinePixels:outlineLit}));
}

}
const denseBefore=GdkPixbuf.Pixbuf.new_from_file(root+'/dense-before.png');
const denseAfter=GdkPixbuf.Pixbuf.new_from_file(root+'/dense-aod.png');
const denseSource=denseBefore.get_pixels(),denseOutput=denseAfter.get_pixels();
const textMetrics=[];
for(let panel=0;panel<2;panel++){
 let squared=0,count=0,damaged=0,solid=0,backgroundLit=0;
 const background=panel?232:32;
 for(let y=85;y<635;y++)for(let x=85+panel*640;x<675+panel*640;x++){
  const a=y*denseBefore.rowstride+x*denseBefore.n_channels,b=y*denseAfter.rowstride+x*denseAfter.n_channels;
  const c=denseSource[a],actual=denseOutput[b];
  const expected=76.5*Math.max(0,panel?(background-c)/background:(c-background)/(255-background));
  if(expected>3){squared+=(actual-expected)**2;count++;}
  if(expected>55){solid++;if(actual<expected*0.75)damaged++;}
  if(c===background&&actual>3)backgroundLit++;
 }
 const rms=Math.sqrt(squared/count),damagedFraction=damaged/solid;
 if(rms>7||damagedFraction>0.02||backgroundLit>20)throw Error(`Text corruption panel${panel}: rms=${rms}, damaged=${damagedFraction}, background=${backgroundLit}`);
 textMetrics.push({panel,rms,damagedFraction,backgroundLit});
}
print(JSON.stringify({textMetrics}));
