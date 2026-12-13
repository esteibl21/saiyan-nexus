// Photos stay in the existing food image store. Only a reference is saved with a meal.
function foodPhotoPicker14(onChange){
  const box=document.createElement('details');
  box.className='library-photo-picker';
  box.innerHTML='<summary>Food photo (optional)</summary><div class="scan-files"><label>Take photo<input type="file" accept="image/*" capture="environment" data-food-camera></label><label>Choose photo<input type="file" accept="image/*" data-label-photo></label></div>';
  const remove=document.createElement('button'),status=document.createElement('small');
  status.setAttribute('role','status');box.append(status);
  remove.type='button';remove.textContent='Remove selected photo';
  let file=null,preview;
  function clear(){
    file=null;preview?.remove();remove.remove();status.textContent='';
  }
  remove.onclick=()=>{clear();onChange?.();};
  for(const input of box.querySelectorAll('input'))input.onchange=()=>{
    const next=input.files[0];input.value='';if(!next)return;
    clear();
    // The Android camera can reuse its output file for the next capture.
    const snapshot=next.size>25e6?Promise.reject(Error('Choose an image smaller than 25 MB.')):
      next.arrayBuffer().then(bytes=>new Blob([bytes],{type:next.type}));
    file=snapshot;box.append(remove);onChange?.();
    snapshot.then(blob=>{
      if(file!==snapshot)return;
      preview=new Image();preview.alt='Selected food photo';
      const url=URL.createObjectURL(blob);
      preview.onload=preview.onerror=()=>URL.revokeObjectURL(url);
      preview.src=url;remove.before(preview);
    },error=>{if(file===snapshot)status.textContent=error.message;});
  };
  return {box,clear,get file(){return file;}};
}

async function saveWithFoodPhoto14(entry,file,commit){
  let key;
  if(file){
    key='food-photo-'+(crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2));
    await saveFoodPhoto201(key,await file);
    entry.foodPhoto201=key;
  }
  try{return commit(entry);}
  catch(error){
    if(key)await foodPhotoStore201('readwrite',store=>store.delete(key));
    throw error;
  }
}

function saveLibraryFood14(entry,file,collection='library11'){
  return saveWithFoodPhoto14(entry,file,food=>{
    if(food.scanProduct && food.foodPhoto201)food.scanProduct={...food.scanProduct,foodPhoto201:food.foodPhoto201};
    const previous=S[collection];
    S[collection]=[...(previous||[]),food];
    if(!save()){S[collection]=previous;throw Error('Unable to save this food on the device.');}
    return food;
  });
}

function bindLibrarySave14(form,makeEntry,collection){
  const button=form.querySelector('button'),picker=foodPhotoPicker14(),status=document.createElement('small');
  status.setAttribute('role','status');button.before(picker.box,status);
  form.onsubmit=async event=>{
    event.preventDefault();
    if(button.disabled)return;
    const item=makeEntry(new FormData(form));if(!item)return;
    button.disabled=true;
    try{await saveLibraryFood14(item,picker.file,collection);render();}
    catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  };
}

function bindLibraryRowPhoto14(button,food,onSave){
  const existing=(S.library11||[]).some(f=>f.id===food.id||f.libraryParent14===food.id||(food.barcode && f.barcode===food.barcode));
  if(existing){button.textContent='Saved';button.disabled=true;return;}
  const picker=foodPhotoPicker14(),status=document.createElement('small');
  status.setAttribute('role','status');button.before(picker.box,status);
  button.onclick=async()=>{
    if(button.disabled)return;
    button.disabled=true;
    const entry={...food,id:'saved16_'+(crypto.randomUUID?.()||Date.now()),libraryParent14:food.id,parts201:recipeParts201(food)};
    try{
      await saveLibraryFood14(entry,picker.file);
      onSave(entry);button.textContent='Saved';picker.box.remove();
    }catch(error){button.disabled=false;status.textContent=error.message;}
  };
}

