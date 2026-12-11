// Release packaging selects a separate storage namespace for each edition.
const chamberEdition = "upgrade";
const chamberSeed = null;
const chamberKey = name => chamberEdition === 'upgrade' ? name : 'training-chamber:' + chamberEdition + ':' + name;
const chamberStorage = {
  getItem(name) { return localStorage.getItem(chamberKey(name)); },
  setItem(name, value) { localStorage.setItem(chamberKey(name), value); }
};
const chamberDatabase = (name, version) => indexedDB.open(chamberKey(name), version);

// Show the next scene edge to edge even while the web interface is loading.
if (!document.documentElement.hasAttribute('data-android')) {
  try {
    const ids=['goku','vegeta','gohan','trunks'];
    const selected=JSON.parse(chamberStorage.getItem('launch-options')||'{}').fighter;
    const id=ids.includes(selected)?selected:ids[Number(chamberStorage.getItem('launch-next'))%ids.length]||ids[0];
    document.documentElement.style.setProperty('--launch-first','url(motion-art/launch-'+id+'-start.webp)');
    document.documentElement.style.setProperty('--launch-still','url(motion-art/launch-'+id+'.webp)');
  } catch { /* The static Goku poster works without local storage. */ }
}

let chamberInstallPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  chamberInstallPrompt = event;
});
window.addEventListener('appinstalled', () => {
  chamberInstallPrompt = null;
  document.querySelector('[data-chamber-install]')?.remove();
});
function chamberInstalled() {
  return document.documentElement.hasAttribute('data-android') || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}
async function installChamber() {
  if (chamberInstallPrompt) {
    const prompt = chamberInstallPrompt;
    chamberInstallPrompt = null;
    await prompt.prompt();
    await prompt.userChoice;
    return;
  }
  const modal = document.createElement('dialog');
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(navigator.userAgent);
  const message = ios ? 'Open this page in Safari. Tap Share, then Add to Home Screen and Add.'
    : android ? 'Open this page in Chrome. Tap the browser menu (⋮), then Add to Home screen or Install app.'
    : 'Open the browser menu and choose Install app. On Safari for Mac, choose File → Add to Dock.';
  modal.className = 'chamber-install-sheet';
  const title = document.createElement('h2'), detail = document.createElement('p'), close = document.createElement('button');
  title.textContent = 'Install Saiyan Training Chamber';detail.textContent = message;close.textContent = 'Close';close.className = 'chamber-close';
  close.onclick = () => modal.close();
  modal.addEventListener('close', () => modal.remove(), {once:true});
  modal.append(title, detail, close);document.body.append(modal);modal.showModal();
}

