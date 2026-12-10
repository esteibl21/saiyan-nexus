// OCR returns separate boxes for nutrient names, quantities and daily-value percentages.
export function readNutritionPanel(blocks){
  const rows=[];
  for(const box of [...blocks].sort((a,b)=>a.y-b.y || a.x-b.x)){
    const last=rows.at(-1);
    if(last && Math.abs(box.y-last.y)<=Math.max(3,.48*Math.min(last.h,box.h)))last.boxes.push(box);
    else rows.push({y:box.y,h:box.h,boxes:[box]});
  }
  const lines=rows.map(row=>row.boxes.sort((a,b)=>a.x-b.x).map(b=>b.text).join(' ')
    .normalize('NFKC').replace(/[|]/g,' ').replace(/\s+/g,' ').trim());
  const labels={c:/^calories(?!\s*from)/i,p:/^protein/i,f:/^(?:dietary\s*)?fib(?:er|re)/i,
    carb:/^(?:total\s*)?carbohydrates?/i,fat:/^total\s*fat/i,satFat:/^saturated\s*fat/i,
    caffeine:/^caffeine/i,sugar:/^(?:total\s*)?sugars?/i,sodium:/^sodium/i,alcohol:/^alcohol(?!\s*by)/i};
  const values={};
  let serving='',ambiguous=false;
  for(let i=0;i<lines.length;i++){
    const line=lines[i], next=lines[i+1]||'';
    const portion=/^serving\s*size\s*[:.]?\s*(.*)/i.exec(line);
    if(portion){serving=portion[1]||(/^\d/.test(next)?next:'');continue;}
    for(const [key,label] of Object.entries(labels)){
      const match=line.match(label);
      if(!match)continue;
      const tail=line.slice(match[0].length).trim()||next;
      // Ignore percentages, less-than quantities and multi-column amounts that need a human choice.
      const parts=tail.replace(/\d+(?:[.,]\d+)?\s*%/g,'').trim();
      const amount=/^[:\s]*(\d+(?:[.,]\d+)?|\.\d+)\s*(mg|mcg|µg|g|kcal)?(?![a-z\d.,])/i.exec(parts);
      if(!amount||(!amount[2]&&key!=='c'))continue;
      if(/\d/.test(parts.slice(amount[0].length))){ambiguous=true;delete values[key];continue;}
      const unit=(amount[2]||'kcal').toLowerCase();
      if((key==='c')!==(unit==='kcal'))continue;
      const number=Number(amount[1].replace(',','.'));
      const grams=number*(unit==='mg'?.001:['mcg','µg'].includes(unit)?.000001:1);
      values[key]=Number(((key==='sodium'||key==='caffeine')?grams*1000:grams).toFixed(5));
    }
  }
  return {values,serving,ambiguous};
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
