// Keep the OCR geometry until the printed serving column has been selected.
function labelRows(blocks){
  const slopes=blocks.filter(b=>b.w>2*b.h&&Math.abs(b.slope)<.35).map(b=>b.slope).sort((a,b)=>a-b);
  const slope=slopes[Math.floor(slopes.length/2)]||0;
  const boxes=blocks.map(b=>({...b,y:b.y-b.x*slope,text:b.text.normalize('NFKC').replace(/\s+/g,' ').trim()}))
    .filter(b=>b.text).sort((a,b)=>a.y-b.y);
  const rows=[];
  for(const box of boxes){
    const last=rows.at(-1);
    if(last&&Math.abs(box.y-last.y)<=Math.max(3,.54*Math.max(last.h,box.h))){
      last.boxes.push(box);
      last.y+=(box.y-last.y)/last.boxes.length;
    }else rows.push({y:box.y,h:box.h,boxes:[box]});
  }
  return rows.map(({boxes})=>{
    let text='';
    const spans=[];
    for(const box of boxes.sort((a,b)=>a.x-b.x)){
      if(text)text+=' ';
      spans.push({start:text.length,box});
      text+=box.text;
    }
    return {text,xAt(index){
      const {box,start}=spans.findLast(s=>s.start<=index);
      return box.x+(box.w||0)*((index-start+.5)/box.text.length-.5);
    }};
  });
}

const labels={c:/^calories(?!\s*from)/i,p:/^protein/i,f:/^(?:dietary\s*)?fib(?:er|re)/i,
  carb:/^(?:total\s*)?carb(?:ohydrate)?s?\.?/i,fat:/^total\s*fat/i,satFat:/^saturated\s*fat/i,
  caffeine:/^caffeine/i,sugar:/^(?:total\s*)?sugars?/i,sodium:/^sodium/i,alcohol:/^alcohol(?!\s*by)/i};

function nutrientAmounts(row,offset,key){
  const tokens=[];
  const matches=row.text.slice(offset).matchAll(/(<?\s*)(\d+(?:[.,]\d+)?|\.\d+)\s*(mcg|[µμ]g|mg|g|kcal|%)?/gi);
  for(const m of matches){
    const unit=m[3]?.toLowerCase();
    if(unit==='%' || (key==='c'?unit&&unit!=='kcal':!unit||unit==='kcal'))continue;
    const n=Number(m[2].replace(',','.'));
    const grams=n*(unit==='mg'?.001:/^(?:mcg|[µμ]g)$/.test(unit)?.000001:1);
    const value=Number(((key==='sodium'||key==='caffeine')?grams*1000:grams).toFixed(5));
    const index=offset+m.index+m[1].length;
    tokens.push({x:row.xAt(index),value,less:m[1].includes('<')});
  }
  return tokens;
}

export function readNutritionPanel(blocks){
  const rows=labelRows(blocks);
  let serving='',headers=[];
  const amounts=new Map();
  for(let i=0;i<rows.length;i++){
    const row=rows[i],next=rows[i+1];
    const portion=/^serving\s*size\s*[:.]?\s*(.*)/i.exec(row.text);
    if(portion){
      serving=(portion[1]||(/^\d/.test(next?.text)?next.text:'')).replace(/^(\d+(?:[.,]\d+)?)(?=[a-z])/i,'$1 ');
      continue;
    }
    const headings=[...row.text.matchAll(/\bper\s*(?:(?:\d+(?:[.,/]\d+)?\s*)?(?:package|container|serving|cup|bag|pouch|bottle|piece|bar|portion|100\s*(?:ml|g)))\b/gi)];
    if(headings.length>headers.length && !/servings?\s+per\s+container/i.test(row.text)){
      headers=headings.map(m=>({label:m[0].replace(/^per\s*/i,'Per '),x:row.xAt(m.index+Math.floor(m[0].length/2))}));
    }
    for(const [key,label] of Object.entries(labels)){
      const match=row.text.match(label);
      if(!match)continue;
      let tokens=nutrientAmounts(row,match[0].length,key);
      if(!tokens.length && next && /^\s*[<\d.]/.test(next.text))tokens=nutrientAmounts(next,0,key);
      if(tokens.length)amounts.set(key,tokens);
      break;
    }
  }
  const width=Math.max(1,headers.length,...[...amounts.values()].map(tokens=>tokens.length));
  const reference=[...amounts.values()].filter(tokens=>tokens.length===width);
  const columns=Array.from({length:width},(_,i)=>{
    const xs=reference.map(tokens=>tokens[i].x).sort((a,b)=>a-b);
    return {label:'Column '+(i+1),x:xs.length?xs[Math.floor(xs.length/2)]:headers[i].x,values:{},limits:{}};
  });
  function nearest(x){
    return columns.reduce((best,col)=>Math.abs(x-col.x)<Math.abs(x-best.x)?col:best);
  }
  headers.forEach((h,i)=>{const col=headers.length===width?columns[i]:nearest(h.x);col.label=h.label;});
  for(const [key,tokens] of amounts){
    for(const [i,t] of tokens.entries()){
      const col=tokens.length===width?columns[i]:nearest(t.x);
      if(t.less)col.limits[key]=t.value;else col.values[key]=t.value;
    }
  }
  const unit=s=>s.toLowerCase().replace(/containers?|pouches|bags?/g,'package').replace(/[^a-z0-9]/g,'');
  const servingText=unit(serving.split('(')[0]);
  let selected=width===1?0:columns.findIndex(c=>/^Per serving$/i.test(c.label));
  if(selected<0)selected=columns.findIndex(c=>{
    const label=unit(c.label.replace(/^per\s+/i,''));
    // "1 package" matches "Per package"; "2 cups" does not match "Per cup".
    return servingText===label || servingText==='1'+label;
  });
  return {serving,columns,selected,values:columns[selected]?.values||{},ambiguous:selected<0};
}

export function labelSource(id,name,portion,values){
  const metric=portion.match(/(\d+(?:[.,]\d+)?)\s*(ml|g)\b/i);
  const size=metric&&Number(metric[1].replace(',','.'));
  const base={id,name,labelScan:true,source:'Your nutrition label',portionLabel:portion};
  if(!size)return {...base,basis:'serving',perServing:values};
  const basis=metric[2].toLowerCase();
  return {...base,basis,[basis==='ml'?'servingMl':'servingGrams']:size,
    per100g:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,v==null?null:v*100/size]))};
}
