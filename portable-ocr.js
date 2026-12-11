// PP-OCRv4 text detection and CTC recognition, running locally with ONNX Runtime Web.
function canvas(width,height) {
  const image=document.createElement('canvas');image.width=width;image.height=height;
  return image.getContext('2d',{willReadFrequently:true});
}
function inputTensor(ctx,ort) {
  const {width,height}=ctx.canvas,n=width*height;
  const pixels=ctx.getImageData(0,0,width,height).data, channels=new Float32Array(n*3);
  for(let channel=0;channel<3;channel++)for(let i=0;i<n;i++)
    channels[channel*n+i]=pixels[i*4+(2-channel)]/127.5-1;
  return new ort.Tensor('float32',channels,[1,3,height,width]);
}
function textBoxes(probs,width,height,limit,label=false) {
  const seen=new Uint8Array(probs.length),queue=new Int32Array(probs.length),boxes=[];
  for(let i=0;i<probs.length;i++){
    if(seen[i]||probs[i]<.3)continue;
    let size=1,read=0,sx=0,sy=0,xx=0,xy=0,yy=0,sum=0;queue[0]=i;seen[i]=1;
    while(read<size){
      const k=queue[read++],x=k%width,y=Math.floor(k/width);
      sx+=x;sy+=y;xx+=x*x;xy+=x*y;yy+=y*y;sum+=probs[k];
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const nx=x+dx,ny=y+dy,p=ny*width+nx;
        if(nx>=0&&nx<width&&ny>=0&&ny<height&&!seen[p]&&probs[p]>=.3){seen[p]=1;queue[size++]=p;}
      }
    }
    if(size<22||sum/size<.5)continue;
    const cx=sx/size,cy=sy/size,angle=Math.atan2(2*(xy/size-cx*cy),xx/size-cx*cx-yy/size+cy*cy)/2;
    const u=Math.cos(angle),v=Math.sin(angle);
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(let j=0;j<size;j++){
      const x=queue[j]%width-cx,y=Math.floor(queue[j]/width)-cy;
      const a=x*u+y*v,b=-x*v+y*u;
      left=Math.min(left,a);right=Math.max(right,a);top=Math.min(top,b);bottom=Math.max(bottom,b);
    }
    const w=right-left+1,h=bottom-top+1;
    if(Math.min(w,h)<3)continue;
    const grow=1.6*w*h/(2*(w+h)),dx=(right+left)/2,dy=(bottom+top)/2;
    const box={x:cx+dx*u-dy*v,y:cy+dx*v+dy*u,w:w+2*grow,h:h+2*grow,angle,size};
    if(label && w<2.8*h){
      // The shape of an isolated digit or unit is a poor guide to the text baseline.
      let xmin=width,xmax=0,ymin=height,ymax=0;
      for(let j=0;j<size;j++){
        const x=queue[j]%width,y=Math.floor(queue[j]/width);
        xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
      }
      Object.assign(box,{x:(xmin+xmax)/2,y:(ymin+ymax)/2,w:xmax-xmin+1+2*grow,h:ymax-ymin+1+2*grow,angle:0});
    }
    boxes.push(box);
  }
  return boxes.sort((a,b)=>b.size-a.size).slice(0,limit);
}
export function createPackageReader(ort,engine){
  let models;
  async function load(){
    const options={executionProviders:['wasm']};
    const [det,rec,alphabet]=await Promise.all([
      ort.InferenceSession.create(new URL('detect.onnx',engine).href,options),
      ort.InferenceSession.create(new URL('read.onnx',engine).href,options),
      fetch(new URL('ocr-keys.json',engine)).then(r=>r.json())
    ]);
    return {det,rec,alphabet};
  }
  return async function read(bitmap,signal,layout=false){
    const {det,rec,alphabet}=await (models??=load().catch(e=>{models=null;throw e;}));
    const scale=Math.min(1280/Math.max(bitmap.width,bitmap.height),Math.max(1,736/Math.min(bitmap.width,bitmap.height)));
    const width=Math.max(32,Math.round(bitmap.width*scale/32)*32),height=Math.max(32,Math.round(bitmap.height*scale/32)*32);
    const ctx=canvas(width,height);ctx.drawImage(bitmap,0,0,width,height);signal.throwIfAborted();
    const input=inputTensor(ctx,ort),out=await det.run({[det.inputNames[0]]:input});input.dispose();
    const probability=out[det.outputNames[0]],boxes=textBoxes(probability.data,width,height,layout?128:32,layout);probability.dispose();
    const lines=[];
    for(const box of boxes){
      signal.throwIfAborted();
      const w=Math.max(4,Math.min(960,Math.round(48*box.w/box.h))),dest=canvas(Math.max(w,320),48);
      dest.fillStyle='rgb(128,128,128)';dest.fillRect(0,0,dest.canvas.width,48);
      dest.save();dest.beginPath();dest.rect(0,0,w,48);dest.clip();
      dest.translate(w/2,24);dest.scale(w/box.w,48/box.h);dest.rotate(-box.angle);
      dest.drawImage(ctx.canvas,-box.x,-box.y);dest.restore();
      const sample=inputTensor(dest,ort),result=await rec.run({[rec.inputNames[0]]:sample});sample.dispose();
      const output=result[rec.outputNames[0]],scores=output.data,count=output.dims[2];
      let line='',last=-1,confidence=0,letters=0;
      for(let offset=0;offset<scores.length;offset+=count){
        let best=0;for(let c=1;c<count;c++)if(scores[offset+c]>scores[offset+best])best=c;
        if(best!==0&&best!==last){line+=alphabet[best]||'';confidence+=scores[offset+best];letters++;}
        last=best;
      }
      output.dispose();if(letters&&confidence/letters>=.55)lines.push(layout?{text:line,x:box.x,y:box.y,w:box.w,h:box.h,slope:Math.tan(box.angle)}:line);
    }
    return layout?lines:lines.join(' ');
  };
}
