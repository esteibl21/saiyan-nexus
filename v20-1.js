'use strict';

const round201 = value => Math.round(value * 100) / 100;
const nutrientKeys201 = ['c','p','f','carb','fat'];
const extraNutrients = {
  caffeine:['Caffeine','mg'], sugar:['Total sugar','g'], sodium:['Sodium','mg'],
  satFat:['Saturated fat','g'], alcohol:['Alcohol','g']
};
function activeNutrients() {
  return Object.keys(extraNutrients).filter(key=>S.trackedNutrients?.includes(key));
}
function dailyExtraNutrients() {
  const record=log(),recipes=recipesFor201(),rows=[];
  const referenceRecipes=S.blankFood13?[...recipes,...classicRecipes201(true)]:recipes;
  for(const slot of trackerSlots()){
    const row=slot[3][smartIndex(slot,record)];
    if(!row)continue;
    const recipe=referenceRecipes.find(r=>r.name===row[0] && r.portion===row[1] && (r.slot===slot[1]||r.slot==='any'))||referenceRecipes.find(r=>r.name===row[0]&&r.portion===row[1]);
    const food={...recipe,...record.labelNutrients?.[slot[2]],name:row[0],portion:row[1]};
    rows.push(foodPortions.enrich(food,recipe&&recipeParts201(recipe)));
  }
  for(const food of record.customFoods||[])if(record['custom_'+food.id] && !food.quickNutrient && food.id!=='nexus_quick_intake'){
    const recipe=referenceRecipes.find(r=>r.name===food.name&&(r.portion===food.portionPerServing||r.portion===food.portion));
    const parts=food.parts201;
    const placeholder=parts?.length===1 && parts[0].name===food.name && parts[0].unit==='servings' && !parts[0].source;
    rows.push(foodPortions.enrich(food,(!placeholder&&parts?.length)?parts:recipe&&recipeParts201(recipe),Number(food.servings)||1));
  }
  return rows;
}
function hasNutrientAmount(row,key) {
  const value=row[key];
  return value!=null && value!=='' && Number.isFinite(Number(value));
}
function nutrientTotal(rows,key) {
  const reported=rows.filter(row=>hasNutrientAmount(row,key));
  if(rows.length && !reported.length)return '—';
  const total=reported.reduce((sum,row)=>sum+Number(row[key]),0);
  const partial=reported.filter(row=>row.partialNutrients?.includes(key)).length;
  const estimated=reported.some(row=>row.estimatedNutrients?.includes(key));
  return (partial?'≥ ':'')+(estimated?'~':'')+round201(total)+' '+extraNutrients[key][1]+(partial?' · '+partial+' partial':'');
}
const nutrientNames201 = ['Calories','Protein','Fiber','Carbohydrate','Fat'];
const category201 = () => ['shop','meals','groceries','rotation'].includes(view) ? 'groceries' :
  ['daily','weekly','exercises','exercise','training','guide'].includes(view) ? 'training' :
  ['home','progress'].includes(view) ? view : 'nutrition';

function cardEntries201() {
  const seen = new Map();
  return [...main.querySelectorAll('section,.homecard,.powercompact,.exercise')].map((el,i) => {
    const title = el.querySelector('h2,h3,.slotname,small,b,label')?.textContent.trim() || 'Card '+(i+1);
    const label = title.split(' · ')[0].slice(0,65);
    const base = view+'|'+label;
    const ordinal = (seen.get(base)||0)+1;
    seen.set(base,ordinal);
    return ['card:'+base+'|'+ordinal,el,label+(ordinal>1?' ('+ordinal+')':'')];
  });
}

async function compactPhoto201(file,maxSize) {
  if(!file || file.size>25e6) throw Error('Choose an image smaller than 25 MB.');
  const url=URL.createObjectURL(file);
  try {
    const img=new Image();img.src=url;await img.decode();
    const scale=Math.min(1,maxSize/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='#111';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.83);
  } finally {URL.revokeObjectURL(url)}
}
async function foodPhotoStore201(mode,operation){
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('saiyanNexusFoodPhotos201',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('images');
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  try{return await new Promise((resolve,reject)=>{
    const tx=db.transaction('images',mode),req=operation(tx.objectStore('images'));
    tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);
  })}finally{db.close()}
}
async function saveFoodPhoto201(id,file){
  const image=await compactPhoto201(file,1100);
  return foodPhotoStore201('readwrite',s=>s.put(image,id));
}
function validBarcode201(code){
  if(!/^(?:\d{8}|\d{12,14})$/.test(code))return false;
  const digits=[...code].reverse().map(Number);
  return digits.reduce((a,d,i)=>a+d*(i%2?3:1),0)%10===0;
}

