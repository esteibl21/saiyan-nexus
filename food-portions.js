/* USDA FoodData Central reference portions for meal ingredients. */
const foodPortions = (()=>{
  const data = [
    ["Sirloin|Sirloin steak|Steak",[2705832,"Beef, steak, sirloin, NS as to fat eaten",239,27.1,0.0,0.0,14.0,0.0,0.0,361.0,5.454,0.0],{}],
    ["Ribeye|Ribeye steak",[2705828,"Beef, steak, ribeye, NS as to fat eaten",260,25.0,0.0,0.0,17.7,0.0,0.0,362.0,7.703,0.0],{}],
    ["Filet mignon|Filet|Tenderloin|Beef tenderloin",[2705841,"Beef, steak, tenderloin",196,30.5,0.0,0.0,8.25,0.0,0.0,366.0,3.27,0.0],{}],
    ["Flank steak",[2705827,"Beef, steak, flank",243,29.1,0.0,0.0,14.1,0.0,0.0,370.0,5.017,0.0],{}],
    ["New York strip|NY strip|Strip steak|NY strip steak|New York strip steak",[2705835,"Beef, steak, strip, NS as to fat eaten",239,27.1,0.0,0.0,14.0,0.0,0.0,361.0,5.454,0.0],{}],
    ["T-bone steak|T-bone|T bone",[2705838,"Beef, steak, T-bone, NS as to fat eaten",252,26.2,0.0,0.0,15.6,0.0,0.0,372.0,6.222,0.0],{}],
    ["Chuck steak",[2705825,"Beef, steak, chuck",225,26.0,0.0,0.21,13.4,0.0,0.0,380.0,5.647,0.0],{}],
    ["Potatoes|Baked potato",[2709383,"Potato, baked, NFS",93.0,1.95,1.5,21.4,0.1,0.0,1.69,181.0,0.026,0.0],{}],
    ["Mashed potatoes",[2709492,"Potato, mashed, NFS",114,2.15,1.2,17.6,4.07,0.0,2.13,210.0,2.146,0.0],{}],
    ["Butter",[2710155,"Butter, stick",743,0.85,0.0,0.06,82.2,0.0,0.58,524.0,45.6,0.0],{"tsp":4.73,"tbsp":14.2}],
    ["Eggs|Egg|Boiled egg",[2707154,"Egg, whole, boiled or poached",143,12.4,0.0,0.96,9.96,0.0,0.2,129.0,3.2,0.0],{"eggs":50,"each":50,"servings":100}],
    ["White bread|White toast",[2707598,"Bread, white",267,9.43,2.3,49.2,3.59,0.0,5.34,450.0,0.821,0.0],{"slices":28}],
    ["Whole wheat bread|Whole grain toast",[2707709,"Bread, whole wheat",254,12.3,6.0,43.1,3.55,0.0,4.41,430.0,0.732,0.0],{"slices":28,"servings":56}],
    ["Banana",[2709224,"Banana, raw",97.0,0.74,1.7,22.7,0.28,0.0,15.8,0.0,0.112,0.0],{"servings":118}],
    ["Chicken breast",[2705954,"Chicken breast, NS as to cooking method, skin not eaten",144,28.0,0.0,0.0,3.57,0.0,0.0,328.0,0.863,0.0],{}],
    ["Turkey breast|Turkey|Roast turkey",[2706105,"Turkey, light meat, skin not eaten",139,28.8,0.0,0.0,2.06,0.0,0.0,467.0,0.588,0.0],{}],
    ["Ground beef",[2705854,"Beef, ground",261,25.6,0.0,0.0,16.8,0.0,0.0,381.0,6.455,0.0],{}],
    ["Cheese|Cheddar",[2705709,"Cheese, Cheddar",409,23.3,0.0,2.44,34.0,0.0,0.33,654.0,19.2,0.0],{"slices":21}],
    ["Provolone",[2705733,"Cheese, Provolone",357,23.4,0.0,2.45,28.1,0.0,0.56,601.0,16.2,0.0],{"slices":28}],
    ["Peanut butter",[2707537,"Peanut butter",598,22.2,5.0,22.3,51.4,0.0,10.49,426.0,10.325,0.0],{"tbsp":16}],
    ["Apple",[2709215,"Apple, raw",61.0,0.17,2.1,14.8,0.15,0.0,12.08,0.0,0.028,0.0],{"servings":182}],
    ["Brown rice",[2708414,"Rice, brown, cooked, no added fat",123,2.43,1.0,25.8,1.11,0.0,0.22,201.0,0.199,0.0],{"cups cooked":195}],
    ["Quinoa",[2708400,"Quinoa, no added fat",120,4.38,2.8,21.2,1.91,0.0,0.87,163.0,0.23,0.0],{"cups cooked":185}],
    ["Salmon",[2706286,"Fish, salmon, baked or broiled",274,25.4,0.0,0.01,18.4,0.0,0.01,294.0,4.279,0.0],{}],
    ["Broccoli",[2709645,"Broccoli, fresh, cooked, no added fat",41.0,2.67,2.5,6.51,0.35,0.0,1.45,158.0,0.041,0.0],{}],
    ["Chickpeas",[2707416,"Chickpeas, from dried, no added fat",163,8.81,7.6,27.3,2.58,0.0,4.77,238.0,0.267,0.0],{}],
    ["Lentils",[2707423,"Lentils, NFS",166,8.38,7.3,18.7,6.86,0.0,1.67,218.0,0.919,0.0],{}],
    ["Oil|Vegetable oil",[2710180,"Vegetable oil, NFS",900,0.0,0.0,0.0,100,0.0,0.0,0.0,13.366,0.0],{"tsp":4.5,"tbsp":13.6}],
    ["Olive oil",[2710186,"Olive oil",900,0.0,0.0,0.0,100,0.0,0.0,2.0,15.52,0.0],{"tsp":4.5,"tbsp":13.5}],
    ["Flour tortillas|Whole grain wrap",[2707824,"Tortilla, flour",306,8.2,3.5,49.4,7.99,0.0,3.71,700.0,2.924,0.0],{"each":49}],
    ["Coffee|Black coffee|Brewed coffee",[2710375,"Coffee, brewed",1.0,0.12,0.0,0.0,0.02,40.0,0.0,2.0,0.002,0.0],{"fl oz":30.0,"ml":1.01442068105529,"cups":240.0}],
    ["Tea|Black tea",[2710488,"Tea, hot, leaf, black",1.0,0.0,0.0,0.3,0.0,20.0,0.0,3.0,0.002,0.0],{"fl oz":30.0,"ml":1.01442068105529,"cups":240.0}],
    ["Beer",[2710616,"Beer",43.0,0.46,0.0,3.55,0.0,0.0,0.0,4.0,0.0,3.9],{"fl oz":30.0,"ml":1.01442068105529,"cups":240.0}],
    ["Red wine",[2710688,"Wine, red",85.0,0.07,0.0,2.61,0.0,0.0,0.62,4.0,0.0,10.6],{"fl oz":30.0,"ml":1.01442068105529,"cups":240.0}],
    ["Cola",[2710541,"Soft drink, cola",42.0,0.0,0.0,10.4,0.25,9.0,9.94,3.0,0.0,0.0],{"fl oz":31.0,"ml":1.048234703757133,"cups":248.0}],
    ["Milk|Whole milk",[2705385,"Milk, whole",61.0,3.27,0.0,4.63,3.2,0.0,4.81,38.0,1.86,0.0],{"fl oz":30.5,"ml":1.0313276924062114,"cups":244.0}],
    ["2% milk",[2705386,"Milk, reduced fat (2%)",50.0,3.36,0.0,4.9,1.9,0.0,4.89,39.0,1.11,0.0],{"fl oz":30.5,"ml":1.0313276924062114,"cups":244.0}],
    ["Porterhouse|Porterhouse steak",[172115,"Beef, short loin, porterhouse steak, separable lean and fat, trimmed to 1/8\" fat, all grades, cooked, grilled",276.0,25.4,0.0,0.0,18.57,0.0,0.0,64.0,7.481,0.0],{}],
    ["Chicken thigh",[2706028,"Chicken thigh, NS as to cooking method, skin not eaten",193,24.1,0.0,0.0,10.7,0.0,0.0,335.0,2.777,0.0],{}],
    ["Chicken drumstick",[2706001,"Chicken drumstick, NS as to cooking method, skin not eaten",172,27.7,0.0,0.0,6.76,0.0,0.0,403.0,1.573,0.0],{}],
    ["Turkey dark meat",[2706111,"Turkey, dark meat, roasted, skin not eaten",167,26.9,0.0,0.0,5.98,0.0,0.0,458.0,1.792,0.0],{}],
    ["Boiled potatoes",[2709385,"Potato, boiled, NFS",126,1.87,1.4,20.4,4.25,0.0,1.62,166.0,1.113,0.0],{}],
    ["Baked sweet potato|Sweet potato",[2709699,"Sweet potato, baked, no added fat",82.0,1.64,3.1,18.0,0.39,0.0,6.29,154.0,0.019,0.0],{}],
    ["White rice",[2708408,"Rice, white, cooked, no added fat",129,2.67,0.4,28.0,0.28,0.0,0.05,245.0,0.077,0.0],{"cups cooked":158}],
    ["Cod",[2706241,"Fish, cod, baked or broiled",126,19.0,0.0,0.01,5.04,0.0,0.01,351.0,1.292,0.0],{}],
    ["Tilapia",[2706319,"Fish, tilapia, baked or broiled",160,25.0,0.0,0.01,6.65,0.0,0.01,280.0,1.913,0.0],{}],
    ["90% lean ground beef|Lean beef",[171793,"Beef, ground, 90% lean meat / 10% fat, patty, cooked, pan-broiled",204.0,25.21,0.0,0.0,10.68,0.0,0.0,75.0,4.189,0.0],{}],
    ["85% lean ground beef",[174033,"Beef, ground, 85% lean meat / 15% fat, patty, cooked, pan-broiled",232.0,24.62,0.0,0.0,14.02,0.0,0.0,79.0,5.331,0.0],{}],
    ["Firm tofu|Tofu",[172448,"Tofu, firm, prepared with calcium sulfate and magnesium chloride (nigari)",78.0,9.04,0.9,2.85,4.17,0.0,0.6,12.0,0.793,0.0],{}],
    ["Black beans",[2707361,"Black beans, from dried, no added fat",131,8.81,8.6,23.6,0.54,0.0,0.32,232.0,0.138,0.0],{}],
    ["Tuna",[2706311,"Fish, tuna, canned",85.0,19.0,0.0,0.08,0.94,0.0,0.0,219.0,0.224,0.0],{}],
    ["Deli turkey",[2706215,"Turkey, prepackaged or deli, luncheon meat",106,14.8,0.0,2.2,3.77,0.0,0.91,810.0,0.906,0.0],{}],
    ["Ham",[2706206,"Ham, prepackaged or deli, luncheon meat",101,16.7,0.0,0.27,3.73,0.0,0.0,890.0,1.12,0.0],{}],
    ["Roast beef",[174570,"Roast beef, deli style, prepackaged, sliced",115.0,18.62,0.0,0.64,3.69,0.0,0.29,853.0,1.318,0.0],{}],
    ["Chips|Potato chips",[2709422,"Potato chips, plain",532,6.39,3.1,53.8,34.0,0.0,0.33,527.0,3.4,0.0],{}],
    ["BBQ sauce",[2709750,"Barbecue sauce",172,0.82,0.9,40.8,0.63,0.0,33.24,1027.0,0.045,0.0],{"tbsp":17}],
    ["Buns",[2707657,"Roll, white, hamburger bun",267,9.43,2.3,49.2,3.59,0.0,5.34,450.0,0.821,0.0],{"each":43}],
    ["Taco shells",[2707826,"Taco shell, corn",476,6.41,6.7,63.5,21.8,0.0,1.5,324.0,7.105,0.0],{"each":13}],
    ["Breadcrumbs",[174928,"Bread, crumbs, dry, grated, plain",395.0,13.35,4.5,71.98,5.3,0.0,6.2,732.0,1.203,0.0],{"cups":108}],
    ["French toast",[2708331,"French toast, NFS",273,10.4,1.2,32.3,11.4,0.0,10.08,302.0,3.252,0.0],{"slices":65}],
    ["Strawberries",[2709283,"Strawberries, raw",36.0,0.64,1.8,7.96,0.22,0.0,4.86,0.0,0.0,0.0],{"servings":152}],
    ["Blueberries",[2709275,"Blueberries, raw",64.0,0.7,2.4,14.6,0.31,0.0,9.36,0.0,0.028,0.0],{"servings":148}],
    ["Raspberries",[2709281,"Raspberries, raw",57.0,1.01,6.5,12.9,0.19,0.0,2.68,0.0,0.019,0.0],{"servings":123}],
    ["Orange",[2709171,"Orange, raw",50.0,0.92,2.2,11.8,0.14,0.0,8.96,4.0,0.015,0.0],{"servings":131}],
    ["Rolled oats|Oats",[173904,"Cereals, oats, regular and quick, not fortified, dry",379.0,13.15,10.1,67.7,6.52,0.0,0.99,6.0,1.11,0.0],{"servings":40}],
    ["Greek yogurt",[170894,"Yogurt, Greek, plain, nonfat (Includes foods for USDA's Food Distribution Program)",59.0,10.19,0.0,3.6,0.39,0.0,3.24,36.0,0.117,0.0],{"servings":170}],
    ["Cottage cheese",[2705756,"Cheese, cottage, low fat",82.0,11.0,0.0,4.31,2.3,0.0,4.1,321.0,1.26,0.0],{"servings":210}],
    ["Soy milk",[2705405,"Soy milk, unsweetened",38.0,3.55,0.0,1.29,2.12,0.0,0.56,34.0,0.314,0.0],{"cups":243}],
    ["Roasted peanuts",[2707517,"Peanuts, dry roasted, salted",587,24.4,8.4,21.3,49.7,0.0,4.9,410.0,7.723,0.0],{}],
    ["Beef jerky",[2705860,"Beef jerky",410,33.2,1.8,11.0,25.6,0.0,9.0,1785.0,10.85,0.0],{}],
    ["Whey protein",[173180,"Beverages, Protein powder whey based",352.0,78.13,3.1,6.25,1.56,0.0,0.0,156.0,0.781,0.0],{"scoops":30}],
    ["Plant protein",[173181,"Beverages, Protein powder soy based",388.0,55.56,6.7,28.89,5.56,0.0,22.22,733.0,1.111,0.0],{"scoops":30}],
  ];
  const keys=['c','p','f','carb','fat','caffeine','sugar','sodium','satFat','alcohol'];
  const lookup=new Map(),byId=new Map();
  for(const [names,row,units] of data){
    const name=names.split('|')[0];
    const source={id:row[0],name,basis:'g',source:'USDA FoodData Central · '+row[1],
      per100g:Object.fromEntries(keys.map((key,i)=>[key,row[i+2]])),units};
    for(const alias of [...names.split('|'),row[1]])lookup.set(alias.toLowerCase(),source);
    byId.set(source.id,source);
  }
  const groups=[
    ['Steak cut (cooked weight)',['Sirloin','Ribeye','New York strip','Filet mignon','T-bone steak','Porterhouse','Flank steak','Chuck steak']],
    ['Ground beef (cooked weight)',['Ground beef','90% lean ground beef','85% lean ground beef']],
    ['Poultry cut (cooked weight)',['Chicken breast','Chicken thigh','Chicken drumstick','Turkey breast','Turkey dark meat']],
    ['Potato preparation',['Potatoes','Boiled potatoes','Mashed potatoes','Baked sweet potato']],
    ['Cooked grain',['Brown rice','White rice','Quinoa']],
    ['Fish (baked or broiled)',['Salmon','Cod','Tilapia']],
    ['Bread',['White bread','Whole wheat bread']],
    ['Cheese',['Cheese','Provolone']],
    ['Milk',['Milk','2% milk']]
  ].map(([label,names])=>({label,foods:names.map(name=>lookup.get(name.toLowerCase()))}));
  function groupFor(source){
    return groups.find(group=>group.foods.some(food=>String(food.id)===String(source?.id)));
  }
  function search(query){
    const term=query.toLowerCase().trim();
    if(!term)return [];
    return [...new Set([...lookup].filter(([alias])=>alias.includes(term)).map(([,food])=>food))];
  }
  function completeSource(source){
    const ref=productLibrary.match(source);
    if(!ref||(source.basis||'g')!==ref.basis)return source;
    const per100g={...source.per100g},estimated=new Set(source.estimatedNutrients||[]);
    for(const key of keys){
      if(per100g[key]==null && ref.per100g[key]!=null){per100g[key]=ref.per100g[key];estimated.add(key);}
    }
    return {...source,group:ref.group,per100g,abv:source.abv??ref.abv,estimatedNutrients:[...estimated]};
  }
  function ingredient(part){
    if(part.source&&part.amount>0)return {source:completeSource(part.source),amount:part.amount,unit:part.unit};
    const source=lookup.get(String(part.name).trim().toLowerCase())||productLibrary.match(part);
    const factor={g:1,oz:28.349523125,lb:453.59237,...(source?.basis==='ml'?{ml:1,'fl oz':29.5735295625,servings:source.servingMl}:{servings:source?.servingGrams}),...source?.units}[part.unit];
    if(!source||!factor||!(part.amount>0))return null;
    return {source,amount:part.amount*factor,unit:source.basis==='ml'?'ml':part.unit==='oz'?'oz':'g'};
  }
  function enrich(food,parts,count=1){
    const tracked=productLibrary.match(food)?keys:keys.slice(5);
    const missing=tracked.filter(k=>food[k]==null || (parts?.length && food.partialNutrients?.includes(k)));
    if(!missing.length)return food;
    const ref=productLibrary.match(food)||byId.get(Number(food.scannerSource?.id));
    const amount=ref?.basis==='ml'?food.scannerSource?.ml:food.scannerSource?.grams;
    let items=ref && amount>0 ? [{source:ref,amount}] : parts?.map(ingredient)||[];
    if(!items.some(Boolean)){
      const portion=String(food.portionPerServing||food.portion||'').match(/^(?:1 (?:serving|package) · )?(\d+(?:\.\d+)?)\s*(?:US\s+)?(fl oz|ml|g|oz|cups?)\b/i);
      const single=portion&&ingredient({name:food.name,amount:Number(portion[1]),unit:portion[2].toLowerCase().replace(/^cup$/,'cups')});
      if(!single)return food;
      items=[single];
    }
    const result={...food,estimatedNutrients:[...(food.estimatedNutrients||[])],partialNutrients:[...(food.partialNutrients||[])]};
    for(const key of missing){
      const values=items.map(item=>{
        if(!item)return null;
        const serving=item.source.basis==='serving';
        const value=(serving?item.source.perServing:item.source.per100g)?.[key];
        return value==null?null:value*item.amount/(serving?1:100);
      });
      const known=values.filter(Number.isFinite);
      if(!known.length)continue;
      const incomplete=known.length<values.length||items.some(item=>item?.source.partialNutrients?.includes(key));
      if(food[key]!=null && incomplete)continue;
      result.partialNutrients=result.partialNutrients.filter(k=>k!==key);
      result[key]=Math.round(known.reduce((sum,value)=>sum+value,0)*count*100)/100;
      if(!result.estimatedNutrients.includes(key))result.estimatedNutrients.push(key);
      if(incomplete)result.partialNutrients.push(key);
    }
    return result;
  }
  for(const [name,id,basis,amounts,units] of [
    ['Fairlife 2%',2278099,'ml',[50,5,0,3.33,1.88,null,3.33,52,1.04,null],{cups:240,ml:1}],
    ['Original Cheerios',1630512,'g',[357,10.71,10.7,71.43,7.14,null,3.57,500,1.79,null],{cups:28}]
  ])lookup.set(name.toLowerCase(),{name,id,basis,units,source:'USDA Branded Foods',per100g:Object.fromEntries(keys.map((k,i)=>[k,amounts[i]]))});
  return {ingredient,completeSource,enrich,groupFor,groups,search,keys,canonicalName:source=>byId.get(Number(source.id))?.name||source.name};
})();