window.chamberPersonalWeights = form => {
 const label=document.createElement('label'),select=document.createElement('select');
 label.append('Goal weight unit',select);select.add(new Option('Pounds','lb'));select.add(new Option('Kilograms','kg'));
 const boxes=[form.elements.p0,form.elements.p1];boxes[0].closest('label').before(label);
 const pounds=boxes.map(i=>i.value===''?null:Number(i.value));
 select.value=S.units16?.weight||'lb';
 const factor=()=>select.value==='kg'?.45359237:1;
 function show(){boxes.forEach((input,i)=>{input.closest('label').firstChild.textContent=(i?'Target':'Starting')+' weight ('+select.value+')';
   input.value=pounds[i]==null?'':Number((pounds[i]*factor()).toFixed(3));});}
 boxes.forEach((input,i)=>input.oninput=()=>pounds[i]=input.value===''?null:input.valueAsNumber/factor());
 select.onchange=show;show();
 form.addEventListener('formdata',e=>boxes.forEach((input,i)=>e.formData.set(input.name,pounds[i]==null?'':String(pounds[i]))));
};
// The plan calculator and old exports use centimeters for height and pounds for weight.
function planMeasurements(form) {
 const prefs=S.units16||{},profile=S.profile14||{};
 const h=form.elements.height,w=form.elements.weight;
 function choice(label,items,current,before) {
   const wrap=document.createElement('label'),select=document.createElement('select');
   select.setAttribute('aria-label',label);wrap.append(label,select);before.before(wrap);
   for(const [key,name] of items)select.add(new Option(name,key));
   select.value=current;return select;
 }
 const heightLabel=h.closest('label'),weightLabel=w.closest('label');
 const hu=choice('Height unit',[['cm','Centimeters'],['ft-in','Feet and inches'],['in','Total inches']],prefs.height||profile.heightUnit||'cm',heightLabel);
 const wu=choice('Weight unit',[['lb','Pounds'],['kg','Kilograms']],prefs.weight||'lb',weightLabel);
 const pair=document.createElement('div');pair.className='setup-height-pair';heightLabel.after(pair);
 function part(label,min,max,step) {
   const wrap=document.createElement('label'),input=document.createElement('input');input.type='number';
   Object.assign(input,{min,max,step,inputMode:step==='1'?'numeric':'decimal'});wrap.append(label,input);pair.append(wrap);return input;
 }
 const feet=part('Feet',3,8,'1'),inches=part('Inches',0,11.99,'any');
 let cm=profile.height?Number(profile.height):null,lb=profile.weight?Number(profile.weight):null;
 const rounded=(n,d=3)=>n==null?'':String(Number(n.toFixed(d)));
 function readHeight(){
   if(hu.value==='ft-in'){
     cm=feet.value===''?null:(feet.valueAsNumber*12+(inches.valueAsNumber||0))*2.54;
     feet.setCustomValidity(cm!=null&&(cm<120-1e-7||cm>230+1e-7)?'Enter a height from 120 to 230 cm (about 3 ft 11.25 in to 7 ft 6.55 in).':'');
   }else cm=h.value===''?null:h.valueAsNumber*(hu.value==='in'?2.54:1);
 }
 function showHeight(){
   const mixed=hu.value==='ft-in',imperial=hu.value==='in';
   heightLabel.hidden=h.disabled=mixed;pair.hidden=!mixed;feet.disabled=inches.disabled=!mixed;feet.required=mixed;
   feet.setCustomValidity('');
   heightLabel.firstChild.textContent=imperial?'Height (inches)':'Height (cm)';
   Object.assign(h,{min:imperial?120/2.54:120,max:imperial?230/2.54:230,step:'any'});
   if(mixed){const total=cm==null?null:Number((cm/2.54).toFixed(3));
     feet.value=total==null?'':Math.floor(total/12);inches.value=total==null?'':rounded(total%12);
   }else h.value=rounded(cm==null?null:cm/(imperial?2.54:1),6);
 }
 function showWeight(){
   const factor=wu.value==='kg'?0.45359237:1;
   Object.assign(w,{min:75*factor,max:650*factor,step:'any'});
   weightLabel.firstChild.textContent='Weight ('+wu.value+')';w.value=rounded(lb==null?null:lb*factor,6);
 }
 h.oninput=feet.oninput=inches.oninput=readHeight;
 w.oninput=()=>{lb=w.value===''?null:w.valueAsNumber/(wu.value==='kg'?.45359237:1)};
 hu.onchange=showHeight;wu.onchange=showWeight;showHeight();showWeight();
 form.addEventListener('formdata',e=>{
   e.formData.set('height',rounded(cm,6));e.formData.set('weight',rounded(lb,6));
   e.formData.set('heightUnit',hu.value);e.formData.set('weightUnit',wu.value);
 });
}