// The original menus store only calories, protein and fiber. Keep unrecorded
// carbohydrate and fat visible as unknown until the user supplies label values.
function legacyMacros201(row,done,l){
  const base=[row[2],row[3],row[4],row[5],row[6]];
  return base.map((v,i)=>{
    const x=l['override_'+done+'_'+i];
    return x!==undefined&&x!==''?Number(x):v==null||v===''?null:Number(v);
  });
}
function total201(){
  const l=log(),totals=[0,0,0,0,0],missing=[0,0,0,0,0];
  const add=(values,partial)=>values.forEach((n,i)=>{
    if(n==null||!Number.isFinite(+n)){missing[i]++;return;}
    totals[i]+=+n;if(partial?.includes(nutrientKeys201[i]))missing[i]++;
  });
  for(const slot of trackerSlots()){
    const row=slot[3][smartIndex(slot,l)];
    if(row)add(legacyMacros201(row,slot[2],l));
  }
  for(const x of l.customFoods||[])if(l['custom_'+x.id]){
    const food=foodPortions.enrich(x,x.parts201,Number(x.servings)||1);
    add(nutrientKeys201.map(k=>food[k]),food.partialNutrients);
  }
  return {totals,missing};
}
function macroPanel201(){
  const {totals,missing}=total201(),l=log();
  const el=document.createElement('section');el.className='summary201';
  el.innerHTML='<h2>Consumed today</h2><small>Original menu portions use estimated macros. Edit a food below to match its label.</small>'+nutrientNames201.map((name,i)=>
    `<div class="guide-row"><b>${name}</b><span>${round201(totals[i])} ${i?'g':'kcal'}${missing[i]?' + unrecorded':''}</span></div>`).join('');
  for(const slot of trackerSlots()){
    const row=slot[3][smartIndex(slot,l)];if(!row)continue;
    addMacroFields201(el,row[0],legacyMacros201(row,slot[2],l), (i,v)=>{l['override_'+slot[2]+'_'+i]=v}, (l.labelNutrients??={})[slot[2]]??={});
  }
  for(const x of l.customFoods||[])if(l['custom_'+x.id]){
    addMacroFields201(el,x.name,nutrientKeys201.map(k=>x[k]),(i,v)=>{if(v==='')delete x[nutrientKeys201[i]];else x[nutrientKeys201[i]]=+v},x);
    if(x.foodPhoto201){
      const b=document.createElement('button');b.textContent='View food photo · '+x.name;
      b.onclick=async()=>{try{const src=await foodPhotoStore201('readonly',s=>s.get(x.foodPhoto201));if(!src)throw Error('Photo unavailable on this device');const img=new Image();img.src=src;img.alt=x.name;img.style.maxWidth='100%';b.replaceWith(img)}catch(err){b.textContent=err.message}};el.append(b);
    }
  }
  main.prepend(el);
}
function addMacroFields201(el,title,values,update,extra={}){
  const d=document.createElement('details');d.innerHTML='<summary>'+esc(title)+' · edit macros</summary>';
  nutrientNames201.forEach((name,i)=>{
    const label=document.createElement('label');label.textContent=name+(i?' (g)':' (kcal)');
    const input=document.createElement('input');input.type='number';input.step='any';input.min=0;
    input.value=values[i]??'';input.placeholder='Enter label value';
    input.onchange=()=>{if(!input.validity.valid)return;update(i,input.value);save();render()};label.append(input);d.append(label);
  });
  for(const key of Object.keys(extraNutrients)){
    const [name,unit]=extraNutrients[key],label=document.createElement('label'),input=document.createElement('input');
    label.textContent=name+' ('+unit+')';input.type='number';input.step='any';input.min=0;input.value=extra[key]??'';
    input.onchange=()=>{if(input.validity.valid){if(input.value==='')delete extra[key];else extra[key]=input.valueAsNumber;for(const flag of ['estimatedNutrients','partialNutrients'])if(extra[flag])extra[flag]=extra[flag].filter(k=>k!==key);save();render()}};
    label.append(input);d.append(label);
  }
  el.append(d);
}

