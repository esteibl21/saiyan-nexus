// Fallback for browsers without BarcodeDetector. Read straight EAN-8 and
// UPC-A/EAN-13 symbols on several horizontal and vertical image scan lines.
const eanLeft201=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const eanRight201=eanLeft201.map(x=>[...x].map(v=>v==='1'?'0':'1').join(''));
const eanEven201=eanRight201.map(x=>[...x].reverse().join(''));
const eanParity201=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
function decodeBits201(bits){
 const half=bits.length===95?6:4,mid=3+7*half;
 if(!bits.startsWith('101')||bits.slice(mid,mid+5)!=='01010'||!bits.endsWith('101'))return '';
 let left='',parity='',right='';
 for(let i=0;i<half;i++){
  const block=bits.slice(3+7*i,10+7*i);let d=eanLeft201.indexOf(block);
  if(d<0){d=eanEven201.indexOf(block);parity+='G'}else parity+='L';
  const r=eanRight201.indexOf(bits.slice(mid+5+7*i,mid+12+7*i));if(d<0||r<0)return '';
  left+=d;right+=r;
 }
 const prefix=half===6?eanParity201.indexOf(parity):'';
 if(prefix===-1||(half===4&&parity!=='LLLL'))return '';
 const code=prefix+left+right;return validBarcode201(code)?code:'';
}
function scanLine201(gray){
 let low=255,high=0;for(const v of gray){low=Math.min(low,v);high=Math.max(high,v)}
 if(high-low<45)return '';
 const cut=(low+high)/2,edges=[];
 for(let i=0;i<gray.length;i++)if(i===0||((gray[i]<cut)!==(gray[i-1]<cut)))edges.push(i);
 edges.push(gray.length);
 for(let i=0;i+43<edges.length;i++){
  if(gray[edges[i]]>=cut)continue;
  for(const [runs,bits] of [[59,95],[43,67]]){
   if(i+runs>=edges.length)continue;
   const start=edges[i],step=(edges[i+runs]-start)/bits;if(step<.9)continue;
   if(Math.abs(edges[i+1]-start-step)>Math.max(1,.6*step))continue;
   let s='';for(let j=0;j<bits;j++)s+=gray[Math.floor(start+(j+.5)*step)]<cut?'1':'0';
   const code=decodeBits201(s)||decodeBits201([...s].reverse().join(''));if(code)return code;
  }
 }
 return '';
}
async function decodeBarcode201(file){
 if(!file)throw Error('Choose a barcode image.');
 const url=URL.createObjectURL(file);
 try{
  const im=new Image();im.src=url;await im.decode();
  if(window.BarcodeDetector){try{const hits=await new BarcodeDetector().detect(im);const hit=hits.find(x=>validBarcode201(x.rawValue));if(hit)return hit.rawValue}catch{}}
  const c=document.createElement('canvas'),scale=Math.min(1,1500/Math.max(im.width,im.height));
  c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,c.width,c.height);
  const pixels=ctx.getImageData(0,0,c.width,c.height).data;
  for(const vertical of [false,true]){
   const length=vertical?c.height:c.width,cross=vertical?c.width:c.height;
   for(const fraction of [.5,.4,.6,.3,.7,.2,.8,.1,.9]){
    const p=Math.floor(cross*fraction),gray=new Uint8Array(length);
    for(let n=0;n<length;n++){const idx=4*(vertical?n*c.width+p:p*c.width+n);gray[n]=(pixels[idx]+pixels[idx+1]*2+pixels[idx+2])/4}
    const code=scanLine201(gray);if(code)return code;
   }
  }
  throw Error('Barcode unreadable. Try a straight, well-lit photo or type the digits.');
 }finally{URL.revokeObjectURL(url)}
}
