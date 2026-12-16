/* Small grayscale descriptors of standard sans-serif numerals. */
(()=>{
"use strict";
const glyphs=[
"03bffc303efbbff3af9009fadf6006fdef5005feef5005feef5005fedf6006fdafa009fa3efbbff303bffb30",
"000258bd5adffffdcfcacffd2000affd0000affd0000affd0000affd0000affd0000affd0000affd0000affd",
"04bfeb304ffbcfe2cf800df778200bf700002ff30001df80000bfa0000afb00009fc10008ffbaaa9bffffffd",
"03beec404ffbbff5afa00afa000009fa00279fe3004fff8000124cf8231005fdcf9008fd5ffbbff604bfeb40",
"0000cfa00006ffa0001dffa000af9fa004f87fa00ce17fa06f818fb1dffffffe7999bfd800007fa000007fa0",
"0ffffff71ffbbbb53fd000005fb353007fffffa04a946ef7000008fc231006fdbf900afa4ffbbff303befb30",
"0018df4003efeb301ef800007fb25400bfdfffc1dfe77ef9df6006fdcf6005fe9fa009fc2efcbff402aefc40",
"dffffffdabbbbdfb00000cf400004fc00000bf500003fe000009f800002ff300009fb00001ff400007fc0000",
"04cffc504ffbbff5afa00afa9fa009fa3ef99fe309ffff908fc33cf8ef5005fedf8007fd7ffbbff706cffc60",
"04cfea204ffbcfe2cf900bf8ff4006fcef5006fdafc34cfd2dfffefb01674af700006fe103befe4004fc8200",
"03befc301efccfe17fa00af8bf6006fbdf5005fddf5004fecf5005fdbf7006fb7fb00af71dfccfe102bfeb20",
"02aff4007efff400ea4ff400301ff400001ff400001ff400001ff400001ff400001ff4009aaffba9fffffffe",
"05cffc604ffccff5bfa00afa342008fb00002ef60006efa0009ff80009fe40006fe20000dfeccccbeffffffe",
"04bffc504ffddff59e900afa000009f90018afd2002ffd5000146df8021005fedf8007fe5ffddff805cffd70",
"0001df900009ff90003fcf9000bd6f9006f45f901ea05f909f205f90eedddfecbcccdfec00005f9000005f90",
"3ffffff53feaaaa34fc000005fb253006fefffb17fe77ef9000006fe011005febfa00afb4ffcdff404cfeb40",
"01aefd600cfdcff46fc00695bf600000df7cfe80effbaff8df9007fdcf6004ff7fb007fd1dfdcff602aefd60",
"fffffffdcccccdfd00000cf600007fb00002fe10000af700003fe10000afa00001ff600004ff300005ff1000",
"06cffc505ff9aff4af900bf99f900bf82df99fd108fffe709fb22cf8ef4006fdef6008fd8fe99ff607cffc60",
"05cfeb305ffcdfe2cf800af9ef4006fddf7008fe8fe89ffe1affe8fe001205fc59500bf75ffcdfd106dfea20",
"018dd9101cffffd16fe21df8af9008fccf8007fedf8006fecf8007feaf9008fc6fe21df71cffffd1018dd910",
"00cffc0009fefc004fd7fc00bf56fc001606fc000006fc000006fc000006fc000006fc002eeeffed2ffffffe",
"029dda204effffe3cfb14efa16200cfb00001ef80001bfd1001cfd2002dfb1004ef90000bffdddddbfffffff",
"029dda403efefff51c701cfb01000afa002acfd2003fff8100034df9020006fe6f701bfd6ffefff503adda30",
"0004ffa0000cffa0005fdfa000dc7fa007f47fa02fb07fa0bf307fa0dffffffebdddefec00007fa000007fa0",
"3ffffff34ffeeee35f6000006f5142007f6effa08fd9aff703200afc030008fc7f701df96ffeffd204bdc920",
"001cfe5001dfc2000afc10003ff321009facffa0dfdaaff8ff7009fdef5007fdafa00bfa2efeefe202adc920",
"effffffeefeeeffeef100afcef101ff600007fe10000df800005ff20000bfb00002ff500009fe00001ef8000",
"03adda302efddfe37fb00af96f9008f81cf88ed106ffff707fd44cf8cf8006febfb009fd4ffddff503adda40",
"029dd9203efeefe2bfa00bf9ef6006fdef8008fe8ffaadfc0affabf800224ff20002ef90003dfc1005ffa100",
"02beea101efeefd18fe11ef6bf900afbdf8008fdef7008fddf8008fdbf900afb7fe11ef71dfeefd102aeea20",
"0002affe018efffe5effbffe2dc36ffe01007ffe00007ffe00007ffe00007ffe00007ffe00007ffe00007ffe",
"05befb409ffeeff32c401ef900000cf900003ff40002dfa0001cfa0001cf90001cf90000bffddddddffffffe",
"29dfeb408fedeff306101ef700001ef50188df8002fffb5000337ff700000bfc40001efbdeccfff47cefea30",
"0000bfa00006ffa0001eefa0009e8fa004f78fa01dd08fa09f639fb2effffffdabbbdfea00008fa000008fa0",
"4ffffff25ffdddd26fc000007fb000009feffd707eccfff700001cfd000008fd51001dfbdfddffe38dffda30",
"003aefe206ffdcc23ff500008fa00000cf8bfe91effcbff8efa009fdcf8006fe8fd10afc2dfedff502aefc40",
"effffffecddddefd00000bf700003fe100009f900002ff200009fb00001ff500008fe00001ef700006fe1000",
"04cfec404ffbcff49fb00cf86fd11ef60bfeef9005effd306fe68ff5df6007fcef6007fd8ffbbff706cffc50",
"05cfe9105ffdefd1cfa01df8ff6008fcef800bfd9ffbdffd19efb8fb00000af800006ff22cceff603ffea300",
"02adda201dc44cd17e1001e7ca0000ace700007ef600006fe700007eca0000ac8e1001e81eb33be102beeb20",
"0028effd5bfd8cfddb500afd20000afd00000afd00000afd00000afd00000afd00000afd00000afd00000afd",
"04bdda306f955ae4db0000cc520000bd000003f700003eb00004ec10005fa10006f900007fb33333ffffffff",
"03adeb403fa43af38b0000e8000000e800034ad2001ffe60000015e80000008ea800008e8f7227f706cffc60",
"00008f800003fe80000b9d80005e1d8001e60d8009c00d803e300d80dc666eb6dddddfed00000d8000000d80",
"2eeeeee54f6444426f1000008e033000aeeffe60573019f6000000cc0000009ec90000db7f844be406cfea20",
"018deb500cd538f56e20009aba001000e89efe70fea217f6fd00009dda00007f9d0000ac2eb329f503befc50",
"eeeeeeee444445ed000006f500000dc000008f300002f900000ae100004f600000bc000005f400001da00000",
"03beeb303fa33af38e0000e88e0000e82da44ad206ffff607e5115e7e800008ee800008e8f6226f807cffc60",
"04beda204fa34ce1cb0001d9f70000add90000df7f712aef07efe98e0001009ba90001e66f723cc006cfe910"
].map(s=>normalize(Float32Array.from(s,c=>parseInt(c,16))));
function normalize(a){
 let n=0,q=0;
 for(const x of a)n+=x;
 n/=a.length;
 for(let i=0;i<a.length;i++){a[i]-=n;q+=a[i]*a[i]}
 for(let i=0,s=Math.sqrt(q)||1;i<a.length;i++)a[i]/=s;
 return a;
}
function runs(arr,min){
 const spans=[];
 let start=-1;
 for(let i=0;i<=arr.length;i++){
   if(arr[i]>=min){if(start<0)start=i}
   else if(start>=0){spans.push([start,i]);start=-1}
 }
 return spans;
}
function readPortauScores({width:w,height:h,data}){
 const margin=Math.floor(h*.034),W=Math.min(w-margin,Math.ceil(h*.226));
 if(W<8||h<300)return {me:null,opp:null};
 const [rg,gg,bg]=hudGains({width:w,height:h,data});
 const buf=new Uint8Array(W*h);
 for(let y=0;y<h;y++)for(let x=0,i=(y*w+margin)*4;x<W;x++,i+=4)
   buf[y*W+x]=Math.min(255,data[i]*rg,data[i+1]*gg,data[i+2]*bg);
 function digit(l,r,t,b,threshold){
  while(t<b&&buf.subarray(t*W+l,t*W+r).every(z=>z<threshold))t++;
  while(b>t&&buf.subarray((b-1)*W+l,(b-1)*W+r).every(z=>z<threshold))b--;
  const H=b-t,A=(r-l)/H;
  if(H<h*.009||A<.21||A>1.02)return null;
  const f=new Float32Array(88);
  for(let y=0;y<44;y++)for(let x=0;x<32;x++){
   const k=Math.floor(t+(y+.5)*H/44)*W+Math.floor(l+(x+.5)*(r-l)/32);
   f[(y>>2)*8+(x>>2)]+=Math.min(112,Math.max(0,buf[k]-threshold+58));
  }
  normalize(f);
  let scores=new Float32Array(10);
  glyphs.forEach((g,i)=>{
    let s=0;
    for(let j=0;j<88;j++)s+=f[j]*g[j];
    scores[i%10]=Math.max(scores[i%10],s);
  });
  const v=Math.max(...scores),rank=scores.indexOf(v);
  scores[rank]=0;
  const gap=v-Math.max(...scores);
  if(v<.525||gap<.036||rank!==1&&A<.4)return null;
  return {rank,v,gap};
 }
 function locate(lo,hi){
  const results=[];
  for(const threshold of [190,165,215,235]){
   // A bright glow can merge the text line with its background. Isolate
   // the white stroke cores only if the usual thresholds found no reading.
   if(threshold===235&&results.length)break;
   const rows=new Uint16Array(h);
   for(let y=Math.floor(lo*h);y<h*hi;y++)for(let i=y*W;i<(y+1)*W;i++)if(buf[i]>=threshold)rows[y]++;
   for(const [t,b] of runs(rows,Math.max(1,h*.002))){
    const H=b-t;
    if(H<h*.012||H>h*.029)continue;
    const cols=new Uint16Array(W);
    for(let y=t;y<b;y++)for(let x=0;x<W;x++)if(buf[y*W+x]>=threshold)cols[x]++;
    const groups=runs(cols,1);
    if(groups.length<2)continue;
    for(let i=0;i<groups.length-1;i++){
      const start=groups[i][0]+margin;
      if(start<h*.047||start>h*.173)continue;
      let j=i;
      while(j+1<groups.length&&groups[j+1][0]-groups[j][1]<.315*H)j++;
      if(j>i+1||j+1>=groups.length||groups[j+1][0]-groups[j][1]>H*.97)continue;
      if(i>0&&groups[i][0]-groups[i-1][1]<.8*H)continue;
      const tail=groups.at(-1)[1]-groups[j+1][0],center=(groups.at(-1)[1]+margin+start)/2;
      if(!((tail>.66*H&&tail<1.6*H)||(tail>3.88*H&&tail<7.9*H))||Math.abs(center/h-.145)>.046)continue;
      const chars=groups.slice(i,j+1).map(([x,z])=>digit(x,z,t,b,threshold));
      if(chars.includes(null)||chars.length===2&&(chars[0].rank===0||chars[0].rank>7))continue;
      let digits=chars.map(c=>c.rank).join('');
      let conf=Math.min(...chars.map(c=>c.v+Math.min(.18,c.gap)))-Math.abs(.145-center/h)*2;
      results.push({digits,conf,y:(t+b)/2});
    }
   }
  }
  const valid=results.map(r=>{
    const peers=results.filter(z=>Math.abs(z.y-r.y)<h*.004&&z.digits===r.digits);
    return {...r,weight:r.conf+.11*(peers.length-1)};
  }).sort((a,b)=>b.weight-a.weight);
  const top=valid[0];
  if(!top||top.weight<.84||valid.some(z=>z.digits!==top.digits&&top.weight-z.weight<.065))return null;
  return Number(top.digits);
 }
 return {opp:locate(.05,.188),me:locate(.63,.91)};
}
const hudGains=typeof module==='undefined'?globalThis.portauHudGains:require('./hud.js');
globalThis.readPortauScores=readPortauScores;
})();