const setupEquipment = {
 'Bodyweight':['Bodyweight squat','Push-up','Glute bridge','Reverse lunge','Bird dog','Plank','Calf raise','Side plank','Wall push-up'],
 'Dumbbells':['Goblet squat','Dumbbell floor press','Dumbbell row','Dumbbell Romanian deadlift','Dumbbell split squat','Dumbbell curl','Dumbbell lateral raise','Dumbbell calf raise'],
 'Barbell and rack':['Barbell squat','Barbell overhead press','Barbell row','Romanian deadlift','Barbell floor press','Barbell curl','Barbell calf raise'],
 'Resistance bands':['Resistance band Squat','Resistance band Shoulder press','Resistance band Row','Resistance band Romanian deadlift','Resistance band Curl','Resistance band Glute bridge'],
 'Kettlebells':['Kettlebell goblet squat','Kettlebell overhead press','Kettlebell row','Kettlebell deadlift','Kettlebell reverse lunge','Kettlebell suitcase carry'],
 'Cable station':['Cable squat','Cable chest fly','Seated cable row','Cable pull-through','Cable Pallof press','Cable curl'],
 'Weight machines':['Leg press','Machine Chest press','Machine Lat pulldown','Machine Seated leg curl','Machine Shoulder press','Machine Leg extension'],
 'Pull-up bar':['Pull-up','Chin-up','Hanging knee raise','Scapular pull-up'],
 'Full gym':['Leg press','Chest press','Lat pulldown','Romanian deadlift','Seated cable row','Leg curl','Cable chest fly','Leg extension','Cable curl','Machine shoulder press']
};
const setupGoals=['Muscle gain','Fat loss','Body recomposition','Strength','Maintenance'];
function setupChecklist(label,name,options,saved){
 const selected=new Set(Array.isArray(saved)&&saved.length?saved:[saved||options[0]]);
 return '<fieldset class="setup-options"><legend>'+label+'</legend>'+options.map(option=>
   '<label><input type="checkbox" name="'+name+'" value="'+option+'" '+(selected.has(option)?'checked':'')+'> '+option+'</label>').join('')+'</fieldset>';
}
function setupExercisePool(equipment,avoid){
 const pools=equipment.map(name=>setupEquipment[name]).filter(Boolean),rows=new Set();
 for(let i=0;i<Math.max(0,...pools.map(pool=>pool.length));i++){
   for(const pool of pools)if(pool[i]&&!avoid.some(term=>pool[i].toLowerCase().includes(term)))rows.add(pool[i]);
 }
 return [...rows];
}
function setupNutritionGoal(goals){
 if(goals.includes('Body recomposition')||(goals.includes('Fat loss')&&goals.includes('Muscle gain')))return 'Body recomposition';
 return ['Maintenance','Fat loss','Muscle gain','Strength'].find(goal=>goals.includes(goal))||'Maintenance';
}
function foodWords(text){
 return String(text||'').toLowerCase().replace(/berries\b/g,'berry').replace(/(potato|tomato)es\b/g,'$1').replace(/([a-z]{3,}?)s\b/g,'$1').match(/[\p{L}\p{N}]+/gu)||[];
}
function savedFoodLikes(){return S.likedFoods??S.profile14?.likes??'';}
function recipePreferenceText(r){
 return [r.name,r.portion,r.ingredients,...(r.parts201||r.parts||[]).map(p=>p.name)].join(' ');
}
function mainMealSlot(slot){return slot==='lunchChoice'||slot==='dinner';}
function foodPreferenceMatch(likes,avoid,diet){
 const terms=s=>String(s||'').split(/[,\n]/).map(foodWords).filter(words=>words.length).map(words=>' '+words.join(' ')+' ');
 const liked=[...new Set(terms(likes))],excluded=terms(avoid);
 const families={pasta:/\b(spaghetti|linguine|macaroni|fettuccine|penne|ravioli|lasagna|tortellini|rigatoni)\b/,
  vegetable:/\b(broccoli|carrot|spinach|lettuce|kale|zucchini|cabbage|cauliflower|asparagus|vegetable|veggie|salad|bell pepper|green bean)\b/,
  bean:/\b(chickpea|garbanzo|edamame|soybean|black bean|kidney bean|pinto bean|white bean)\b/};
 return text=>{
   const words=foodWords(text).join(' '),familiesFound=Object.keys(families).filter(f=>families[f].test(words));
   const description=' '+[words,...familiesFound].join(' ')+' ';
   const meat=/\b(chicken|turkey|pork|beef|steak|bacon|ham|sausage|fish|tuna|salmon|shrimp|pepperoni|prosciutto|brisket|lamb|sardine|anchovy|anchovie)\b/.test(words);
   const animal=/\b(milk|cheese|egg|honey|whey|yogurt|butter|cream|cheddar|mozzarella|parmesan|fairlife)\b/.test(words.replace(/(?:peanut|nut|almond|sunflower) butter|(?:soy|oat|almond|coconut) milk/g,''));
   const matches=liked.filter(t=>description.includes(t)).length;
   return {matches,liked:matches>0,allowed:!excluded.some(t=>description.includes(t))&&!(diet!=='Omnivore'&&diet&&meat)&&!(diet==='Vegan'&&animal)};
 };
}
function setupMealChoices(staples,profile){
 const match=foodPreferenceMatch(profile.likes,profile.exclude,profile.diet);
 const basic=staples.map(([name,portion,c,p,f,carb,fat,slot,ingredients])=>({name,portion,c,p,f,carb,fat,slot,ingredients}));
 const options=[...basic,...classicRecipes201(true),...(S.library11||[]),...(S.meals11||[]),...window.recipes201];
 const seen=new Set(),sections=new Map();
 for(const recipe of options){
   const fit=match(recipePreferenceText(recipe)),name=recipe.name.toLowerCase();
   if(!fit.allowed||seen.has(name))continue;
   seen.add(name);
   const slot=recipe.slot||'any';
   if(!sections.has(slot))sections.set(slot,[]);
   sections.get(slot).push({recipe,liked:fit.liked,matches:fit.matches});
 }
 return [...sections.values()].flatMap(rows=>{
   rows.sort((a,b)=>b.matches-a.matches);
   const personal=rows.filter(x=>x.liked);
   return (personal.length?personal:rows).slice(0,4);
 }).sort((a,b)=>b.matches-a.matches);
}
function saveSetupMeals(choices,week,schedule){
 const slots=trackerSlots();
 const logged=Object.values(S.logs||{}).some(l=>slots.some(slot=>l[slot[2]]));
 if(!logged)S.blankFood13=true;
 const destination=logged?'meals11':'library11';
 const known=new Set([...(S.library11||[]),...(S.meals11||[])].map(r=>r.name.toLowerCase()));
 S[destination]=[...(S[destination]||[])];
 for(const r of choices){
   if(known.has(r.name.toLowerCase()))continue;
   S[destination].push({...r,id:'setup_'+r.name.toLowerCase(),parts201:recipeParts201(r),generated14:true});known.add(r.name.toLowerCase());
 }
 if(!schedule)return;
 const plans=[...(S.weekPlans201?.[week]||[])];
 const taste=foodPreferenceMatch(savedFoodLikes(),S.profile14?.exclude,S.profile14?.diet);
 const ranked=choices.map(recipe=>({recipe,...taste(recipePreferenceText(recipe))})).filter(r=>r.allowed);
 for(const [index,slot] of ['breakfastChoice','lunchChoice','dinner'].entries()){
   const pool=ranked.filter(({recipe,liked})=>recipe.slot===slot || (mainMealSlot(slot) &&
     (recipe.slot==='any'||(liked&&mainMealSlot(recipe.slot)))));
   const best=Math.max(0,...pool.map(r=>r.matches));
   const preferred=pool.filter(r=>r.matches===best),sameSlot=preferred.filter(r=>r.recipe.slot===slot);
   const source=sameSlot.length?sameSlot:preferred;
   if(!source.length)continue;
   for(let day=0;day<7;day++){
     if(plans.some(p=>+p.day===day&&p.slot===slot))continue;
     const r=source[(day+index)%source.length].recipe;
     plans.push(createPlan201({...r,slot},day,1));
   }
 }
 S.weekPlans201={...S.weekPlans201,[week]:plans};
}

