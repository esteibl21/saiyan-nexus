// Estimated grams of carbohydrate and fat for the original V20 portions.
// Users can replace either estimate with values from their own label.
const menuMacros201={
 breakfastChoice:[[42,23],[61,7],[65,23],[32,18],[44,20],[58,11],[30,20]],
 lunchChoice:[[49,15],[48,24],[49,16],[44,26],[39,28],[49,23],[37,29],[49,23],[47,14],[42,20],[58,12],[38,23],[59,12],[39,25]],
 dinner:[[53,28],[47,24],[57,27],[56,28],[64,22],[90,28],[45,19],[68,22],[54,24],[58,26],[49,17],[48,27]],
 snack:[[29,2.5],[30,2],[51,1],[46,1],[33,2],[36,1.5],[33,1],[18,8],[23,1],[24,10],[16,10],[6,14],[6,14],[32,8],[6,2],[1,6],[24,3],[27,.4],[25,.3],[15,.8],[12,.5],[40,7],[36,17],[29,8],[1,10],[2,11],[35,7],[23,3],[20,12],[24,7],[19,9],[18,5],[15,10],[16,9],[15,10],[18,8],[19,6],[56,3],[67,7],[29,3],[0,0],[35,16],[52,7],[31,14],[51,10],[32,9],[24,22],[24,10],[41,10]]
};
const menuParts201={
 breakfastChoice:[
 'Eggs:3:eggs;White bread:2:slices;Butter:1:tsp;Banana:1:servings',
 'Original Cheerios:1.5:cups;Fairlife 2%:1:cups;Banana:1:servings',
 'White bread:2:slices;Peanut butter:2:tbsp;Banana:1:servings;Fairlife 2%:1:cups',
 'Eggs:2:eggs;Deli turkey:2:oz;Cheese:1:slices;White bread:2:slices',
 'French toast:2:slices;Eggs:2:eggs','Protein pancakes:1:servings;Strawberries:1:servings','Eggs:3:eggs;White bread:2:slices'],
 lunchChoice:[
 'White bread:2:slices;Deli turkey:3:oz;Cheese:1:oz;Apple:1:servings',
 'White bread:2:slices;Roast beef:3:oz;Provolone:1:oz;Chips:1:oz',
 'White bread:2:slices;Ham:3:oz;Cheese:1:oz;Apple:1:servings',
 'Lean beef:113.4:g;Flour tortillas:2:each;Cheese:1:oz','Taco shells:3:each;Lean beef:113.4:g;Cheese:1:oz','Lean beef:113.4:g;Flour tortillas:1:each;Cheese:1:oz',
 'Lean beef:141.75:g;Buns:1:each;Cheese:1:slices','White bread:2:slices;Peanut butter:2:tbsp;Fairlife 2%:1:cups',
 'Chicken breast:141.75:g;Potatoes:250:g;Oil:1:tsp','Flour tortillas:1:each;Chicken breast:113.4:g;Cheese:1:oz','Buns:1:each;Chicken breast:113.4:g;Apple:1:servings',
 'White bread:2:slices;Cheese:1:slices;Deli turkey:3:oz','Buns:1:each;Chicken breast:113.4:g;BBQ sauce:1:tbsp','Flour tortillas:1:each;Eggs:3:eggs;Cheese:1:oz'],
 dinner:[
 'Sirloin:6:oz;Hoagie rolls:1:each;Provolone:2:slices','Chicken breast:170.1:g;Flour tortillas:2:each;Cheese:1:oz','Sirloin:6:oz;Potatoes:250:g;Butter:3:tsp',
 'Lean beef:170.1:g;Flour tortillas:2:each;Cheese:1:oz','Chicken breast:170.1:g;Breadcrumbs:0.25:cups;Eggs:1:eggs;Potatoes:250:g;Oil:1:tsp','12-inch pizza:0.5:each',
 'Chicken breast:170.1:g;Taco shells:4:each;Cheese:1.5:oz','Lean beef:170.1:g;Buns:1:each;Cheese:1:slices;Potatoes:200:g','Lean beef:170.1:g;Potatoes:250:g;Butter:1:tsp',
 'Lean beef:170.1:g;Flour tortillas:2:each;Cheese:1:oz','Chicken breast:170.1:g;Potatoes:250:g;Oil:1:tsp','Lean beef:170.1:g;Taco shells:4:each;Cheese:1.5:oz']
};
const baseSlots201=trackerSlots;
trackerSlots=function(){
 return baseSlots201().map(slot=>{
  const key=slot[1],snack=['am','pm','extra'].includes(key),macros=menuMacros201[snack?'snack':key];
  const rows=slot[3].map((r,i)=>{
   if(S.blankFood13||r.length>5)return r;
   if(key==='shakeChoice'){
    const mixer=+(log().mixer??0),carbs=[7,37,27][i]+[6,1,0][mixer],fat=[4,12,5][i]+[4.5,3,0][mixer];
    return [...r,carbs,fat];
   }
   return macros?.[i]?[...r,...macros[i]]:r;
  });
  return [slot[0],key,slot[2],rows,slot[4]];
 });
};
function classicRecipes201(){
 const seen=new Set(),out=[];
 for(const slot of trackerSlots()){
  const key=slot[1],snack=['am','pm','extra'].includes(key);
  if(seen.has(snack?'snack':key)||S.blankFood13)continue;
  seen.add(snack?'snack':key);
  const count=snack?D.snacks.length:key==='shakeChoice'?3:menuParts201[key]?.length||0;
  slot[3].slice(0,count).forEach((r,i)=>{
   if(!r[2])return;
   const descriptor=menuParts201[key]?.[i];let parts;
   if(descriptor)parts=descriptor.split(';').map(text=>{const [name,n,unit]=text.split(':');return {name,amount:+n,unit}});
   else if(key==='shakeChoice'){
    const mixer=+(log().mixer??0);
    parts=[{name:'Whey protein',amount:1,unit:'scoops'}];
    if(mixer!==2)parts.push({name:mixers[mixer][0],amount:1,unit:'cups'});
    if(i)parts.push({name:'Banana',amount:i===1?1:.5,unit:'servings'});
    if(i===1)parts.push({name:'Peanut butter',amount:1,unit:'tbsp'});
    if(i===2)parts.push({name:'Raspberries',amount:.5,unit:'servings'});
   }else parts=snackParts201(i);
   out.push({id:'classic_'+key+i,slot:key,name:snack?D.snacks[i][0]:r[0],portion:r[1],c:r[2],p:r[3],f:r[4],carb:r[5],fat:r[6],parts201:parts});
  });
 }
 return out;
}
function snackParts201(i){
 const blends={
 22:'White bread:2:slices;Peanut butter:2:tbsp',23:'Banana:1:servings;Peanut butter:1:tbsp',24:'Eggs:2:eggs',25:'Deli turkey:2:oz;Cheese:1:oz',26:'Original Cheerios:1.5:cups;Fairlife 2%:1:cups',27:'Lactose-free yogurt:170:g;Mixed berries:0.5:cups',28:'Cheese:1:oz;Crackers:6:each',29:'Pretzels:1:oz;String cheese:1:sticks',30:'White bread:1:slices;Peanut butter:1:tbsp',31:'Strawberries:1:servings;Fairlife 2%:1:cups',37:'Original Cheerios:1.5:cups;Banana:1:servings',38:'PB Clif Bar:1:each;Banana:1:servings',39:'Pretzels:1:oz;Beef jerky:1:oz',41:'Original Cheerios:1.5:cups;Roasted peanuts:1:oz',42:'Wheat Chex:1:servings;String cheese:1:sticks',43:'Apple:1:servings;Almonds:1:oz',44:'PB crackers:1:packs;Banana:1:servings',45:'Original Cheerios:1.5:cups;Roasted peanuts:0.5:oz',46:'Bagged popcorn:3:cups;Roasted peanuts:1:oz',47:'Bagged popcorn:3:cups;Beef jerky:1:oz',48:'Trail mix:0.25:cups;Apple:1:servings'};
 if(blends[i])return blends[i].split(';').map(s=>{const [name,n,unit]=s.split(':');return {name,unit,amount:+n}});
 const [name,portion]=D.snacks[i];let amount=1,unit='servings';
 if(i===0)return [{name:'Original Cheerios',amount:1.5,unit:'cups'}];
 if(i===7){amount=3;unit='cups'}else if(i===10||i===13){amount=i===10?.25:.5;unit='cups'}else if(portion==='1 oz')unit='oz';
 return [{name,amount,unit}];
}