const foodSearchNutrients={c:'Calories',p:'Protein',f:'Fiber',carb:'Carbs',fat:'Fat'};
function foodMacroSummary(values){
  return Object.entries(foodSearchNutrients).filter(([key])=>Number.isFinite(values?.[key]))
    .map(([key,label])=>(values.partialNutrients?.includes(key)?'≥ ':'')+Math.round(values[key]*10)/10+(key==='c'?' cal':' g '+label.toLowerCase())).join(' · ');
}
function nutrientFilter(onChange){
  const box=document.createElement('details'),title=document.createElement('summary'),inputs={};
  box.className='food-needs';title.textContent='Search by nutrition';box.append(title);
  const hint=document.createElement('small');hint.textContent='Minimum per portion. Combine any amounts.';box.append(hint);
  const fields=document.createElement('div');fields.className='food-needs-fields';box.append(fields);
  for(const [key,name] of Object.entries(foodSearchNutrients)){
    const label=document.createElement('label'),input=document.createElement('input');
    label.textContent=name+(key==='c'?' (kcal)':' (g)');input.type='number';input.min=0;input.step='any';input.placeholder='Any';
    input.oninput=onChange;inputs[key]=input;label.append(input);fields.append(label);
  }
  const values=()=>Object.fromEntries(Object.entries(inputs).filter(([,i])=>i.valueAsNumber>0).map(([k,i])=>[k,i.valueAsNumber]));
  return {box,values,matches:food=>Object.entries(values()).every(([k,min])=>Number.isFinite(food?.[k])&&food[k]>=min)};
}