/* Scanner dialog shared by the dashboard, nutrition page and legacy menu. */
window.openFoodScanner14 = function (modal, uid, options={}) {
  const nutrients = {c:'Calories', p:'Protein g', f:'Fiber g', carb:'Carbs g', fat:'Fat g',
    ...Object.fromEntries(Object.entries(extraNutrients).map(([key,label])=>[key,label.join(' ')]))};
  const dialog = modal('Food scanner', `
    <div class="scan-modes" aria-label="Scan method">
      <button type="button" data-mode="photo">Food photo</button>
      <button type="button" data-mode="ingredients">Build a plate</button>
      <button type="button" data-mode="label">Nutrition label</button>
      <button type="button" data-mode="barcode">Barcode</button>
      <button type="button" data-mode="search">Food search</button>
      <button type="button" data-mode="restaurants">Restaurants</button>
      <button type="button" data-mode="drinks">Drinks &amp; alcohol</button>
    </div>
    <button type="button" data-draft hidden></button>
    <div data-pane="photo">
      <div class="scan-files"><label>Take food photo<input data-camera type="file" accept="image/*" capture="environment"></label>
      <label>Upload food photo<input data-upload type="file" accept="image/*"></label></div>
      <img data-photo hidden alt="Selected meal">
      <small>Photograph food or the front of a drink container. For an unlabeled glass, choose the drink and pour size in Drinks &amp; alcohol.</small>
    </div>
    <div data-pane="ingredients" hidden>
      <label>Plate name<input data-plate-name placeholder="My plate" maxlength="120"></label>
      <div data-plate-list></div><p data-plate-totals aria-live="polite"></p>
      <div class="scan-meal-actions"><button type="button" data-next-scan>Scan another item</button>
      <button type="button" data-review-plate hidden>Review plate</button></div>
      <label class="plate-preset">Add a common ingredient<select data-plate-preset><option value="">Choose a food</option></select></label>
    </div>
    <div data-correct-food hidden>
      <label><span data-correct-label>Identify food by name</span><input type="search" data-correct-query placeholder="e.g. turkey breast" maxlength="100"></label>
      <button type="button" data-correct-search>Find food</button>
      <button type="button" data-browse-sauces>Sauces &amp; condiments</button>
    </div>
    <div data-pane="label" hidden>
      <div class="scan-files"><label>Take label photo<input data-label-camera type="file" accept="image/*" capture="environment"></label>
      <label>Upload label photo<input data-label-upload type="file" accept="image/*"></label></div>
      <small>Photograph the Nutrition Facts panel. Review the amounts for one serving.</small>
      <img data-facts-preview hidden alt="Your nutrition label">
    </div>
    <div data-pane="barcode" hidden>
      <div class="barcode-view" hidden><video data-barcode-video playsinline muted aria-label="Live barcode camera"></video><span aria-hidden="true"></span></div>
      <small data-camera-status role="status"></small>
      <button type="button" data-camera19>Start camera</button>
      <label>Packaged food barcode<input data-code19 inputmode="numeric" maxlength="14"></label>
      <button type="button" data-bar19>Look up barcode</button>

    </div>
    <div data-pane="search" hidden>
      <label>Food name<input data-query type="search" maxlength="100" placeholder="e.g. chicken breast"></label>
      <button type="button" data-search>Search foods</button>
      <button type="button" data-browse-sauces>Sauces &amp; condiments</button>
    </div>
    <div data-pane="restaurants" hidden>
      <label>Restaurant<select data-restaurant><option value="">All restaurants</option></select></label>
      <label>Search menu<input data-menu-search type="search" placeholder="Restaurant or menu item"></label>
      <label>Menu category<select data-menu-category><option value="">All categories</option></select></label>
      <label>Menu choices<select data-menu-kind><option value="">Items and meals</option><option value="item">Individual items</option><option value="meal">Meals</option></select></label>
      <small>U.S. menus. Check the source and serving for your item. Menus and recipes vary by location and year.</small>
    </div>
    <div data-pane="drinks" hidden>
      <label>Drink name<input data-drink-query type="search" maxlength="100" placeholder="e.g. iced coffee or vodka soda"></label>
      <button type="button" data-drink-search>Find drink</button>
      <div class="drink-choices" data-drink-choices></div>
    </div>
    <p role="status" data-status></p><div class="scan-results" data-results></div>
    <button type="button" data-manual>Enter label manually</button>
    <form hidden>
      <div class="scan-match" hidden aria-live="polite">
        <div class="scan-item-title"><span data-scan-picture></span><strong data-food-title></strong><button type="button" data-change hidden>Change match</button></div><div data-macro-strip></div><small data-selected-portion></small>
        <details class="scan-nutrients"><summary>Nutrients per portion</summary><dl data-tracker-values></dl></details><small data-menu-components hidden></small>
      </div>
      <div data-portion-picker hidden>
        <strong>How much did you have?</strong>
        <div class="scan-portions">
          <button type="button" data-full aria-pressed="true">Full serving <small data-full-size></small></button>
          <button type="button" data-whole hidden>Whole package <small data-package-size></small></button>
          <button type="button" data-custom-portion aria-pressed="false">Custom amount</button>
        </div>
      </div>
      <div data-amount-controls class="scan-amount">
      <label>Serving unit<select data-portion-unit><option value="servings">Servings</option><option value="g">Grams</option><option value="oz">Ounces by weight</option><option value="ml">Milliliters</option><option value="fl oz">US fluid ounces</option></select></label>
      <label><span data-portion-label>Serving grams</span><input type="number" min="0.1" max="10000" step="any" value="100" data-grams19></label>
      </div>
      <small data-volume-note></small>
      <details class="scan-edit" open><summary>Label details</summary>
      <small data-source></small>
      <div data-pour hidden>

        <details><summary>Use alcohol by volume from the label</summary>
          <label>Alcohol by volume (%)<input data-abv type="number" min="0" max="100" step="any" placeholder="e.g. 5"></label>
        </details>
      </div>

      <label>Food name on label<input name="name" required></label>
      <label data-facts-columns hidden>Amount column<select data-facts-column></select></label>
      <label data-facts-serving hidden>Serving size on label<input data-serving-text maxlength="120" placeholder="e.g. 1 bar (40 g)"></label><div class="grid">${Object.entries(nutrients).map(([key,name]) =>
        `<label>${name}<input name="${key}" type="number" min="0" step="any" placeholder="—"></label>`).join('')}</div></details>
      <div data-attach-label hidden></div>
      <button type="button" data-use-label hidden>Use this serving</button>
      <button type="button" data-save-product hidden>Save product to library</button>
      <div data-log-time><label>Log time<select name="time" aria-label="Log time"><option value="now" selected>Now · device time</option><option value="custom">Custom time</option>${trackerSlots().map(x=>`<option value="${esc(x[2])}">${esc(x[0])}</option>`).join('')}</select></label>
        <div data-custom hidden></div><small>Logs this meal as eaten in Meals Today.</small></div>
      <details data-destination><summary>When and where to log</summary>
        <label data-program-date>Program week<input name="week" type="number" min="1" value="${S.week}" required></label>
        <label data-program-date>Day<select name="day" aria-label="Day">${days.map((d,i)=>`<option value="${i}" ${i===S.day?'selected':''}>${esc(d)}</option>`).join('')}</select></label>
        <label><input type="checkbox" name="replace"> Replace previously logged food in this time slot</label>
        <label><input type="checkbox" name="library"> Save to food library</label>
      </details><button type="submit" data-log>Log portion</button>
      <button type="submit" data-add-to-meal hidden>Add to meal</button><p role="status" data-save-status></p>
    </form>`);
  dialog.classList.add('food-scanner');
  if(options.onChoose)dialog.classList.add('meal-lookup');
  const find = selector => dialog.querySelector(selector);
  const form = find('form'), fields = form.elements, grams = find('[data-grams19]');
  const massUnit=find('[data-portion-unit]');
  massUnit.value=S.units16?.portion==='oz'?'oz':'g';
  const flOzMl=29.5735295625;
  const coverPicker=foodPhotoPicker14(()=>{if(selected)labelEdited();});
  find('[data-attach-label]').append(coverPicker.box);
  let productEdited=false;
  let selected, photo, previewURL, request, mode, servingAmount=100;
  const ingredients=[];
  let editing=-1,lastScanMode='photo',scanningIntoMeal=false;
  let portionMode='full', fullAmount=100, preferredUnit='g';
  const submit=find('[data-log]'),addToMeal=find('[data-add-to-meal]'),picker=find('[data-portion-picker]'),manual=find('[data-manual]');
  const useLabel=find('[data-use-label]'),changeFood=find('[data-change]');
  function portionControls(next){
    portionMode=next;
    find('[data-amount-controls]').hidden=next==='full'||next==='whole';
    for(const [key,kind] of [['full','full'],['whole','whole'],['custom-portion','custom']])
      find('[data-'+key+']').setAttribute('aria-pressed',String(kind===next));
  }
  const volumeUnit=unit=>unit==='ml'||unit==='fl oz';
  function portionFactor(source,unit){
    if(!volumeUnit(unit))return unit==='oz'?28.349523125:1;
    const density=source?.basis!=='ml' && source?.gramsPerFlOz?source.gramsPerFlOz/flOzMl:1;
    return density*(unit==='fl oz'?flOzMl:1);
  }
  function multiplier(){
    if(massUnit.value==='servings')return fullAmount;
    return portionFactor(selected,massUnit.value);
  }
  function displayPortion(){
    const unit=massUnit.value,f=multiplier();find('[data-pour]').hidden=!selected || !(selected.group==='alcohol'||volumeUnit(unit)||selected.basis==='ml'||selected.abv!=null);grams.min=.1/f;grams.max=Math.max(10000,fullAmount,selected?.packageAmount||0)/f;
    grams.value=Number.isFinite(servingAmount)?Number((servingAmount/f).toFixed(5)):'';
    find('[data-portion-label]').textContent={servings:'Number of servings',g:'Serving grams',oz:'Serving ounces',ml:'Serving milliliters','fl oz':'Serving US fluid ounces'}[unit];
    find('[data-volume-note]').textContent=selected && portionMode==='custom' && volumeUnit(unit) && selected.basis!=='ml' ?
      (selected.gramsPerFlOz?'Volume uses the USDA portion weight.':'Estimated volume using 1 g per mL. Enter the measured weight for a closer estimate.'):'';
  }
  displayPortion();
  const status = find('[data-status]'), results = find('[data-results]');
  const camera = barcodeCamera14(find('[data-barcode-video]'),find('[data-camera19]'),find('[data-camera-status]'),value=>{
    releasePhoto();code.value=value;
    readBarcode();
  });
  function selectedPortion() {
    if(!selected || !(servingAmount>0) || !grams.validity.valid)return '';
    if(selected.basis==='serving'){
      const count=Number(servingAmount.toFixed(3));
      return count+' '+(count===1?'serving':'servings')+(selected.portionLabel?' · '+selected.portionLabel:'');
    }
    if(portionMode==='whole')return '1 package · '+find('[data-package-size]').textContent;
    if(portionMode==='full')return '1 serving · '+find('[data-full-size]').textContent+(selected.portionLabel?' · '+selected.portionLabel:'');
    if(massUnit.value==='servings')return measuredServing201(grams.valueAsNumber,servingAmount,selected.basis==='ml'?'mL':'g');
    return grams.value+' '+massUnit.value;
  }
  function summary() {
    const box=find('.scan-match');box.hidden=!selected;dialog.dataset.matched=String(!!selected);
    if(!selected){find('.scan-edit').open=true;return;}
    find('[data-food-title]').textContent=fields.name.value;
    const components=find('[data-menu-components]');
    components.hidden=!selected.brand;
    components.textContent=[selected.components,selected.brand && selected.source].filter(Boolean).join(' · ');
    const picture=find('[data-scan-picture]');if(picture.dataset.food!==selected.name){const image=window.nexusMealPicture?.(selected);picture.replaceChildren(...(image?[image]:[]));picture.dataset.food=selected.name}
    find('[data-selected-portion]').textContent=selectedPortion();
    const strip=find('[data-macro-strip]');strip.replaceChildren();
    for(const [key,label] of [['c','Calories'],['p','Protein'],['carb','Carbs'],['fat','Fat'],['f','Fiber']]){
      const cell=document.createElement('span'),value=document.createElement('b'),unit=document.createElement('small');
      unit.textContent=label;value.textContent=fields[key].value===''?'—':(selected.partialNutrients?.includes(key)?'≥ ':'')+fields[key].value+(key==='c'?'':' g');
      cell.append(unit,value);strip.append(cell);
    }
    const values=find('[data-tracker-values]');values.replaceChildren();
    for(const [key,[label,unit]] of Object.entries(extraNutrients)){
      if(fields[key].value==='')continue;
      const term=document.createElement('dt'),amount=document.createElement('dd');
      term.textContent=label;
      const prefix=selected.partialNutrients?.includes(key)?'≥ ':'';
      amount.textContent=prefix+fields[key].value+' '+unit;
      values.append(term,amount);
    }
    values.closest('details').hidden=!values.childElementCount;
  }
  const productButton=find('[data-save-product]');
  const savedProduct=barcode=>(S.library11||[]).find(f=>barcode && f.barcode && f.barcode.padStart(14,'0')===barcode.padStart(14,'0') && f.scanProduct);
  function storedProduct(food){
    return food?.barcode?savedProduct(food.barcode):food?.labelScan?(S.library11||[]).find(row=>row.scanProduct?.labelScan&&row.scanProduct.id===food.id):null;
  }
  function showProductAction(){
    productButton.hidden=!selected?.barcode&&!selected?.labelScan;
    productButton.disabled=!!storedProduct(selected)&&!productEdited;
    productButton.textContent=productButton.disabled?'Saved in food library':storedProduct(selected)?'Update saved product':selected?.labelScan?'Save food to library':'Save product to library';
    fields.library.closest('label').hidden=!!selected?.barcode||!!selected?.labelScan;
  }
  function clearMatch(keepCover=false) {
    if(!keepCover){coverPicker.clear();coverPicker.box.open=false;}
    productButton.hidden=true;find('[data-facts-serving]').hidden=true;find('[data-facts-columns]').hidden=true;
    find('[data-scan-picture]').removeAttribute('data-food');
    submit.disabled=false;addToMeal.hidden=true;find('[data-log-time]').hidden=true;
    form.hidden=true;manual.hidden=false;changeFood.hidden=true;picker.hidden=true;useLabel.hidden=true;find('[data-attach-label]').hidden=true;
    find('[data-save-status]').textContent='';selected=null; find('[data-abv]').value='';fields.name.value='';
    for(const option of massUnit.options)option.disabled=false;displayPortion();
    for(const key of Object.keys(nutrients))fields[key].value='';
    find('[data-source]').textContent='';summary();
  }
  function releasePhoto(){
    if(previewURL)URL.revokeObjectURL(previewURL);
    previewURL=null; photo=null;
    for(const img of dialog.querySelectorAll('[data-photo],[data-facts-preview]')){img.removeAttribute('src');img.hidden=true;}
  }

  function cancel() { request?.abort(); request = null; }
  function method(next) {
    camera.stop();
    if(mode && next!==mode){
      if(!['photo','ingredients'].includes(next)||!['photo','ingredients'].includes(mode))releasePhoto();
      clearMatch();editing=-1;
    }
    mode=next;if(next!=='ingredients')lastScanMode=next;cancel(); results.replaceChildren(); status.textContent = '';
    for (const pane of dialog.querySelectorAll('[data-pane]')) pane.hidden = pane.dataset.pane !== mode;
    for (const tab of dialog.querySelectorAll('[data-mode]')) tab.setAttribute('aria-pressed', tab.dataset.mode === mode);
    find('[data-correct-food]').hidden=mode!=='ingredients'&&!(mode==='photo'&&photo);
    find('[data-correct-label]').textContent=mode==='ingredients'?'Ingredient name':'Identify food by name';
    const draft=find('[data-draft]');draft.hidden=mode==='ingredients'||!ingredients.length;
    draft.textContent='Back to meal · '+ingredients.length+(ingredients.length===1?' item':' items');
    if(mode==='ingredients')drawPlate();
    if(mode==='barcode')camera.start();
    if(mode==='restaurants')browseMenu();
    if(mode==='label')openLabelDraft();
  }
  for (const tab of dialog.querySelectorAll('[data-mode]')) tab.onclick = () => method(tab.dataset.mode);


  async function run(message, task) {
    cancel();
    const current = new AbortController();
    request = current;
    const timeout = setTimeout(() => current.abort('timeout'), document.documentElement.dataset.scanner==='browser'?150000:30000);
    status.textContent = message; results.replaceChildren();
    try {
      const show = await task(current.signal);
      if (dialog.isConnected && request === current && !current.signal.aborted) show();
    } catch (error) {
      if (request === current && dialog.isConnected) status.textContent = current.signal.aborted ?
        'The scanner timed out. Try again or enter the label values.' : error.message;
    } finally { clearTimeout(timeout); if (request === current) request = null; }
  }
  async function api(path, signal, options={}) {
    if (document.documentElement.dataset.scanner === 'browser') {
      return (await import('./portable-scanner.js')).scannerRequest(path, signal, options.body);
    }
    let response;
    try { response = await fetch('api/' + path, {...options, signal}); }
    catch { throw Error('Scanner unavailable. Reconnect or enter the label values below.'); }
    if (!response.headers.get('Content-Type')?.includes('application/json')) {
      const error = Error('This host serves the offline app. Use the scanner-enabled preview or enter the label values.');
      error.staticHost = [200,404,405,501].includes(response.status); throw error;
    }
    const result = await response.json();
    if (!response.ok) throw Object.assign(Error(result.error || 'Scanner unavailable. Please try again.'), {status:response.status});
    return result;
  }
  function button(label, action, parent=results, food) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = action;
    if(food){const picture=window.nexusMealPicture?.(food);if(picture){picture.setAttribute('aria-hidden','true');b.prepend(picture)}}
    if(food){
      const amount=food.basis==='serving'?1:food.servingGrams||food.servingMl||food.portionGrams||100;
      const summary=foodMacroSummary(scannerValues14({...food,per100g:food.per100g||{}},amount));
      if(summary){b.setAttribute('aria-label',label);b.setAttribute('aria-description',summary);const detail=document.createElement('small');detail.textContent=summary+' · '+(food.basis==='serving'?'per serving':amount+(food.basis==='ml'?' ml':' g'));b.append(detail);}
    }
    parent.append(b);return b;
  }
  const abv=find('[data-abv]');
  function labelAlcohol(){
    if(!selected||abv.value===''||!abv.validity.valid||!grams.validity.valid)return null;
    const hasVolume=selected.basis==='ml'||selected.gramsPerFlOz||volumeUnit(massUnit.value);
    if(!hasVolume)return null;
    const ml=selected.basis==='ml'?servingAmount:servingAmount/(selected.gramsPerFlOz?selected.gramsPerFlOz/flOzMl:1);
    return Number.isFinite(ml)?Math.round(ml*abv.valueAsNumber/100*.789*10)/10:null;
  }
  function portion() {
    if (!selected) {if(fields.alcohol && labelAlcohol()!=null)fields.alcohol.value=labelAlcohol();return;}
    const amount = servingAmount;
    addToMeal.disabled=submit.disabled=!(Number.isFinite(amount)&&amount>0&&grams.validity.valid);
    const values=scannerValues14(selected,amount);
    if(labelAlcohol()!=null)values.alcohol=labelAlcohol();
    for (const key of Object.keys(nutrients)) fields[key].value = grams.validity.valid ? values[key]??'' : '';
    summary();
  }
  function choose(food) {
    if(food.recipe&&!ingredients.length){
      loadRecipe(food.recipe);method('ingredients');return;
    }
    productEdited=false;
    food=foodPortions.completeSource(food);
    if(!validBarcode201(String(food.barcode||'')))food={...food,barcode:undefined};
    selected={...food,per100g:{...food.per100g},perServing:{...food.perServing}};abv.value=food.abv??'';fields.name.value=food.name;
    const liquid=food.basis==='ml', drink=liquid||food.group==='drink'||food.group==='alcohol';
    for(const option of massUnit.options)option.disabled=food.basis==='serving'?option.value!=='servings':(liquid&&['g','oz'].includes(option.value))||(!drink&&volumeUnit(option.value));
    preferredUnit=food.basis==='serving'?'servings':liquid&&food.group==='condiment'?'ml':drink?(S.units16?.drinkPortion||'fl oz'):(S.units16?.portion==='oz'?'oz':'g');
    massUnit.value=preferredUnit;
    const known=liquid?food.servingMl:food.servingGrams||food.portionGrams;
    fullAmount=food.basis==='serving'?1:known||100;servingAmount=fullAmount;
    const unitText=preferredUnit==='fl oz'?'US fl oz':preferredUnit;
    const portionText=value=>Number((value/multiplier()).toFixed(1))+' '+unitText;
    const fullIsPackage=food.packageAmount>0 && Math.abs(food.packageAmount-fullAmount)<=.01;
    find('[data-full-size]').textContent=food.basis==='serving'?(food.portionLabel||'1 menu serving'):portionText(fullAmount)+(fullIsPackage?' · whole package':known?'':' reference portion');
    const whole=find('[data-whole]');whole.hidden=!(food.packageAmount>0 && Math.abs(food.packageAmount-fullAmount)>.01);
    if(!whole.hidden)find('[data-package-size]').textContent=portionText(food.packageAmount);
    find('[data-attach-label]').hidden=true;form.hidden=false;manual.hidden=true;changeFood.hidden=false;picker.hidden=false;useLabel.hidden=true;submit.hidden=false;
    showProductAction();
    find('[data-attach-label]').hidden=!!options.onChoose&&!food.barcode&&!food.labelScan;
    changeFood.textContent=food.plateIngredients?'Edit plate':'Change match';
    const adding=!food.plateIngredients&&(mode==='ingredients'||scanningIntoMeal||ingredients.length>0);
    addToMeal.hidden=adding||!!food.plateIngredients;
    find('[data-destination]').hidden=find('[data-log-time]').hidden=!!options.onChoose||adding;
    find('[data-draft]').hidden=true;
    submit.textContent=adding?(editing>=0?'Save ingredient':mode==='ingredients'?'Add ingredient':'Add to meal'):options.onChoose?'Use this portion in meal':food.plateIngredients?'Log plate':'Log portion';find('[data-save-status]').textContent='';
    portionControls('full');displayPortion();portion();results.replaceChildren();
    find('[data-facts-serving]').hidden=true;find('[data-facts-columns]').hidden=true;
    const needsLabel=food.brand && Object.values(food.basis==='serving'?food.perServing:food.per100g).every(value=>value==null);
    status.textContent=needsLabel?'Nutrition values are unavailable for this item. Enter the values from the restaurant to log it.':'';
    find('.scan-edit').open=!!needsLabel;
    find('[data-source]').textContent=[food.brand,food.source,food.barcode?'Barcode '+food.barcode:''].filter(Boolean).join(' · ');
  }
  function preset(next){
    portionControls(next);massUnit.value=preferredUnit;
    servingAmount=next==='whole'?selected.packageAmount:fullAmount;
    displayPortion();portion();
  }
  find('[data-full]').onclick=()=>preset('full');
  find('[data-whole]').onclick=()=>preset('whole');
  find('[data-custom-portion]').onclick=()=>{
    portionControls('custom');displayPortion();portion();grams.focus();grams.select();
  };
  manual.onclick=()=>{
    camera.stop();cancel();clearMatch();results.replaceChildren();status.textContent='';
    form.hidden=false;manual.hidden=true;useLabel.hidden=false;find('[data-attach-label]').hidden=false;submit.hidden=true;find('[data-destination]').hidden=true;
    massUnit.options[0].disabled=true;massUnit.value=mode==='drinks'?'ml':'g';servingAmount=100;
    portionControls('manual');displayPortion();
    find('[data-source]').textContent='Enter the serving size and nutrients printed on the label.';
    find('.scan-edit').open=true;fields.name.focus();
  };
  useLabel.onclick=()=>{
    if(mode==='label'){if(!form.dataset.busy)useScannedLabel();return;}
    const name=fields.name.value.trim();
    if(!name){fields.name.focus();return;}
    if(!(servingAmount>0)||!form.reportValidity())return;
    const per100g=Object.fromEntries(Object.keys(nutrients).map(k=>[k,fields[k].value===''?null:fields[k].valueAsNumber*100/servingAmount]));
    if(Object.values(per100g).every(v=>v==null)){find('[data-save-status]').textContent='Enter at least one value from the label.';return;}
    const liquid=volumeUnit(massUnit.value);
    const barcode=mode==='barcode'&&validBarcode201(code.value.trim())?code.value.trim():undefined;
    choose({name,barcode,id:barcode||uid(),source:'Your label',basis:liquid?'ml':'g',[liquid?'servingMl':'servingGrams']:servingAmount,per100g});
  };
  abv.oninput=portion;
  grams.oninput=()=>{servingAmount=grams.valueAsNumber*multiplier();portion();};
  massUnit.onchange=()=>{const units=S.units16??={water:'L',length:'in',weight:'lb'};
    if(volumeUnit(massUnit.value))units.drinkPortion=massUnit.value;else if(massUnit.value!=='servings')units.portion=massUnit.value;save();displayPortion();portion();};
  function labelEdited(){if(selected?.barcode||selected?.labelScan){productEdited=true;showProductAction();}}
  fields.name.oninput=()=>{if(selected){labelEdited();summary();}};
  for(const key of Object.keys(nutrients))fields[key].oninput=()=>{
    if(selected&&servingAmount>0){
      labelEdited();
      if(key==='alcohol'){abv.value='';selected.abv=null;}
      if(selected.estimatedNutrients)selected.estimatedNutrients=selected.estimatedNutrients.filter(k=>k!==key);
      if(selected.partialNutrients)selected.partialNutrients=selected.partialNutrients.filter(k=>k!==key);
      if(selected.basis==='serving')selected.perServing[key]=fields[key].value===''?null:fields[key].valueAsNumber/servingAmount;
      else selected.per100g[key]=fields[key].value===''?null:fields[key].valueAsNumber*100/servingAmount;
      summary();
    }
  };
  const restaurant = find('[data-restaurant]'), menuQuery = find('[data-menu-search]'), kind = find('[data-menu-kind]');
  const category=find('[data-menu-category]');
  let lastRestaurant;
  function browseMenu() {
    clearMatch();
    run('Loading restaurant menu…', async () => {
      const catalog = await import('./restaurant-menu.mjs');
      if (lastRestaurant !== restaurant.value) {
        lastRestaurant = restaurant.value;
        category.replaceChildren(new Option('All categories',''));
        for(const name of catalog.categories(restaurant.value))category.add(new Option(name,name));
      }
      const matches = catalog.searchMenu(menuQuery.value, restaurant.value, kind.value, category.value);
      return () => {
        if (restaurant.options.length === 1)
          for (const name of catalog.restaurants) restaurant.add(new Option(name,name));
        status.textContent = matches.length ? matches.length+' menu choices' : 'No matching menu choices.';
        let shown = 0;
        function more() {
          for (const food of matches.slice(shown,shown+12)) {
            const cal=food.basis==='serving'?food.perServing.c:food.per100g.c==null?null:food.per100g.c*(food.servingGrams||food.servingMl)/100;
            button(food.name+(food.portionLabel && !food.name.toLowerCase().includes(food.portionLabel.toLowerCase())?' · '+food.portionLabel:'')+(cal==null?'':' · '+Math.round(cal)+' cal')+' · '+food.edition, () => choose(food),results,food);
          }
          shown += 12;
          if (shown < matches.length) {
            const next = document.createElement('button');
            next.type='button'; next.textContent='Show more menu choices';
            next.onclick=()=>{next.remove();more();};results.append(next);
          }
        }
        more();
      };
    });
  }
  restaurant.onchange = category.onchange = kind.onchange = menuQuery.oninput = browseMenu;
  const macroFilter=nutrientFilter(()=>{if(mode==='search')searchFood(find('[data-query]').value);});
  find('[data-pane=search]').append(macroFilter.box);
  function searchFood(query,drinks=false,category='') {
    query = query.trim();
    const needs=mode==='search'?macroFilter.values():{}, hasNeeds=Object.keys(needs).length>0;
    if (query.length<2&&!hasNeeds) {cancel(); status.textContent = 'Enter at least two letters.'; return;}
    clearMatch();run('Searching the food catalog…', async signal => {
      const catalog=await import('./restaurant-menu.mjs');
      const types=category?await import('./drink-types.mjs'):null;
      const rules=types?await types.drinkRules():null;
      const fitsCategory=food=>{
        const known=productLibrary.match(food)?.category;
        const type=known?known.toLowerCase():types.drinkType(food.title||food.name?.split(' · ').at(-1),rules);
        return types.inDrinkCategory(type,category);
      };
      let local=category?catalog.browseDrinks(category,rules):drinks?catalog.searchDrinks(query):catalog.searchMenu(query,'','','',hasNeeds?300:12);
      const saved=(S.library11||[]).filter(f=>f.scanProduct && (!drinks||(f.scanProduct.basis==='ml'&&f.scanProduct.group!=='condiment')) && (category?fitsCategory(f.scanProduct):f.name.toLowerCase().includes(query.toLowerCase()))).map(f=>f.scanProduct);
      const products=category?productLibrary.drinks().filter(fitsCategory):productLibrary.search(query,drinks);
      const featured=[...saved,...products].filter(f=>!hasNeeds||macroFilter.matches(scannerValues14(f,f.basis==='serving'?1:f.servingMl||f.servingGrams||100)));
      if(mode==='ingredients')local=[...foodPortions.search(query),...local];
      if(mode==='search'&&(query||hasNeeds))local=[...(query?foodPortions.search(query):[]),...foodPortions.searchMeals(query),...local];
      if(hasNeeds)local=local.filter(f=>macroFilter.matches(scannerValues14(f,f.basis==='serving'?1:f.servingGrams||f.servingMl||100))).slice(0,12);
      let data={foods:[]};
      if(query!=='Sauces & condiments'){
        try { data = await api('foods?q='+encodeURIComponent(query)+(drinks?'&group=drinks':'')+(category?'&category='+encodeURIComponent(category):'')+(hasNeeds?'&'+new URLSearchParams(needs):''), signal); }
        catch (error) { if ((!local.length&&!featured.length) || signal.aborted) throw error; }
      }
      if(category)data.foods=data.foods.filter(fitsCategory);
      if (local.length) {
        const q=query.toLowerCase();
        const named=!category&&local.some(food=>(food.title||food.name).toLowerCase()===q || (food.brand && q.includes(food.brand.toLowerCase())));
        data={foods:named?[...local,...data.foods]:[...data.foods,...local]};
      }
      if(featured.length||category){
        const seen=new Set();
        data.foods=[...featured,...data.foods].filter(f=>{
          const key=f.barcode?f.barcode.padStart(14,'0'):String(f.id);
          if(seen.has(key))return false;
          seen.add(key);return true;
        });
      }
      if(mode==='ingredients'){
        const named=foodPortions.search(query);
        const ids=new Set(named.map(food=>String(food.id)));
        data.foods=[...named,...data.foods.filter(food=>!ids.has(String(food.id)))];
      }
      return () => {
        if(data.foods.length===1){choose(data.foods[0]);return;}
        status.textContent = data.foods.length ? 'Choose a match to fill in your portion.' : 'No matching food. Try another name or enter the label values.';
        let next=0;
        function showMatches(){
          const end=category?Math.min(next+32,data.foods.length):data.foods.length;
          for(const food of data.foods.slice(next,end))button(food.name,()=>choose(food),results,food);
          next=end;
          if(next<data.foods.length){
            const more=button('Show more drinks',()=>{more.remove();showMatches();},results);
          }
        }
        showMatches();
      };
    });
  }
  const correctQuery=find('[data-correct-query]');
  find('[data-correct-search]').onclick=()=>searchFood(correctQuery.value);
  correctQuery.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();searchFood(correctQuery.value);}};
  correctQuery.oninput=changed;
  const plateKeys=['c','p','f','carb','fat',...Object.keys(extraNutrients)];
  function partialPlateNutrients(){
    return plateKeys.filter(key=>ingredients.some(i=>Number.isFinite(i.food[key]))&&
      ingredients.some(i=>!Number.isFinite(i.food[key])||i.source?.partialNutrients?.includes(key)));
  }
  function plateTotals(){
    return Object.fromEntries(plateKeys.map(key=>{
      const known=ingredients.map(item=>item.food[key]).filter(Number.isFinite);
      return [key,known.length?round201(known.reduce((sum,n)=>sum+n,0)):null];
    }));
  }
  const presetSelect=find('[data-plate-preset]');
  for(const group of foodPortions.groups){
    const options=document.createElement('optgroup');options.label=group.label;
    for(const food of group.foods)options.append(new Option(food.name,food.id));
    presetSelect.append(options);
  }
  presetSelect.onchange=()=>{
    const source=foodPortions.groups.flatMap(group=>group.foods).find(food=>String(food.id)===presetSelect.value);
    if(!source)return;
    cancel();clearMatch();results.replaceChildren();editing=-1;
    const unit='oz',amount=4*28.349523125;
    ingredients.push({source,amount,unit,food:{name:source.name,portion:'4 oz',...scannerValues14(source,amount)}});
    presetSelect.value='';drawPlate();
  };
  function updatePlateTotals(){
    find('[data-next-scan]').textContent=ingredients.length?'Scan another item':'Scan first item';
    const totals=plateTotals(),invalid=ingredients.some(entry=>!entry.source||!(entry.amount>0));
    find('[data-plate-totals]').textContent=invalid?'Choose a food and a positive portion for each ingredient.':foodMacroSummary({...totals,partialNutrients:partialPlateNutrients()});
    find('[data-review-plate]').hidden=!ingredients.length;
    find('[data-review-plate]').disabled=invalid;
  }
  function variantSelect(group,source,labelText,onChange){
    const label=document.createElement('label'),select=document.createElement('select');
    label.textContent=group.label;select.setAttribute('aria-label',labelText);
    for(const food of group.foods)select.add(new Option(food.name,food.id));
    select.value=String(source.id);
    select.onchange=()=>onChange(group.foods[select.selectedIndex]);
    label.append(select);return label;
  }
  function ingredientControls(entry,index,title){
    const controls=document.createElement('div');controls.className='plate-portion';
    const group=foodPortions.groupFor(entry.source);
    const amount=document.createElement('input'),unit=document.createElement('select');
    const countLabel=document.createElement('label'),unitLabel=document.createElement('label');
    amount.setAttribute('aria-label','Amount for ingredient '+(index+1));unit.setAttribute('aria-label','Unit for ingredient '+(index+1));
    countLabel.textContent='Amount';unitLabel.textContent='Unit';countLabel.append(amount);unitLabel.append(unit);
    amount.type='number';amount.step='any';amount.min='0.00001';amount.required=true;
    const basis=entry.source.basis,liquid=basis==='ml'||entry.source.group==='drink'||entry.source.group==='alcohol'||volumeUnit(entry.unit);
    const units=basis==='serving'?['servings']:basis==='ml'?['ml','fl oz']:liquid?['ml','fl oz','oz','g']:['oz','g'];
    for(const value of units)unit.add(new Option(value,value));
    unit.value=units.includes(entry.unit)?entry.unit:units[0];
    const factor=()=>portionFactor(entry.source,unit.value);
    const display=()=>{amount.value=entry.amount>0?Number((entry.amount/factor()).toFixed(5)):'';};
    function update(){
      if(selected?.plateIngredients || editing===index){clearMatch();results.replaceChildren();editing=-1;}
      entry.unit=unit.value;
      const portion=entry.amount>0?amount.value+' '+entry.unit:'';
      Object.assign(entry.food,scannerValues14(entry.source,entry.amount),{name:entry.source.name,portion});
      title.textContent=entry.food.name+(portion?' · '+portion:'');
      updatePlateTotals();
    }
    if(group){
      const variants=variantSelect(group,entry.source,group.label.replace(' (cooked weight)','')+' for ingredient '+(index+1),source=>{
        entry.source=source;update();
      });
      variants.className='plate-variant';controls.append(variants);
    }
    amount.oninput=()=>{entry.amount=amount.validity.valid?amount.valueAsNumber*factor():0;update();};
    unit.onchange=()=>{display();update();};
    display();controls.append(countLabel,unitLabel);return controls;
  }
  function drawPlate(){
    const list=find('[data-plate-list]');list.replaceChildren();
    ingredients.forEach((entry,i)=>{
      const row=document.createElement('div'),title=document.createElement('strong');
      title.textContent=entry.food.name+' · '+entry.food.portion;
      row.append(title);
      if(entry.source)row.append(ingredientControls(entry,i,title));
      button(entry.source?'Edit':'Choose food',()=>{
        editing=i;clearMatch();
        correctQuery.value=entry.food.name;
        if(!entry.source){searchFood(correctQuery.value);return;}
        choose(entry.source);portionControls('custom');massUnit.value=entry.unit;servingAmount=entry.amount;displayPortion();portion();
        const group=foodPortions.groupFor(entry.source);
        if(group){
          const label=variantSelect(group,entry.source,group.label,source=>{
            const amount=servingAmount,unit=massUnit.value;choose(source);
            portionControls('custom');massUnit.value=unit;servingAmount=amount;displayPortion();portion();results.append(label);
          });
          results.append(label);
        }
      },row);
      button('Remove',()=>{ingredients.splice(i,1);editing=-1;clearMatch();drawPlate();},row);
      list.append(row);
    });
    updatePlateTotals();
  }
  find('[data-next-scan]').onclick=()=>{editing=-1;scanningIntoMeal=true;method(lastScanMode);};
  find('[data-draft]').onclick=()=>{editing=-1;method('ingredients');};
  find('[data-plate-name]').oninput=()=>{if(selected?.plateIngredients)clearMatch();};
  find('[data-review-plate]').onclick=()=>{
    editing=-1;cancel();
    choose({name:find('[data-plate-name]').value.trim()||'My plate',id:uid(),source:'Ingredient portions',basis:'serving',portionLabel:ingredients.map(x=>x.food.name+' '+x.food.portion).join(', '),
      perServing:plateTotals(),estimatedNutrients:plateKeys.filter(k=>ingredients.some(x=>x.source.estimatedNutrients?.includes(k))),partialNutrients:partialPlateNutrients(),
      plateIngredients:ingredients.map(entry=>entry.food)});
  };
  const query = find('[data-query]'), code = find('[data-code19]');
  function changed() { cancel(); clearMatch(); results.replaceChildren(); status.textContent=''; }
  for(const browse of dialog.querySelectorAll('[data-browse-sauces]'))browse.onclick=()=>{
    const input=mode==='search'?query:correctQuery;input.value='Sauces & condiments';searchFood(input.value);
  };
  query.oninput = code.oninput = changed;
  find('[data-search]').onclick = () => searchFood(query.value);
  query.onkeydown = event => {if(event.key==='Enter') searchFood(query.value);};
  const drinkQuery=find('[data-drink-query]');
  const drinkCategories=['water','coffee','tea','soda','energy drink','juice','beer','wine','vodka','whiskey','margarita','hard seltzer','cider','sake','rum','gin','smoothie','latte','iced tea','daiquiri','cocktail'];
  function findDrink(){
    const term=drinkQuery.value.trim().toLowerCase();
    searchFood(drinkQuery.value,true,drinkCategories.includes(term)?term:'');
  }
  drinkQuery.oninput=changed;drinkQuery.onkeydown=event=>{if(event.key==='Enter')findDrink();};
  find('[data-drink-search]').onclick=findDrink;
  for(const term of drinkCategories){
    const label=term[0].toUpperCase()+term.slice(1);
    button(label,()=>{drinkQuery.value=term;findDrink();},find('[data-drink-choices]'),{name:label,group:'drink'});
  }
  changeFood.onclick=()=>{
    if(mode==='barcode')releasePhoto();
    clearMatch();method(mode);
    if(mode==='drinks'){drinkQuery.focus();drinkQuery.select();}
    if(mode==='search'){query.focus();query.select();}
  };
  async function storeProduct(){
    const prior=storedProduct(selected);
    if(prior&&!productEdited)return prior;
    const product={...selected,name:fields.name.value.trim()};
    if(!Object.values((product.basis==='serving'?product.perServing:product.per100g)||{}).some(Number.isFinite))throw Error('Enter at least one nutrition value from the package.');
    const size=product.servingMl||product.servingGrams||fullAmount;
    const entry={...prior,id:prior?.id||uid(),name:product.name,barcode:product.barcode,scanProduct:product,slot:'any',
      ...scannerValues14(product,size),estimatedNutrients:product.estimatedNutrients,
      scannerSource:{id:product.id,name:product.source,[product.basis==='serving'?'servings':product.basis==='ml'?'ml':'grams']:size},
      portion:product.portionLabel||size+(product.basis==='ml'?' mL':' g'),imageUrl:product.imageUrl};
    const file=coverPicker.file||(!prior?.foodPhoto201?photo:null);
    await saveWithFoodPhoto14(entry,file,()=>{
      if(entry.foodPhoto201)product.foodPhoto201=entry.foodPhoto201;
      const previous=S.library11;
      S.library11=prior?previous.map(row=>row===prior?entry:row):[...(previous||[]),entry];
      if(!save()){S.library11=previous;throw Error('Unable to save this product on the device.');}
    });
    if(coverPicker.file)coverPicker.clear();
    productEdited=false;return entry;
  }
  async function rememberProduct(){
    dialog.inert=true;form.dataset.busy='1';
    try{
      const saved=await storeProduct();
      if(saved.foodPhoto201){
        selected.foodPhoto201=saved.foodPhoto201;
        find('[data-scan-picture]').removeAttribute('data-food');summary();
      }
      showProductAction();return true;
    }catch(error){find('[data-save-status]').textContent=error.message;return false;}
    finally{dialog.inert=false;delete form.dataset.busy;}
  }
  productButton.onclick=async()=>{
    if(!form.reportValidity()||!fields.name.value.trim()||form.dataset.busy)return;
    form.dataset.busy='1';
    try{
      if(mode==='label'&&!selected && !await useScannedLabel())return;
      if(await rememberProduct())find('[data-save-status]').textContent='Saved to your food library.';
    }finally{delete form.dataset.busy;}
  };
  function lookup(value, signal) {
    if (!validBarcode201(value)) throw Error('Enter a valid barcode or scan the package.');
    const local=savedProduct(value);
    if(local)return Promise.resolve(local.scanProduct);
    return api('barcode/'+value, signal).catch(async error => {
      if (!error.staticHost) throw error;
      const {openFactsProduct,openFactsFields}=await import('./scanner-product.mjs');
      const response = await fetch('https://world.openfoodfacts.org/api/v2/product/'+value+'.json?fields='+openFactsFields,{signal});
      const data = await response.json();
      if (!response.ok || data.status!==1) throw Error('Product not found. Try another barcode or enter the label values.');
      return openFactsProduct(data.product,value);
    }).then(product=>({...product,barcode:value}));
  }
  function readBarcode() {
    camera.stop();
    clearMatch();
    run('Looking up product…', async signal => {
      const digits=code.value.trim();
      try {const product=await lookup(digits,signal); return () => choose(product);}
      catch(error) {
        if(!validBarcode201(digits))throw error;
        return () => {
          status.textContent='Barcode '+digits+' · '+error.message;
          button('Add product to library',()=>{manual.click();status.textContent='New product · barcode '+digits;});
          button('Search by product name',()=>{method('search');query.focus();});
          button('Photograph package front',()=>{method('photo');find('[data-camera]').click();});
        };
      }
    });
  }
  find('[data-bar19]').onclick = readBarcode;
  code.onkeydown = event => {if(event.key==='Enter')readBarcode();};
  code.oninput=()=>{camera.stop();releasePhoto();changed();};

  function openLabelDraft(keepCover=false){
    clearMatch(keepCover);results.replaceChildren();form.hidden=false;manual.hidden=true;
    find('[data-amount-controls]').hidden=true;find('[data-destination]').hidden=true;
    find('[data-serving-text]').value='';find('[data-facts-serving]').hidden=false;find('[data-attach-label]').hidden=false;
    grams.value='1';useLabel.hidden=false;submit.hidden=true;
    productButton.hidden=false;productButton.disabled=false;productButton.textContent='Save food to library';
  }
  async function useScannedLabel(){
    cancel();
    const name=fields.name.value.trim(),portion=find('[data-serving-text]').value.trim();
    if(!name||!form.reportValidity()){fields.name.focus();return false;}
    const values=Object.fromEntries(Object.keys(nutrients).map(k=>[k,fields[k].value===''?null:fields[k].valueAsNumber]));
    if(!Object.values(values).some(Number.isFinite)){find('[data-save-status]').textContent='Enter at least one nutrient amount from the label.';return false;}
    const {labelSource}=await import('./nutrition-label.mjs');
    if(!dialog.isConnected||mode!=='label')return false;
    choose(labelSource(uid(),name,portion||'1 serving',values));return true;
  }
  for(const input of dialog.querySelectorAll('[data-label-camera],[data-label-upload]'))input.onchange=()=>{
    const file=input.files[0];input.value='';if(!file)return;
    const name=fields.name.value;
    releasePhoto();openLabelDraft(true);fields.name.value=name;
    const preview=find('[data-facts-preview]');preview.src=previewURL=URL.createObjectURL(file);preview.hidden=false;
    run('Reading the nutrition label…',async signal=>{
      const jpg=await compactPhoto201(file,1600),blob=await (await fetch(jpg)).blob();
      const {blocks}=await api('nutrition-label',signal,{method:'POST',body:blob});
      const {readNutritionPanel}=await import('./nutrition-label.mjs');
      const panel=readNutritionPanel(blocks);
      return ()=>{
        const select=find('[data-facts-column]');
        select.replaceChildren();
        if(panel.selected<0)select.add(new Option('Choose a column',''));
        panel.columns.forEach((col,i)=>select.add(new Option(col.label,String(i))));
        find('[data-facts-columns]').hidden=panel.columns.length===1;
        select.value=panel.selected<0?'':String(panel.selected);
        function applyColumn(){
          const col=select.value===''?null:panel.columns[Number(select.value)];
          for(const key of Object.keys(nutrients))fields[key].value=col?.values[key]??'';
          const unit=col?.label.replace(/^Per /i,'');
          const sameServing=Number(select.value)===panel.selected || /^serving$/i.test(unit);
          find('[data-serving-text]').value=sameServing?panel.serving:unit&&!col.label.startsWith('Column')?(/^\d/.test(unit)?unit:'1 '+unit):'';
          let message='Choose the column for the portion you ate.';
          if(col){
            message=Object.keys(col.values).length?'Review the serving and nutrients, then save the food.':'No nutrient amounts could be read. Try another photo or enter the label values.';
            const limits=Object.entries(col.limits).map(([key,n])=>nutrients[key].replace(/ (?:g|mg)$/,'')+' <'+n+' '+(extraNutrients[key]?.[1]||'g'));
            if(limits.length)message+=' Label limits (no exact amount): '+limits.join(' · ')+'.';
          }
          status.textContent=message;
        }
        select.onchange=applyColumn;
        applyColumn();
      };
    });
  };
  function analyze(file){
    run('Reading the food and its nutrition…', async signal => {
      let barcode;
      try{barcode=await decodeBarcode201(file);}catch{/* A food or package front has no readable barcode. */}
      if(signal.aborted)return ()=>{};
      if(barcode){
        try{const product=await lookup(barcode,signal);return ()=>choose(product);}
        catch{if(signal.aborted)return ()=>{};
          return ()=>{const packagePhoto=photo;method('barcode');camera.stop();code.value=barcode;manual.click();photo=packagePhoto;status.textContent='Add the product details for barcode '+barcode;};
        }
      }
      const jpeg=await compactPhoto201(file,1200);
      const blob=await (await fetch(jpeg)).blob();
      const data=await api('recognize',signal,{method:'POST',body:blob});
      return () => {
        if(data.match)choose(data.match);
        else status.textContent=data.kind==='beverage'?'Choose the drink and check your pour size.':data.kind==='package'?'Package unclear. Scan the barcode or choose the exact product.':'Couldn’t identify this food confidently. Enter its name or build a plate with ingredients.';
        const other=(data.alternatives||[]).filter(food=>food.id!==data.match?.id);
        const alternatives=document.createElement('details'),title=document.createElement('summary');
        title.textContent='Other matches';alternatives.append(title);
        const parent=data.match?alternatives:results;
        for(const food of other)button(food.name,()=>choose(food),parent,food);
        for(const dish of data.suggestions||[])button('Search '+dish,()=>{correctQuery.value=dish;searchFood(dish);},parent);
        if(data.kind==='dish')button('Build plate with ingredients',()=>{
          const first=selected,amount=servingAmount,unit=massUnit.value;
          method('ingredients');
          if(first){choose(first);servingAmount=amount;massUnit.value=unit;displayPortion();portion();}
          else correctQuery.focus();
        });
        if(!data.match&&data.kind!=='beverage')button('Find a drink instead',()=>{method('drinks');drinkQuery.focus();});
        if(data.match&&alternatives.childElementCount>1)results.append(alternatives);
      };
    });
  }
  for (const input of dialog.querySelectorAll('[data-camera],[data-upload]')) input.onchange = () => {
    if (!input.files[0]) return;
    changed(); clearMatch(); releasePhoto(); photo=input.files[0];input.value='';
    const image=find('[data-photo]');image.src=previewURL=URL.createObjectURL(photo);image.hidden=false;
    find('[data-correct-food]').hidden=false;analyze(photo);
  };
  // Once the user starts correcting a result, a late response must not overwrite it.
  form.addEventListener('input',event=>{if(selected&&event.target.name in nutrients)summary();if(request&&!(mode==='label'&&event.target===fields.name)){cancel();status.textContent='Review your entry before logging.';}});
  function loadRecipe(recipe){
    find('[data-plate-name]').value=recipe.name;
    for(const part of recipeParts201(recipe)){
      const resolved=foodPortions.ingredient(part);
      if(!resolved){ingredients.push({food:{name:part.name,portion:part.amount+' '+part.unit}});continue;}
      const {source,amount}=resolved;
      const unit=part.displayUnit==='servings' && source.basis!=='serving'?resolved.unit:part.displayUnit||resolved.unit;
      const display=amount/portionFactor(source,unit);
      ingredients.push({source,amount,unit,food:{name:source.name,portion:round201(display)+' '+unit,...scannerValues14(source,amount)}});
    }
  }
  if(options.recipe)loadRecipe(options.recipe);
  method(options.food?'search':options.mode||'photo');
  if(options.food)choose(options.food);
  const customClock=mealClockInput('Custom time');
  find('[data-custom]').append(customClock.group);
  function updateLogTime(){
    const now=fields.time.value==='now';
    find('[data-custom]').hidden=fields.time.value!=='custom';
    fields.week.disabled=fields.day.disabled=now;
    for(const label of dialog.querySelectorAll('[data-program-date]'))label.hidden=now;
    fields.replace.disabled=now||fields.time.value==='custom';
    if(fields.replace.disabled)fields.replace.checked=false;
  }
  fields.time.onchange=updateLogTime;updateLogTime();
  const onVisibility=()=>{if(document.hidden)camera.stop();};
  const cleanup=()=>{cancel();camera.stop();releasePhoto();observer.disconnect();document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('pagehide',cleanup);};
  const observer=new MutationObserver(()=>{if(!dialog.isConnected)cleanup();});
  observer.observe(document.body,{childList:true});
  document.addEventListener('visibilitychange',onVisibility);window.addEventListener('pagehide',cleanup);
  find('[data-close17]').addEventListener('click',cleanup);
  form.onsubmit = async event => {
    event.preventDefault();
    if (form.dataset.busy || !selected) return;
    const nutrientValues = Object.fromEntries(Object.keys(nutrients).map(k=>[k,fields[k].value===''?null:fields[k].valueAsNumber]));
    const saveStatus=find('[data-save-status]');
    if (!Object.values(nutrientValues).some(v=>v!==null)) {saveStatus.textContent='Enter nutrition values first.';return;}
    if (selected && (!grams.value || !grams.validity.valid)) {grams.focus();return;}
    if(!fields.name.value.trim()){fields.name.focus();return;}
    if(selected.barcode && !await rememberProduct())return;
    const id=uid(),slot=fields.time.value,now=new Date();
    const clock=slot==='now'?String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'):
      slot==='custom'?customClock.read():fields.time.selectedOptions[0].textContent;
    const food={id,name:fields.name.value.trim(),slot17:slot,portion:selectedPortion(),time:mealClockLabel(clock),...nutrientValues};
    if(!food.name){fields.name.focus();return;}
    food.scannerSource={name:selected.source,id:selected.id,[selected.basis==='serving'?'servings':selected.basis==='ml'?'ml':'grams']:servingAmount};
    if(selected.estimatedNutrients?.length)food.estimatedNutrients=[...selected.estimatedNutrients];
    if(selected.barcode)food.barcode=selected.barcode;
    if(selected.imageUrl)food.imageUrl=selected.imageUrl;
    if(selected.foodPhoto201)food.foodPhoto201=selected.foodPhoto201;
    if(selected.partialNutrients?.length)food.partialNutrients=[...selected.partialNutrients];
    if(selected.plateIngredients){
      food.plateIngredients=selected.plateIngredients;
      food.plateServings=servingAmount;
      food.parts201=ingredients.map(x=>({name:x.food.name,source:x.source,displayUnit:x.unit,unit:x.source.basis==='serving'?'servings':x.source.basis==='ml'?'ml':'g',amount:x.amount*servingAmount}));
      food.portion=selected.portionLabel+(servingAmount!==1?' × '+servingAmount:'');
    }else if(mode==='ingredients'||scanningIntoMeal||ingredients.length||event.submitter===addToMeal){
      const unit=massUnit.value==='servings' && selected.basis!=='serving'?(selected.basis==='ml'?'ml':'g'):massUnit.value;
      const entry={source:{...selected,name:food.name},amount:servingAmount,unit,food,photo:coverPicker.file||photo||ingredients[editing]?.photo};
      if(abv.value!==''&&labelAlcohol()!=null && selected.basis!=='serving'){
        entry.source.per100g={...entry.source.per100g,alcohol:food.alcohol*100/servingAmount};
        entry.source.abv=abv.valueAsNumber;
      }
      if(editing<0)ingredients.push(entry);else ingredients[editing]=entry;
      editing=-1;releasePhoto();clearMatch();method('ingredients');correctQuery.value='';
      find('[data-next-scan]').focus();return;
    }
    if(options.onChoose){cleanup();dialog.remove();options.onChoose(food);return;}
    const day=slot==='now'?chamberProgramDate(now):{week:+fields.week.value,day:+fields.day.value};
    const destination=Math.max(1,day.week)+'-'+day.day;
    if(slot==='now')food.consumedAt=now.getTime();
    const replace=!fields.replace.disabled&&fields.replace.checked, library=fields.library.checked&&!selected.barcode&&!selected.labelScan;
    form.dataset.busy='1';submit.disabled=addToMeal.disabled=true;
    find('[data-close17]').disabled=true; cancel();
    try {
      const cover=coverPicker.file||(selected.plateIngredients?ingredients.find(entry=>entry.photo)?.photo:photo);
      if(cover&&(coverPicker.file||!food.foodPhoto201)){await saveFoodPhoto201(id,await cover);food.foodPhoto201=id;}
      const prior=S.logs[destination], log={...prior,customFoods:[...(prior?.customFoods||[]),food]};
      if(replace && slot!=='custom'){
        log[slot]=false;
        for(const other of prior?.customFoods||[])if(other.slot17===slot)log['custom_'+other.id]=false;
      }
      log['custom_'+id]=true; S.logs[destination]=log;
      const previousLibrary=S.library11;
      if(library)S.library11=[...(previousLibrary||[]),{...food,id:uid(),slot:'any'}];
      if(!save()){
        if(prior)S.logs[destination]=prior;else delete S.logs[destination];
        if(library)S.library11=previousLibrary;
        if(food.foodPhoto201===id)await foodPhotoStore201('readwrite',store=>store.delete(id));
        throw Error('Unable to save this food on the device.');
      }
      cleanup();dialog.remove();render();
    } catch(error){saveStatus.textContent=error.message;}
    finally{delete form.dataset.busy;submit.disabled=addToMeal.disabled=false;find('[data-close17]').disabled=false;}
  };
};

