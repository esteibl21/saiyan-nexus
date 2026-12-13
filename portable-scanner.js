import {drinkRules,drinkType,inDrinkCategory} from './drink-types.mjs';
import {openFactsFields,openFactsProduct} from './scanner-product.mjs';
// Scanner for HTTPS installations hosted without a Python service. Images stay in the browser.
const engine = new URL('./engine/', import.meta.url);
const words = text => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/['’]s\b/g,'s').match(/[a-z0-9]+/g)||[];
const nutrients = ['c','p','f','carb','fat','caffeine','sugar','sodium','satFat','alcohol'];
const values = row => Object.fromEntries(nutrients.map((key,i)=>[key,row[i]??null]));
let catalogPromise, packageReader, sessionPromise, ingredientModel, ingredientLabels;
async function fetchAsset(name) {
  const r=await fetch(new URL(name,engine));
  if(!r.ok)throw Error('Scanner download unavailable. Reconnect and try again.');
  return r;
}
async function loadCatalog() {
  const response=await fetchAsset('products.gz');
  // Some hosts decompress gzip by extension before delivering it.
  const raw=new Uint8Array(await response.arrayBuffer());
  const text=raw[0]===31&&raw[1]===139?new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(raw);
  const rows=await text.json(), dishes=await (await fetchAsset('foods.json')).json();
  const byCode=new Map();
  rows.forEach((row,i)=>byCode.set(row[3].replace(/^0+/,''),i));
  return {rows,dishes,byCode};
}
async function indexNames(data){
  const terms=[],brandTerms=[],frequency=new Map();
  let lastYield=performance.now();
  for(const row of data.rows){
    const brand=words(row[1]);brandTerms.push(brand);
    const set=new Set([...brand,...words(row[2])]);terms.push(set);
    for(const t of set)frequency.set(t,(frequency.get(t)||0)+1);
    if(performance.now()-lastYield>24){
      await new Promise(resolve=>setTimeout(resolve,0));lastYield=performance.now();
    }
  }
  Object.assign(data,{terms,brandTerms,frequency});
}
function catalog(){return catalogPromise??=loadCatalog().catch(e=>{catalogPromise=null;throw e;});}
function packaged(row) {
  return {id:row[0],name:row[2].toLowerCase().includes(row[1].toLowerCase())?row[2]:row[1]+' · '+row[2],
    barcode:row[3],packageAmount:row[17],group:row[16],basis:row[15]==='ml'?'ml':'g',servingMl:row[15]==='ml'?row[4]:null,servingGrams:row[15]==='ml'?null:row[4],source:'USDA Branded Foods',per100g:values(row.slice(5))};
}
function referenceFood(row){return {id:row[0],name:row[1],source:'USDA FoodData Central',per100g:values(row.slice(2,12)),group:row[12],gramsPerFlOz:row[13],portionGrams:row[14],servingGrams:row[12]?row[14]:null};}
function dishMatches(query,data,group) {
  const singular = s=>s.replace(/s$/,'');
  const target=words(query).map(singular);
  const matches=data.dishes.filter(row=>(group!=='drinks'||row[12])&&target.every(w=>words(row[1]).some(x=>singular(x)===w)));
  const score=row=>(target.join(' ')===words(row[1].split(',')[0]).map(singular).join(' ')?0:1000)+row[1].length-(/, nfs/i.test(row[1])?12:0);
  return matches.sort((a,b)=>score(a)-score(b)).slice(0,12).map(referenceFood);
}
async function browseDrinks(category,data){
  const rules=await drinkRules(),seen=new Set();
  function take(rows,groupIndex,nameIndex,convert){
    const hits=[];
    for(const row of rows){
      const name=row[nameIndex];
      if(!row[groupIndex]||seen.has(name)||!inDrinkCategory(drinkType(name,rules),category))continue;
      seen.add(name);hits.push(convert(row));
      if(hits.length===12)break;
    }
    return hits;
  }
  const references=data.dishes.filter(row=>row[12]).sort((a,b)=>
    Number(b[1].toLowerCase()===category)-Number(a[1].toLowerCase()===category));
  return {total:data.rows.length+data.dishes.length,foods:[...take(references,12,1,referenceFood),...take(data.rows,16,2,packaged)]};
}
function search(query,data,group,minimum=[]){
  if(minimum.length){
    const target=words(query),hits=[];
    function consider(row,index,start,portion,brand){
      let distance=0;
      for(const [key,min] of minimum){
        const n=row[start+nutrients.indexOf(key)];
        if(n==null||n*portion/100<min)return;
        distance+=n*portion/100/min-1;
      }
      hits.push({distance,index,brand,name:brand?row[2]:row[1]});
    }
    data.dishes.forEach((r,i)=>{if(target.every(w=>words(r[1]).includes(w)))consider(r,i,2,r[14]||100,false);});
    data.rows.forEach((r,i)=>{if(target.every(w=>data.terms[i].has(w)))consider(r,i,5,r[4]||100,true);});
    hits.sort((a,b)=>a.distance-b.distance||a.name.length-b.name.length);
    return {total:hits.length,foods:hits.slice(0,24).map(({index,brand})=>brand?packaged(data.rows[index]):referenceFood(data.dishes[index]))};
  }
  const target=words(query);
  const indices=[];
  data.terms.forEach((set,i)=>{if((group!=='drinks'||data.rows[i][16])&&target.length&&target.every(w=>set.has(w)))indices.push(i);});
  indices.sort((a,b)=>data.terms[a].size-data.terms[b].size||data.rows[b][0]-data.rows[a][0]);
  const labels=new Set(), branded=[];
  for(const i of indices){const p=packaged(data.rows[i]);if(labels.has(p.name))continue;labels.add(p.name);branded.push(p);if(branded.length===12)break;}
  const prepared=dishMatches(query,data,group);
  return {total:data.rows.length+data.dishes.length,foods:[...prepared.slice(0,branded.length?8:12),...branded].slice(0,12)};
}
async function product(code,data,signal){
  const index=data.byCode.get(code.replace(/^0+/,''));
  if(index!==undefined)return packaged(data.rows[index]);
  let result;
  try{
    const r=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields='+openFactsFields,{signal});
    if(!r.ok&&r.status!==404)throw Error();
    result=await r.json();
  }catch{throw Error('Product lookup is temporarily unavailable. Try again or search by name.');}
  if(result.status!==1)throw Error('Product not found. Search by name or photograph the package front.');
  return openFactsProduct(result.product,code);
}
function packageMatches(text,data){
  const ignore=new Set(words('the by snacks chips chip snack tortilla flavored flavour flavor and a co inc company foods natural potato'));
  const observed=new Set(words(text)), ranked=[];
  data.rows.forEach((row,i)=>{
    const brand=data.brandTerms[i].filter(w=>!ignore.has(w));
    if(!brand.length||!brand.every(w=>observed.has(w)))return;
    const detail=[...data.terms[i]].filter(w=>!ignore.has(w)&&!brand.includes(w));
    let matched=0,total=0,count=0;
    for(const w of detail){
      const weight=Math.min(7,Math.log1p(data.rows.length/data.frequency.get(w)));
      total+=weight;if(observed.has(w)){matched+=weight;count++;}
    }
    if(matched)ranked.push({i,count,coverage:matched/total,score:matched*(.6+.4*matched/total)});
  });
  ranked.sort((a,b)=>b.score-a.score||b.coverage-a.coverage);
  if(!ranked.length)return null;
  const top=ranked[0], options=[],seen=new Set();
  for(const {i} of ranked){const p=packaged(data.rows[i]);if(!seen.has(p.name)){options.push(p);seen.add(p.name);}if(options.length===5)break;}
  const identity=i=>[...data.terms[i]].filter(w=>!ignore.has(w)).sort().join(' ');
  const bestIdentity=identity(top.i), bestLabel=JSON.stringify(data.rows[top.i].slice(4));
  const other=ranked.find(r=>identity(r.i)!==bestIdentity && JSON.stringify(data.rows[r.i].slice(4))!==bestLabel);
  return {kind:'package',match:top.coverage>=.62&&(top.count>=2||top.coverage===1)&&(!other||top.score-other.score>.65)?options[0]:null,alternatives:options};
}
async function classifier(ort){
  const config=await (await fetchAsset('model.json')).json();
  if(config.bundled && document.documentElement.hasAttribute('data-android'))return ort.InferenceSession.create(new URL('food101.onnx',engine).href,{executionProviders:['wasm']});
  const cache=await caches.open('training-chamber-models-v1');
  const parts=[];
  for(const name of config.parts){
    const url=new URL(name,engine).href, saved=await cache.match(url);
    parts.push(await (saved||await fetchAsset(name)).arrayBuffer());
  }
  const bytes=new Uint8Array(await new Blob(parts).arrayBuffer());
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  if(hash!==config.sha256){
    await Promise.all(config.parts.map(name=>cache.delete(new URL(name,engine).href)));
    throw Error('Model download was incomplete. Try again.');
  }
  for(const [i,name] of config.parts.entries()){
    const url=new URL(name,engine).href;
    if(!await cache.match(url))try{await cache.put(url,new Response(parts[i]));}catch{/* Low-space devices can still scan. */}
  }
  return ort.InferenceSession.create(bytes,{executionProviders:['wasm']});
}
async function rankIngredients(ort,bitmap){
  const session=await (ingredientModel??=ort.InferenceSession.create(new URL('ingredient-vision.onnx',engine).href,{executionProviders:['wasm']}).catch(e=>{ingredientModel=null;throw e;}));
  const labels=await (ingredientLabels??=fetchAsset('ingredient-labels.json').then(r=>r.json()).catch(e=>{ingredientLabels=null;throw e;}));
  const canvas=document.createElement('canvas');canvas.width=canvas.height=224;
  const ctx=canvas.getContext('2d'),side=Math.min(bitmap.width,bitmap.height);
  ctx.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,224,224);
  const image=ctx.getImageData(0,0,224,224).data,n=224*224,input=new Float32Array(3*n);
  const mean=[.48145466,.4578275,.40821073],std=[.26862954,.26130258,.27577711];
  for(let i=0;i<n;i++)for(let c=0;c<3;c++)input[c*n+i]=(image[i*4+c]/255-mean[c])/std[c];
  const tensor=new ort.Tensor('float32',input,[1,3,224,224]);
  try{
    const output=(await session.run({pixel_values:tensor})).image_embeds;
    try{
      const v=output.data,length=Math.hypot(...v)||1;
      const similarity=w=>w.reduce((sum,x,i)=>sum+x*v[i],0)/length;
      return labels.map(([name,w,ref])=>[name,similarity(w)+(ref?1.25*Math.max(0,similarity(ref)-.88):0)]).sort((a,b)=>b[1]-a[1]);
    }finally{output.dispose();}
  }finally{tensor.dispose();}
}
async function textEngine(){
  const ort=await import(new URL('ort.wasm.min.mjs',engine));
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=engine.href;
  packageReader??=(await import('./portable-ocr.js')).createPackageReader(ort,engine);
  return {ort,read:packageReader};
}
async function recognize(blob,data,signal){
  signal.throwIfAborted();
  const bitmap=await createImageBitmap(blob);
  try {
    const {ort,read}=await textEngine();
    const text=await read(bitmap,signal);
    signal.throwIfAborted();
    const branded=packageMatches(text,data);
    const drink=text.match(/\b(?:beer|lager|wine|whisk(?:e)?y|vodka|tequila|rum|cider|coffee|tea|cola|juice|lemonade|energy drink|sports drink|seltzer)\b/i);
    if(drink&&!branded?.match){
      const alternatives=dishMatches(drink[0].toLowerCase()==='lager'?'beer':drink[0],data,'drinks');
      return {kind:'beverage',match:null,alternatives:[...(branded?.alternatives||[]).slice(0,3),...alternatives.slice(0,5)]};
    }
    if(branded)return branded;
    if(/nutrition facts|ingredients|net w[et]|flavo[u]?red/i.test(text))
      return {kind:'package',match:null,alternatives:[],suggestions:[]};
    const session=await (sessionPromise??=classifier(ort).catch(e=>{sessionPromise=null;throw e;}));
    signal.throwIfAborted();
    const canvas=document.createElement('canvas');canvas.width=canvas.height=224;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0,224,224);
    const image=ctx.getImageData(0,0,224,224).data,n=224*224,arr=new Float32Array(n*3);
    for(let i=0;i<n;i++)for(let c=0;c<3;c++)arr[c*n+i]=(image[i*4+c]/255-[.485,.456,.406][c])/[.229,.224,.225][c];
    const input=new ort.Tensor('float32',arr,[1,3,224,224]);
    const output=await session.run({[session.inputNames[0]]:input}),tensor=output[session.outputNames[0]];
    const scores=Array.from(tensor.data);input.dispose();tensor.dispose();
    const labels=await (await fetchAsset('labels.json')).json();
    const rank=scores.map((v,i)=>i).sort((a,b)=>scores[b]-scores[a]).slice(0,3);
    const suggestions=rank.map(i=>labels[i].replaceAll('_',' '));
    const total=scores.reduce((n,x)=>n+Math.exp(x-scores[rank[0]]),0);
    const p=1/total,second=Math.exp(scores[rank[1]]-scores[rank[0]])/total;
    const candidates=(await rankIngredients(ort,bitmap)).slice(0,3),best=suggestions[0];
    if(candidates.some(([name])=>name===best)&&p>=.65&&p-second>=.2){
      const alternatives=dishMatches(best,data);
      return {kind:'dish',match:alternatives[0]||null,alternatives,suggestions:[best]};
    }
    return {kind:'dish',match:null,alternatives:[],suggestions:candidates.filter(([name,score])=>score>=.39&&candidates[0][1]-score<=.023&&!['food package','empty bowl'].includes(name)).map(([name])=>name)};
  } finally {bitmap.close();}
}
export async function scannerRequest(path,signal,body){
  if(path==='nutrition-label'){
    const bitmap=await createImageBitmap(body);
    try{return {blocks:await (await textEngine()).read(bitmap,signal,true)};}
    finally{bitmap.close();}
  }
  const data=await catalog();signal.throwIfAborted();
  if(path.startsWith('barcode/'))return product(path.slice(8),data,signal);
  const q=new URLSearchParams(path.split('?')[1]);
  if(path.startsWith('foods?')&&q.get('group')==='drinks'&&q.get('category'))return browseDrinks(q.get('category'),data);
  await (data.nameIndex??=indexNames(data).catch(error=>{delete data.nameIndex;throw error;}));
  signal.throwIfAborted();
  if(path.startsWith('foods?'))return search(q.get('q')||'',data,q.get('group'),['c','p','f','carb','fat'].filter(k=>+q.get(k)>0).map(k=>[k,+q.get(k)]));
  return recognize(body,data,signal);
}