window.chamberSetupSteps = (article,preview) => {
  const form=article.querySelector('form');
  const indicator=document.createElement('p');indicator.className='setup-step-indicator';indicator.setAttribute('aria-live','polite');
  const navigation=document.createElement('div');navigation.className='setup-step-nav';
  form.before(navigation);
  const titles=['Your profile','Your training','Your meals'];
  const fields=titles.map(()=>{const f=document.createElement('fieldset');f.className='setup-stage';return f;});
  let group=0;
  for(const child of [...form.children]){
    if(child.querySelector('[name=experience]'))group=1;
    if(child.querySelector('[name=diet]'))group=2;
    if(child.matches('label,fieldset.setup-options,p:not([role])'))fields[group].append(child);
  }
  form.prepend(...fields);planMeasurements(form);
  const submit=form.querySelector('button:not([type=button])');
  const back=document.createElement('button'),next=document.createElement('button');
  back.type=next.type='button';back.textContent='Back';next.textContent='Continue';
  back.dataset.setupBack='';navigation.append(back,indicator);
  const close=form.querySelector('[data-cancel]');
  if(close){close.textContent='Close';navigation.append(close);}
  submit.before(next);let step=0;
  const show=()=>{
    fields.forEach((f,i)=>f.hidden=i!==step);
    indicator.textContent=(preview?'Preview · ':'')+'Step '+(step+1)+' of 3 · '+titles[step];
    back.hidden=step===0;next.hidden=step===2;submit.hidden=step!==2;
    article.scrollTop=0;
  };
  function advance(){
    for(const control of fields[step].querySelectorAll('input,select'))if(!control.reportValidity())return;
    const status=form.querySelector('[role=status]');
    const checkName=step===0?'goal':'equipment';
    if(!form.querySelector('[name='+checkName+']:checked')){status.textContent=step===0?'Choose at least one goal.':'Choose at least one type of equipment.';return;}
    if(step===1){
      const days=form.querySelectorAll('[name=day]:checked').length;
      if(days<2||days>5){status.textContent='Choose 2–5 days.';return;}
    }
    status.textContent='';step++;show();
  }
  back.onclick=()=>{form.querySelector('[role=status]').textContent='';step--;show();indicator.focus();};next.onclick=advance;
  indicator.tabIndex=-1;
  form.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&step<2&&e.target.tagName==='INPUT'){e.preventDefault();advance();}
  });
  show();
};

