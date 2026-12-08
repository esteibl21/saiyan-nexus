let rulesPromise;
export function drinkRules(){
  return rulesPromise??=fetch(new URL('./drink-types.json',import.meta.url)).then(async response=>{
    if(!response.ok)throw Error('Drink categories could not be loaded.');
    return (await response.json()).map(([type,pattern])=>[type,new RegExp(pattern,'i')]);
  }).catch(error=>{rulesPromise=undefined;throw error;});
}

export function drinkType(name,rules){
  // Preparation notes describe ingredients and must never determine the drink type.
  const identity=String(name||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
    .split(/\b(?:made with|prepared with|prepared from|with)\s+/i)[0].trim();
  return rules.find(([,pattern])=>pattern.test(identity))?.[0]||'';
}
export function inDrinkCategory(type,category){
  return type===category||(category==='coffee'&&type==='latte')||(category==='tea'&&type==='iced tea');
}
