/* Scanner dialog shared by the dashboard, nutrition page and legacy menu. */
window.openFoodScanner14 = function (modal, uid) {
  const nutrients = {c:'Calories', p:'Protein g', f:'Fiber g', carb:'Carbs g', fat:'Fat g'};
  const dialog = modal('Food scanner', `
    <div class="scan-modes" aria-label="Scan method">
      <button type="button" data-mode="photo">Meal photo</button>
      <button type="button" data-mode="barcode">Barcode</button>
      <button type="button" data-mode="search">Food search</button>
    </div>
    <div data-pane="photo">
      <div class="scan-files"><label>Take food photo<input data-camera type="file" accept="image/*" capture="environment"></label>
      <label>Upload food photo<input data-upload type="file" accept="image/*"></label></div>
      <img data-photo hidden alt="Selected meal">
      <button type="button" data-identify disabled>Identify food</button>
      <small>Identify Food sends the photo to the scanner for dish suggestions. Choose the food and serving below.</small>
    </div>
    <div data-pane="barcode" hidden>
      <label>Packaged food barcode<input data-code19 inputmode="numeric" maxlength="14"></label>
      <button type="button" data-bar19>Look up barcode</button>
      <button type="button" data-camera19>Scan barcode image</button><input type="file" hidden accept="image/*" data-bfile19>
    </div>
    <div data-pane="search" hidden>
      <label>Food name<input data-query type="search" maxlength="100" placeholder="e.g. chicken breast"></label>
      <button type="button" data-search>Search foods</button>
    </div>
    <p role="status" data-status></p><div class="scan-results" data-results></div>
    <form>
      <label>Food / portion<input name="name" required></label>
      <label>Serving grams<input type="number" min="0.1" max="10000" step="any" value="100" data-grams19></label>
      <small data-source>Enter nutrition for the portion you ate.</small>
      <div class="grid">${Object.entries(nutrients).map(([key,name]) =>
        `<label>${name}<input name="${key}" type="number" min="0" step="any"></label>`).join('')}</div>
      <details><summary>When and where to log</summary>
        <label>Program week<input name="week" type="number" min="1" value="${S.week}" required></label>
        <label>Day<select name="day">${days.map((d,i)=>`<option value="${i}" ${i===S.day?'selected':''}>${esc(d)}</option>`).join('')}</select></label>
        <label>Meal time<select name="time">${trackerSlots().map(x=>`<option value="${esc(x[2])}">${esc(x[0])}</option>`).join('')}<option value="custom">Custom time</option></select></label>
        <label data-custom hidden>Custom time<input name="custom" type="time"></label>
        <label><input type="checkbox" name="replace"> Replace previously logged food in this time slot</label>
        <label><input type="checkbox" name="library"> Save to food library</label>
      </details><button type="submit">Confirm and log meal</button><p role="status" data-save-status></p>
    </form>`);
  dialog.classList.add('food-scanner');
  const find = selector => dialog.querySelector(selector);
  const form = find('form'), fields = form.elements, grams = find('[data-grams19]');
  const status = find('[data-status]'), results = find('[data-results]');
  let selected, photo, previewURL, request;

  function cancel() { request?.abort(); request = null; }
  function method(mode) {
    cancel(); results.replaceChildren(); status.textContent = '';
    for (const pane of dialog.querySelectorAll('[data-pane]')) pane.hidden = pane.dataset.pane !== mode;
    for (const tab of dialog.querySelectorAll('[data-mode]')) tab.setAttribute('aria-pressed', tab.dataset.mode === mode);
  }
  for (const tab of dialog.querySelectorAll('[data-mode]')) tab.onclick = () => method(tab.dataset.mode);
  method('photo');

  async function run(message, task) {
    cancel();
    const current = new AbortController();
    request = current;
    const timeout = setTimeout(() => current.abort('timeout'), 20000);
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
    let response;
    try { response = await fetch('api/' + path, {...options, signal}); }
    catch { throw Error('Scanner unavailable. Reconnect or enter the label values below.'); }
    if (!response.headers.get('Content-Type')?.includes('application/json')) {
      const error = Error('This host serves the offline app. Use the scanner-enabled preview or enter the label values.');
      error.staticHost = [200,404,405,501].includes(response.status); throw error;
    }
    const result = await response.json();
    if (!response.ok) throw Error(result.error || 'Scanner unavailable. Please try again.');
    return result;
  }
  function button(label, action) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = action;
    results.append(b);
  }
  function portion() {
    if (!selected) return;
    const amount = grams.valueAsNumber;
    for (const key of Object.keys(nutrients)) {
      const per100 = selected.per100g[key];
      fields[key].value = per100 == null || !grams.validity.valid || !(amount>0) ? '' : Math.round(per100*amount/10)/10;
    }
  }
  function choose(food) {
    selected = food; fields.name.value = food.name; portion();
    results.replaceChildren(); status.textContent = 'Review the serving and nutrition before logging.';
    find('[data-source]').textContent = food.source + ' · values scaled from 100 g';
  }
  grams.oninput = portion;
  fields.name.oninput = () => {
    selected = null;
    find('[data-source]').textContent = 'Enter nutrition for the portion you ate.';
  };
  function searchFood(query) {
    query = query.trim();
    if (query.length<2) {cancel(); status.textContent = 'Enter at least two letters.'; return;}
    run('Searching USDA foods…', async signal => {
      const data = await api('foods?q='+encodeURIComponent(query), signal);
      return () => {
        status.textContent = data.foods.length ? 'Choose the closest USDA food.' : 'No matching food. Try another name or enter the label values.';
        for (const food of data.foods) button(food.name, () => choose(food));
      };
    });
  }
  const query = find('[data-query]'), code = find('[data-code19]');
  function changed() { cancel(); results.replaceChildren(); status.textContent=''; }
  query.oninput = code.oninput = changed;
  find('[data-search]').onclick = () => searchFood(query.value);
  query.onkeydown = event => {if(event.key==='Enter') searchFood(query.value);};
  function lookup(value, signal) {
    if (!validBarcode201(value)) throw Error('Enter a valid barcode or scan the package.');
    return api('barcode/'+value, signal).catch(async error => {
      if (!error.staticHost) throw error;
      const response = await fetch('https://world.openfoodfacts.org/api/v2/product/'+value+'.json?fields=product_name,nutriments',{signal});
      const data = await response.json();
      if (!response.ok || data.status!==1) throw Error('Product not found. Try another barcode or enter the label values.');
      const n = data.product.nutriments || {}, per100g = {};
      for (const [key,source] of Object.entries({c:'energy-kcal',p:'proteins',f:'fiber',carb:'carbohydrates',fat:'fat'})) per100g[key]=n[source+'_100g']??null;
      return {name:data.product.product_name||value, id:value, source:'Open Food Facts', per100g};
    });
  }
  function readBarcode(file) {
    run(file?'Reading barcode…':'Looking up product…', async signal => {
      const value = file ? await decodeBarcode201(file) : code.value.trim();
      if(signal.aborted) throw Error();
      code.value=value;
      const product=await lookup(value,signal);
      return () => choose(product);
    });
  }
  find('[data-bar19]').onclick = () => readBarcode();
  code.onkeydown = event => {if(event.key==='Enter')readBarcode();};
  find('[data-camera19]').onclick = () => find('[data-bfile19]').click();
  find('[data-bfile19]').onchange = event => {const file=event.target.files[0];event.target.value='';if(file)readBarcode(file);};

  for (const input of dialog.querySelectorAll('[data-camera],[data-upload]')) input.onchange = () => {
    if (!input.files[0]) return;
    changed(); photo=input.files[0]; input.value='';
    if (previewURL) URL.revokeObjectURL(previewURL);
    const image=find('[data-photo]'); image.src=previewURL=URL.createObjectURL(photo);
    image.hidden=false; find('[data-identify]').disabled=false;
  };
  find('[data-identify]').onclick = () => run('Identifying the dish…', async signal => {
    const jpeg = await compactPhoto201(photo,900);
    const blob = await (await fetch(jpeg)).blob();
    const data = await api('recognize',signal,{method:'POST',body:blob});
    return () => {
      status.textContent='Possible dishes. Choose one to find its nutrition.';
      for (const dish of data.suggestions) button(dish,()=>{method('search');query.value=dish;searchFood(dish);});
      button('Search another food',()=>{method('search');query.focus();});
    };
  });
  fields.time.onchange=()=>{find('[data-custom]').hidden=fields.time.value!=='custom';fields.custom.required=fields.time.value==='custom';};
  const cleanup = () => {cancel();if(previewURL)URL.revokeObjectURL(previewURL);};
  find('[data-close17]').addEventListener('click',cleanup);
  form.onsubmit = async event => {
    event.preventDefault();
    if (form.dataset.busy) return;
    const nutrientValues = Object.fromEntries(Object.keys(nutrients).map(k=>[k,fields[k].value===''?null:fields[k].valueAsNumber]));
    const saveStatus=find('[data-save-status]');
    if (!Object.values(nutrientValues).some(v=>v!==null)) {saveStatus.textContent='Enter nutrition values first.';return;}
    if (selected && (!grams.value || !grams.validity.valid)) {grams.focus();return;}
    const id=uid(), destination=fields.week.value+'-'+fields.day.value, slot=fields.time.value;
    const food={id,name:fields.name.value.trim(),slot17:slot,portion:grams.value?grams.value+' g':'1 meal',
      time:slot==='custom'?fields.custom.value:fields.time.selectedOptions[0].textContent,...nutrientValues};
    if(!food.name){fields.name.focus();return;}
    if(selected)food.scannerSource={name:selected.source,id:selected.id,grams:grams.valueAsNumber};
    const replace=fields.replace.checked, library=fields.library.checked;
    form.dataset.busy='1'; form.querySelector('[type=submit]').disabled=true;
    find('[data-close17]').disabled=true; cancel();
    try {
      if(photo){await saveFoodPhoto201(id,photo);food.foodPhoto201=id;}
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
        if(food.foodPhoto201)await foodPhotoStore201('readwrite',store=>store.delete(id));
        throw Error('Unable to save this food on the device.');
      }
      cleanup();dialog.remove();render();
    } catch(error){saveStatus.textContent=error.message;}
    finally{delete form.dataset.busy;form.querySelector('[type=submit]').disabled=false;find('[data-close17]').disabled=false;}
  };
};