function scannerValues14(food, grams) {
  const values={};
  const servings=food.basis==='serving';
  for(const [key,value] of Object.entries(servings?food.perServing:food.per100g)){
    let precision=10;
    if(key in extraNutrients && key!=='alcohol')precision=100;
    if(key==='c' && !food.plateIngredients && (food.servingGrams||servings))precision=1;
    values[key]=value==null||!(grams>0)?null:Math.round(value*grams/(servings?1:100)*precision)/precision;
  }
  return values;
}

function barcodeCamera14(video, button, status, onCode) {
  const canvas=document.createElement('canvas');
  let stream, timer, generation=0, detector;
  function stop() {
    generation++;clearTimeout(timer);
    stream?.getTracks().forEach(track=>track.stop());stream=null;
    video.srcObject=null;video.parentElement.hidden=true;
    button.disabled=false;button.textContent='Start camera';status.textContent='';
  }
  async function start() {
    stop();const id=generation;
    status.textContent='Opening the rear camera…';button.disabled=true;
    try {
      if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera unavailable. Use HTTPS or enter the barcode digits.');
      const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
      if(id!==generation){media.getTracks().forEach(t=>t.stop());return;}
      stream=media;video.srcObject=media;video.parentElement.hidden=false;await video.play();
      if(id!==generation)return;
      try{detector=window.BarcodeDetector?new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']}):null;}catch{detector=null;}
      status.textContent='Center the barcode in the camera. It will scan automatically.';
      button.disabled=false;button.textContent='Stop camera';
      async function scan(){
        if(id!==generation)return;
        let code;
        if(video.readyState>=2){
          if(detector)try{code=(await detector.detect(video)).map(x=>retailCode14(x.rawValue,x.format)).find(Boolean);}catch{detector=null;}
          if(id!==generation)return;
          if(!code)try{code=scanBarcodeFrame201(video,canvas) || await decodeRetailFrame14(canvas);}catch{/* Wait for the next complete video frame. */}
        }
        if(id!==generation)return;
        if(code){stop();onCode(code);}else timer=setTimeout(scan,250);
      }
      scan();
    } catch(error) {
      if(id!==generation)return;
      stop();
      status.textContent=error.name==='NotAllowedError'?'Camera access was declined. Allow camera access or enter the barcode digits.':
        'Camera unavailable. Retry the camera or enter the barcode digits.';
    }
  }
  button.onclick=()=>stream?stop():start();
  return {start,stop};
}

function foodSearchTerms14(text){
  return text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').match(/[a-z0-9]+/g)||[];
}

// The meal library keeps its saved meals, categories, favorites and offline controls.
window.attachFoodCatalog14 = function(dialog,onSave) {
  const local=document.createElement('h3');local.textContent='Meals and saved foods';
  const search=dialog.querySelector('[data-search]'),panel=document.createElement('section');
  panel.className='expanded-food-library';
  const heading=document.createElement('h3'),status=document.createElement('small'),results=document.createElement('div');
  heading.textContent='Food catalog';status.setAttribute('role','status');
  panel.append(heading,status,results);dialog.querySelector('[data-results]').before(panel,local);
  let timer,request;
  async function update() {
    clearTimeout(timer);request?.abort();request=null;results.replaceChildren();
    const active=dialog.querySelector('[data-filter]').value||dialog.querySelector('[data-cat]').value||dialog.querySelector('[data-exclude]')?.value;
    panel.hidden=!!active;
    if(active)return;
    const query=search.value.trim();
    if(query.length<2){status.textContent='Search meals, ingredients or packaged foods by name or brand.';return;}
    status.textContent='Searching the food catalog…';
    const current=new AbortController();request=current;
    timer=setTimeout(async()=>{
      try{
        const path='foods?q='+encodeURIComponent(query);
        let data;
        if(document.documentElement.dataset.scanner==='browser'){
          data=await (await import('./portable-scanner.js')).scannerRequest(path,current.signal);
        }else{
          const response=await fetch('api/'+path,{signal:current.signal});
          if(!response.ok)throw Error();
          data=await response.json();
        }
        if(!dialog.isConnected||request!==current)return;
        if(data.total)heading.textContent='Food catalog · '+data.total.toLocaleString();
        status.textContent=data.foods.length?'Choose a serving or save a food to your library.':'No matching catalog foods.';
        for(const raw of data.foods){
          const food=foodPortions.completeSource(raw);
          const row=document.createElement('div'),name=document.createElement('b'),portion=document.createElement('small');
          const review=document.createElement('button'),saveFood=document.createElement('button');
          const liquid=food.basis==='ml', grams=(liquid?food.servingMl:food.servingGrams)||100,unit=liquid?' mL':' g',values=scannerValues14(food,grams);
          name.textContent=food.name;portion.textContent=grams+unit+' · '+(values.c??'—')+' calories';
          const savedEntry=()=>S.library11?.find(f=>f.scannerSource?.id===food.id&&f.scannerSource.name===food.source);
          review.textContent='Review & log';review.onclick=()=>{dialog.remove();scan19({food:savedEntry()?.scanProduct||food});};
          function savedState(){saveFood.disabled=!!savedEntry();saveFood.textContent=saveFood.disabled?'Saved':'Save to my foods';}
          const cover=foodPhotoPicker14();
          saveFood.onclick=async()=>{
            if(savedEntry())return;
            saveFood.disabled=true;
            const entry={id:'catalog_'+food.id,name:food.name,slot:'any',portion:grams+unit,...values,
              barcode:food.barcode,scanProduct:food,imageUrl:food.imageUrl,estimatedNutrients:food.estimatedNutrients,
              scannerSource:{name:food.source,id:food.id,[liquid?'ml':'grams']:grams}};
            try{await saveLibraryFood14(entry,cover.file);onSave(entry);cover.clear();cover.box.hidden=true;savedState();}
            catch(error){status.textContent=error.message;savedState();}
          };
          savedState();const photo=window.nexusMealPicture?.(food);if(photo)row.append(photo);cover.box.hidden=saveFood.disabled;row.append(name,portion,review,cover.box,saveFood);results.append(row);
        }
      }catch{if(request===current&&dialog.isConnected)status.textContent='Food catalog unavailable. Saved foods are available below.';}
    },220);
  }
  for(const input of dialog.querySelectorAll('.lib16controls input,.lib16controls select'))input.addEventListener('input',update);
  const observer=new MutationObserver(()=>{if(!dialog.isConnected){clearTimeout(timer);request?.abort();observer.disconnect();}});
  observer.observe(document.body,{childList:true});update();
};

// UPC-E compresses zeros from a UPC-A. Its eight printed digits use the expanded checksum.
function retailCode14(value, format) {
  if ((format==='upc_e'||format==='UPCE') && /^[01]\d{7}$/.test(value)) {
    const [system,a,b,c,d,e,f,check]=value;
    const payload=f<='2'? a+b+f+'0000'+c+d+e :
      f==='3'? a+b+c+'00000'+d+e : f==='4'? a+b+c+d+'00000'+e : a+b+c+d+e+'0000'+f;
    value=system+payload+check;
  }
  return validBarcode201(value)?value:'';
}
let retailReaderReady=false;
async function decodeRetailFrame14(canvas) {
  if(!retailReaderReady){
    ZXingWASM.prepareZXingModule({overrides:{locateFile:()=>new URL('barcode/zxing_reader.wasm',document.baseURI).href}});
    retailReaderReady=true;
  }
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const hits=await ZXingWASM.readBarcodes(ctx.getImageData(0,0,canvas.width,canvas.height),{
    formats:['EAN13','EAN8','UPCA','UPCE'],tryHarder:true,tryRotate:true,tryInvert:true,maxNumberOfSymbols:2
  });
  return hits.map(x=>retailCode14(x.text,x.format)).find(Boolean)||'';
}