const normalize201=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
const qty201=(name,amount,unit)=>({name,amount,unit});
const ingredientId201=i=>normalize201(i.name)+'|'+i.unit;
function recipeParts201(meal){
  if(meal.parts201)return meal.parts201;
  if(!String(meal.id).startsWith('m16_')){
    const parts=(meal.portion||'').split(', ').map(t=>t.match(/^(\d+(?:\.\d+)?) × (.+)$/));
    if(parts.length&&parts.every(Boolean))return parts.map(m=>qty201(m[2],+m[1],'servings'));
    return [qty201(meal.name,1,'servings')];
  }
  const [base,side]=meal.ingredients.split(', ');
  if(['dinner','lunchChoice'].includes(meal.slot)){
    const portions={'Potatoes':[200,'g'],'Brown rice':[1,'cups cooked'],'Quinoa':[1,'cups cooked'],'Whole grain wrap':[1,'each'],'Whole wheat bread':[2,'slices'],'Sweet potato':[150,'g']};
    const [amount,unit]=portions[side]||[1,'servings'];
    return [qty201(base,meal.slot==='dinner'?150:100,'g'),qty201(side,amount,unit)];
  }
  if(meal.slot==='shakeChoice'){
    const protein=base.startsWith('Whey')?'Whey protein':'Plant protein';
    const mixer=base.split(' + ')[1];
    return [qty201(protein,1,'scoops'),...(mixer==='water'?[]:[qty201(mixer,1,'cups')]),qty201(side,1,'servings')];
  }
  return [qty201(base,meal.slot==='am'?.5:1,'servings'),qty201(side,1,'servings')];
}
function recipesFor201(){
  const recipes=[...classicRecipes201(),...window.recipes201,...(S.library11||[]),...(S.meals11||[])];
  if(!S.blankFood13||!savedFoodLikes().trim())return recipes;
  // Setup clears the default menu slots. Their recipes can still match a person's likes.
  const known=new Set(recipes.map(r=>r.name.toLowerCase()));
  const match=foodPreferenceMatch(savedFoodLikes(),S.profile14?.exclude,S.profile14?.diet);
  for(const r of classicRecipes201(true)){
    const fit=match(recipePreferenceText(r)),name=r.name.toLowerCase();
    if(fit.allowed&&fit.liked&&!known.has(name)){recipes.push(r);known.add(name);}
  }
  return recipes;
}
function groceryMeasure201(part){
  const unit=String(part.unit||'servings').toLowerCase(),name=normalize201(part.name);
  const mass={g:1,grams:1,kg:1000,oz:28.349523125,lb:453.59237};
  const volume={ml:1,l:1000,'fl oz':29.5735295625,cups:236.5882365,tbsp:14.78676478125,tsp:4.92892159375};
  const ref=foodPortions.ingredient({...part,amount:1});
  if(ref?.source.basis==='g')return {key:foodPortions.canonicalName(ref.source).toLowerCase()+'|mass',factor:ref.amount};
  if(mass[unit])return {key:name+'|mass',factor:mass[unit]};
  if(volume[unit])return {key:name+'|volume',factor:volume[unit]};
  return {key:name+'|'+unit,factor:1};
}
function required201(plans){
  const items=new Map();
  for(const plan of plans){
    const parts=plan.parts?.length?plan.parts:recipeParts201(recipesFor201().find(r=>r.name===plan.name)||plan);
    for(const part of parts){
      const measure=groceryMeasure201(part),entry=items.get(measure.key)||{...part,amount:0};
      entry.amount+=Number(part.amount)*Number(plan.servings??1)*measure.factor/groceryMeasure201(entry).factor;
      items.set(measure.key,entry);
    }
  }
  return [...items.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
function currentPlans201(){return (S.weekPlans201||{})[S.week]||[]}
function setPlans201(rows){(S.weekPlans201??={})[S.week]=rows;save();render()}
function stock201(part){
 const measure=groceryMeasure201(part);
 return Object.values(S.pantry201||{}).reduce((total,p)=>{
   const other=groceryMeasure201(p);
   return total+(other.key===measure.key?Number(p.amount)*other.factor/measure.factor:0);
 },0);
}
function purchase201(part,amount){
 const id=ingredientId201(part),pantry=S.pantry201??={};
 pantry[id]={...part,amount:(Number(pantry[id]?.amount)||0)+amount};
}
function measuredServing201(count,amount,unit){
 const fractions={0.25:'¼',0.5:'½',0.75:'¾'};
 const label=fractions[count]||String(count);
 return label+(count<=1?' serving':' servings')+' · '+Number(amount.toFixed(2))+' '+unit;
}
function mealPortion201(meal,library){
 const previous=/^(\d+(?:\.\d+)?)\s+servings?$/i.exec(meal.portion||'');
 if(previous && meal.scannerSource){
  const {grams,ml,servings}=meal.scannerSource;
  if(Number.isFinite(servings))return servings+' menu '+(servings===1?'serving':'servings');
  if(Number.isFinite(grams)||Number.isFinite(ml))return measuredServing201(+previous[1],grams??ml,grams!=null?'g':'mL');
 }
 const specific=s=>typeof s==='string' && s.trim() && !/^(?:label serving|(?:\d+(?:\.\d+)?\s*(?:×\s*)?)?servings?)$/i.test(s.trim());
 if(specific(meal.portion))return meal.portion.trim();
 const embedded=/\(([^)]*\d[^)]*(?:cups?|oz|grams?|g|ml|tbsp|tsp|pieces?|slices?)[^)]*)\)/i.exec(meal.name||'');
 if(embedded)return embedded[1];
 const recipe=library?.find(r=>r.name===meal.name && specific(r.portion));
 if(recipe)return recipe.portion;
 return (meal.parts||meal.parts201||[]).filter(p=>p.name && p.amount>0 && p.unit &&
   !(p.name===meal.name && /serving/i.test(p.unit))).map(p=>[p.amount,p.unit,p.name].join(' ')).join(', ');
}
function servingText201(portion,count=1){
 const amount=Number(count)||1,servings=amount+(amount===1?' serving':' servings');
 return portion?(amount===1?portion:servings+' · '+portion+' per serving'):servings+' · portion size unrecorded';
}
function createPlan201(recipe,day,servings){
  recipe=foodPortions.enrich(recipe,recipeParts201(recipe));
  return {id:(crypto.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)),day,servings,name:recipe.name,slot:recipe.slot,scannerSource:recipe.scannerSource,imageUrl:recipe.imageUrl,foodPhoto201:recipe.foodPhoto201,portion:mealPortion201(recipe),
    parts:recipeParts201(recipe),partialNutrients:recipe.partialNutrients,estimatedNutrients:recipe.estimatedNutrients,extraNutrition:Object.fromEntries(Object.keys(extraNutrients).filter(k=>recipe[k]!=null).map(k=>[k,recipe[k]])),nutrition:nutrientKeys201.map(k=>recipe[k]??null)};
}
function plannedFood201(plan){
 const perServing=mealPortion201(plan,plan.portion?undefined:recipesFor201());
 const food={id:'plan_'+plan.id,name:plan.name,parts201:plan.parts,partialNutrients:plan.partialNutrients,estimatedNutrients:plan.estimatedNutrients,scannerSource:plan.scannerSource,imageUrl:plan.imageUrl,foodPhoto201:plan.foodPhoto201,time:plan.time?mealClockLabel(plan.time):'Planned meal',portion:servingText201(perServing,plan.servings),portionPerServing:perServing,servings:plan.servings};
 nutrientKeys201.forEach((k,i)=>{if(plan.nutrition?.[i]!=null)food[k]=round201(plan.nutrition[i]*plan.servings)});
 for(const key of Object.keys(extraNutrients))if(plan.extraNutrition?.[key]!=null)food[key]=round201(plan.extraNutrition[key]*plan.servings);
 return foodPortions.enrich(food,plan.parts,plan.servings);
}
function logPlan201(plan,useDisplayedPortion=false){
 const dest=S.week+'-'+plan.day,prior=S.logs[dest],record={...prior},food=plannedFood201(plan),id=food.id;
 if(record['custom_'+id])return;
 const foods=record.customFoods||[],old=foods.find(x=>x.id===id);
 record.customFoods=[...foods.filter(x=>x.id!==id),old && !useDisplayedPortion?old:food];
 record['custom_'+id]=true;
 if(+plan.day===S.day){
  const slot=trackerSlots().find(s=>s[1]===plan.slot);
  if(slot){record[slot[2]]=false;if(plan.id!=='slot_'+slot[1])record['custom_plan_slot_'+slot[1]]=false;}
 }
 S.logs[dest]=record;
 if(!save()){if(prior)S.logs[dest]=prior;else delete S.logs[dest];alert('Unable to save this meal.');return}
 render();
}
function groceries201(){
  const recipes=recipesFor201(),plans=currentPlans201(),needed=required201(plans);
  const el=document.createElement('section');el.className='planner201';
  const opts=recipes.map((x,i)=>`<option value="${i}">${esc(x.name)}</option>`).join('');
  el.innerHTML=`<h2>Weekly meal planner</h2><label>Program week ${weekInput()}</label>
  <form data-plan><label>Day<select name="day">${options(days,S.day)}</select></label>
  <label>Meal<select name="meal">${opts}</select></label><label>Servings<input name="servings" type="number" min=".25" step=".25" value="1" required></label>
  <button>Add planned meal</button></form><div data-schedule></div>
  <h3>Groceries for week ${S.week}</h3><div data-needs></div>
  <details data-stock><summary>Pantry inventory</summary><form data-pantry><label>Ingredient<select name="part"></select></label><label>Quantity on hand<input name="amount" type="number" min="0" step="any" required></label><button>Update pantry</button></form><div data-inventory></div></details>
  <details><summary>Pantry meal recommendations</summary><p>Ranked by missing ingredients, then fit to your daily calorie and protein targets per meal.</p><div data-recs></div></details>
  <details><summary>Manual shopping items</summary><form data-manual><label>Item and quantity<input name="item" required maxlength="160"></label><button>Add item</button></form><div data-extras></div></details>`;
  const q=x=>el.querySelector(x);
  function action(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b}
  for(const p of [...plans].sort((a,b)=>a.day-b.day)){
    const line=document.createElement('div');line.className='planrow201';const eaten=S.logs[S.week+'-'+p.day]?.['custom_plan_'+p.id];
    line.textContent=days[p.day]+' · '+p.name+' × '+p.servings+' ';
    const logButton=action(eaten?'Logged as eaten':'Log as eaten',()=>logPlan201(p));logButton.disabled=!!eaten;
    line.append(logButton,action('Remove plan',()=>setPlans201(plans.filter(x=>x.id!==p.id))));q('[data-schedule]').append(line);
  }
  const form=q('[data-plan]');form.onsubmit=e=>{e.preventDefault();const recipe=recipes[+form.meal.value];if(recipe)setPlans201([...plans,createPlan201(recipe,+form.day.value,+form.servings.value)])};
  const display=i=>i.name+' · '+round201(i.amount)+' '+i.unit;
  const missing=needed.map(i=>({...i,amount:Math.max(0,i.amount-stock201(i))})).filter(i=>i.amount>0.0001);
  q('[data-needs]').textContent=missing.length?'':plans.length?'Your pantry covers all planned ingredients.':'Add a meal to calculate quantities.';
  missing.forEach(i=>{const p=document.createElement('p');p.textContent=display(i)+' ';const purchased=action('Add to pantry',()=>{
    purchase201(i,i.amount);save();render();
  });purchased.className='pantry201-buy';p.append(purchased);q('[data-needs]').append(p)});
  const available=new Map();for(const r of recipes)for(const part of recipeParts201(r))available.set(ingredientId201(part),part);
  for(const part of [...needed,...Object.values(S.pantry201||{})])available.set(ingredientId201(part),part);
  const pantry=q('[data-pantry]'),select=pantry.part;
  for(const [k,p] of [...available].sort((a,b)=>a[1].name.localeCompare(b[1].name)))select.add(new Option(p.name+' ('+p.unit+')',k));
  select.onchange=()=>pantry.amount.value=S.pantry201?.[select.value]?.amount||0;if(select.length)select.onchange();
  pantry.onsubmit=e=>{e.preventDefault();const p=available.get(select.value);if(!p)return;S.pantry201??={};if(+pantry.amount.value)S.pantry201[select.value]={...p,amount:+pantry.amount.value};else delete S.pantry201[select.value];save();render();main.querySelector('[data-stock]').open=true};
  for(const p of Object.values(S.pantry201||{})){const line=document.createElement('p');line.textContent=display(p);q('[data-inventory]').append(line)}
  const [cGoal,pGoal]=mids();
  const ranked=recipes.map((r,i)=>({r,i,missing:recipeParts201(r).filter(p=>stock201(p)<p.amount),fit:Math.abs(r.c/cGoal-1/3)+Math.abs(r.p/pGoal-1/3)})).sort((a,b)=>a.missing.length-b.missing.length||a.fit-b.fit);
  for(const v of ranked.slice(0,5)){
    const p=document.createElement('p');p.textContent=v.r.name+' · '+(v.missing.length?'Need '+v.missing.map(i=>display({...i,amount:i.amount-stock201(i)})).join(', '):'Ready from pantry')+' ';
    p.append(action('Choose meal',()=>{form.meal.value=v.i;form.scrollIntoView({block:'center'});form.servings.focus()}));q('[data-recs]').append(p);
  }
  const manual=q('[data-manual]');manual.onsubmit=e=>{e.preventDefault();const name=manual.elements.namedItem('item').value.trim();if(name){((S.shopping201??={})[S.week]??=[]).push(name);save();render();main.querySelector('[data-manual]').closest('details').open=true}};
  (S.shopping201?.[S.week]||[]).forEach((n,i)=>{const line=document.createElement('p');line.textContent=n+' ';line.append(action('Remove',()=>{S.shopping201[S.week].splice(i,1);save();render()}));q('[data-extras]').append(line)});
  main.prepend(el);
}

