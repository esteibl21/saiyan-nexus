/* USDA FoodData Central reference portions for meal ingredients. */
const foodPortions = (()=>{
  const data = [
    ["Sirloin|Sirloin steak|Steak",[2705832,"Beef, steak, sirloin, NS as to fat eaten",239,27.1,0.0,0.0,14.0,0.0,0.0,361.0,5.454,0.0],{}],
    ["Ribeye|Ribeye steak",[2705828,"Beef, steak, ribeye, NS as to fat eaten",260,25.0,0.0,0.0,17.7,0.0,0.0,362.0,7.703,0.0],{}],
    ["Tenderloin|Filet mignon",[2705841,"Beef, steak, tenderloin",196,30.5,0.0,0.0,8.25,0.0,0.0,366.0,3.27,0.0],{}],
    ["Flank steak",[2705827,"Beef, steak, flank",243,29.1,0.0,0.0,14.1,0.0,0.0,370.0,5.017,0.0],{}],
    ["Strip steak|New York strip",[2705835,"Beef, steak, strip, NS as to fat eaten",239,27.1,0.0,0.0,14.0,0.0,0.0,361.0,5.454,0.0],{}],
    ["T-bone steak",[2705838,"Beef, steak, T-bone, NS as to fat eaten",252,26.2,0.0,0.0,15.6,0.0,0.0,372.0,6.222,0.0],{}],
    ["Chuck steak",[2705825,"Beef, steak, chuck",225,26.0,0.0,0.21,13.4,0.0,0.0,380.0,5.647,0.0],{}],
    ["Potatoes|Baked potato",[2709383,"Potato, baked, NFS",93.0,1.95,1.5,21.4,0.1,0.0,1.69,181.0,0.026,0.0],{}],
    ["Mashed potatoes",[2709492,"Potato, mashed, NFS",114,2.15,1.2,17.6,4.07,0.0,2.13,210.0,2.146,0.0],{}],
    ["Butter",[2710155,"Butter, stick",743,0.85,0.0,0.06,82.2,0.0,0.58,524.0,45.6,0.0],{"tsp":4.73,"tbsp":14.2}],
    ["Eggs|Egg|Boiled egg",[2707154,"Egg, whole, boiled or poached",143,12.4,0.0,0.96,9.96,0.0,0.2,129.0,3.2,0.0],{"eggs":50,"each":50}],
    ["White bread|White toast",[2707598,"Bread, white",267,9.43,2.3,49.2,3.59,0.0,5.34,450.0,0.821,0.0],{"slices":28}],
    ["Whole wheat bread",[2707709,"Bread, whole wheat",254,12.3,6.0,43.1,3.55,0.0,4.41,430.0,0.732,0.0],{"slices":28}],
    ["Banana",[2709224,"Banana, raw",97.0,0.74,1.7,22.7,0.28,0.0,15.8,0.0,0.112,0.0],{"servings":118}],
    ["Chicken breast",[2705954,"Chicken breast, NS as to cooking method, skin not eaten",144,28.0,0.0,0.0,3.57,0.0,0.0,328.0,0.863,0.0],{}],
    ["Turkey|Turkey breast|Roast turkey",[2706105,"Turkey, light meat, skin not eaten",139,28.8,0.0,0.0,2.06,0.0,0.0,467.0,0.588,0.0],{}],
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
  ];
  const keys=['c','p','f','carb','fat','caffeine','sugar','sodium','satFat','alcohol'];
  const lookup=new Map(),cuts=[];
  for(const [names,row,units] of data){
    const name=names.split('|')[0];
    const source={id:row[0],name,basis:'g',source:'USDA FoodData Central · '+row[1],
      per100g:Object.fromEntries(keys.map((key,i)=>[key,row[i+2]])),units};
    for(const alias of [...names.split('|'),row[1]])lookup.set(alias.toLowerCase(),source);
    if(row[1].startsWith('Beef, steak,'))cuts.push(source);
  }
  function ingredient(part){
    if(part.source&&part.amount>0)return {source:part.source,amount:part.amount,unit:part.unit};
    const source=lookup.get(String(part.name).trim().toLowerCase());
    const factor={g:1,oz:28.349523125,lb:453.59237,...source?.units}[part.unit];
    if(!source||!factor||!(part.amount>0))return null;
    return {source,amount:part.amount*factor,unit:source.basis==='ml'?'ml':part.unit==='oz'?'oz':'g'};
  }
  function enrich(food,parts,count=1){
    const missing=keys.slice(5).filter(k=>food[k]==null);
    if(!missing.length)return food;
    let items=parts?.map(ingredient);
    if(!items?.length||items.some(x=>!x)){
      const portion=String(food.portion||'').match(/^(?:1 serving · )?(\d+(?:\.\d+)?)\s*(fl oz|ml|g|oz|cups?)\b/i);
      const single=portion&&ingredient({name:food.name,amount:Number(portion[1]),unit:portion[2].toLowerCase().replace(/^cup$/,'cups')});
      if(!single)return food;
      items=[single];count=1;
    }
    const result={...food,estimatedNutrients:[...(food.estimatedNutrients||[])]};
    for(const key of missing){
      if(items.some(x=>x.source.per100g?.[key]==null))continue;
      result[key]=Math.round(items.reduce((n,x)=>n+x.source.per100g[key]*x.amount/100,0)*count*100)/100;
      result.estimatedNutrients.push(key);
    }
    return result;
  }
  for(const [name,id,basis,amounts,units] of [
    ['Fairlife 2%',2278099,'ml',[50,5,0,3.33,1.88,null,3.33,52,1.04,null],{cups:240,ml:1}],
    ['Original Cheerios',1630512,'g',[357,10.71,10.7,71.43,7.14,null,3.57,500,1.79,null],{cups:28}]
  ])lookup.set(name.toLowerCase(),{name,id,basis,units,source:'USDA Branded Foods',per100g:Object.fromEntries(keys.map((k,i)=>[k,amounts[i]]))});
  return {ingredient,enrich,cuts,keys};
})();

const foodSearchNutrients={c:'Calories',p:'Protein',f:'Fiber',carb:'Carbs',fat:'Fat'};
function foodMacroSummary(values){
  return Object.entries(foodSearchNutrients).filter(([key])=>Number.isFinite(values?.[key]))
    .map(([key,label])=>Math.round(values[key]*10)/10+(key==='c'?' cal':' g '+label.toLowerCase())).join(' · ');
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