// Keep the live form controls so Back also preserves units, checkboxes and review edits.
function setupReview(article){
  const steps=document.createDocumentFragment(),review=document.createDocumentFragment();
  let lastAnswers;
  return (answers,build)=>{
    const key=JSON.stringify([...answers]);
    steps.append(...article.childNodes);
    if(key===lastAnswers && review.childNodes.length){
      article.replaceChildren(review);
    }else{
      review.replaceChildren();build();lastAnswers=key;
    }
    const back=article.querySelector('[data-setup-back]');
    back.onclick=()=>{
      review.append(...article.childNodes);
      article.replaceChildren(steps);
      article.querySelector('.setup-step-indicator').focus();
      article.scrollTop=0;
    };
    back.focus();article.scrollTop=0;
  };
}

// Saved meal labels may use either a 24-hour clock or the original abbreviated AM/PM format.
function mealClockParts(label) {
 const m = /^\s*(\d{1,2})(?::([0-5]\d))?\s*(AM|PM)?(?=\s*·|\s*$)/i.exec(label || '');
 if (!m || (!m[2] && !m[3])) return null;
 let hour = Number(m[1]);
 if (m[3]) {
  if (hour < 1 || hour > 12) return null;
  hour = hour % 12 + (m[3].toUpperCase() === 'PM' ? 12 : 0);
 } else if (hour > 23) return null;
 return {hour, minute:Number(m[2] || 0), suffix:label.slice(m[0].length)};
}
function mealClockLabel(label) {
 const parts = mealClockParts(label);
 if (!parts) return label;
 return (parts.hour % 12 || 12) + ':' + String(parts.minute).padStart(2,'0') +
  (parts.hour < 12 ? ' AM' : ' PM') + (parts.suffix.trim() ? ' '+parts.suffix.trim() : '');
}
function mealClockInput(name, label, onChange) {
 const now = new Date(), parts = mealClockParts(label) || {hour:now.getHours(),minute:now.getMinutes()};
 const group = document.createElement('fieldset'), legend = document.createElement('legend');
 group.className = 'meal-clock'; legend.textContent = name; group.append(legend);
 function select(title, options, initial) {
  const control = document.createElement('select');
  control.setAttribute('aria-label', name + ' ' + title);
  for (const value of options) control.add(new Option(value,value));
  control.value = String(initial); group.append(control);
  return control;
 }
 const hour = select('hour', Array.from({length:12},(_,i)=>String(i+1)), parts.hour%12 || 12);
 const minute = select('minute', Array.from({length:60},(_,i)=>String(i).padStart(2,'0')), String(parts.minute).padStart(2,'0'));
 const period = select('AM or PM', ['AM','PM'], parts.hour<12?'AM':'PM');
 const read = () => String(Number(hour.value)%12 + (period.value==='PM'?12:0)).padStart(2,'0') + ':' + minute.value;
 if(onChange)group.onchange=()=>onChange(read());
 return {group,read};
}

// Before amounts were stored, every checked creatine entry represented 3 grams.
function creatineGrams(record) {
 const amount = record.creatineGrams ?? (record.creatine ? 3 : S.creatineDefaultGrams);
 return Number.isFinite(amount) && amount > 0 ? amount : 3;
}
function saveCreatineEntry(dayKey, grams, taken, useAsDefault = false) {
 const previous = S.logs[dayKey], previousDefault = S.creatineDefaultGrams;
 S.logs[dayKey] = {...previous, creatineGrams:grams, creatine:taken};
 if(useAsDefault) S.creatineDefaultGrams = grams;
 if(save()) return true;
 if(previous) S.logs[dayKey] = previous;
 else delete S.logs[dayKey];
 if(previousDefault === undefined) delete S.creatineDefaultGrams;
 else S.creatineDefaultGrams = previousDefault;
 return false;
}
function creatineTracker() {
 const entry = log();
 return `<div class="creatine-tracker"><label><input type="checkbox" ${entry.creatine?'checked':''} onchange="toggleCreatine(this)"> Creatine · ${creatineGrams(entry)} g taken</label><button type="button" onclick="editCreatineAmount()">Edit amount</button></div>`;
}
function toggleCreatine(input) {
 if(!saveCreatineEntry(key(),creatineGrams(log()),input.checked)) input.checked = !input.checked;
 render();
}