function weekNutrition201(){
  const current=S.day,section=document.createElement('section');
  let rows='';
  try{
    days.forEach((label,day)=>{
      if(!S.logs[S.week+'-'+day])return;
      S.day=day;const {totals,missing}=total201();
      rows+='<tr><th scope="row">'+esc(label)+'</th>'+[0,1,3,4,2].map(i=>'<td>'+round201(totals[i])+(missing[i]?' + ?':'')+'</td>').join('')+'</tr>';
    });
  }finally{S.day=current}
  section.innerHTML='<h2>Nutrition · week '+S.week+'</h2><div class="nutri-table201"><table><thead><tr><th>Day</th><th>kcal</th><th>Protein g</th><th>Carbs g</th><th>Fat g</th><th>Fiber g</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
  main.prepend(section);
}
const originalRender201=render;
render=function(){
  originalRender201();
  if(['shop','groceries','daymeals','nutritionlog'].includes(view)){
    if(['shop','groceries'].includes(view))groceries201();
    else {
      macroPanel201();
      const todayPlans=currentPlans201().filter(p=>p.day===S.day);
      if(todayPlans.length){
        const section=document.createElement('section');section.innerHTML='<h2>Planned today</h2>';
        for(const p of todayPlans){const line=document.createElement('p');line.textContent=p.name+' × '+p.servings+' ';const eaten=!!log()['custom_plan_'+p.id];const b=document.createElement('button');b.textContent=eaten?'Logged as eaten':'Log as eaten';b.disabled=eaten;b.onclick=()=>logPlan201(p);line.append(b);section.append(line)}main.prepend(section);
      }
      const b=document.createElement('button');b.textContent='Plan meals & groceries';b.onclick=()=>tab('shop');main.prepend(b);
    }
  }
  if(view==='home'){
    const grid=main.querySelector('.homegrid'),{totals,missing}=total201();
    if(grid)for(const i of [3,4]){const card=document.createElement('div');card.className='homecard';card.innerHTML='<small>'+nutrientNames201[i]+'</small><div class="homevalue">'+round201(totals[i])+' g</div><small>'+(missing[i]?'Some entries lack label values':'Consumed today')+'</small>';grid.append(card)}
  }
  if(view==='progress')weekNutrition201();
  paintStudio202();
};
render();
