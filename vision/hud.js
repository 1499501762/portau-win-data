// The white HUD lettering and portrait trim share the capture's channel gains.
// Sample only the left HUD, also available in the live portrait-only frame.
function portauHudGains({data,width,height}){
 const bins=Array.from({length:3},()=>new Uint32Array(256));
 const step=Math.max(1,Math.round(height/240));
 const right=Math.min(width,Math.ceil(height*.26));
 let count=0;
 for(let y=Math.floor(height*.05);y<height*.91;y+=step){
   for(let x=Math.floor(height*.04);x<right;x+=step){
     const k=4*(y*width+x);
     for(let c=0;c<3;c++)bins[c][data[k+c]]++;
     count++;
   }
 }
 // Use a bright percentile so isolated saturated pixels cannot set the scale.
 const tail=Math.max(1,Math.ceil(count*.005));
 return bins.map(hist=>{
   let white=255,total=hist[white];
   while(white>0&&total<tail)total+=hist[--white];
   return 255/Math.max(110,white);
 });
}
if(typeof module!=='undefined')module.exports=portauHudGains;
