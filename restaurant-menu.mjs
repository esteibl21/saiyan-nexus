import {drinkType,inDrinkCategory} from './drink-types.mjs';
import {restaurantFoods, beverages} from './menu-additions.mjs';
import {listings, groups, sources} from './restaurant-listings.mjs';
// USDA FoodData Central, SR Legacy (April 2018). Keys are FDC IDs. Nutrients are per 100 g.
export const items = {
  "170720": {"brand":"McDonald's","title":"Big Mac","per100g":{"fat":14.96,"carb":20.08,"c":257.0,"sugar":3.97,"p":11.82,"f":1.6,"sodium":460.0,"satFat":3.803},"servingGrams":219.0},
  "170721": {"brand":"McDonald's","title":"Medium fries","per100g":{"p":3.41,"f":3.9,"sodium":189.0,"satFat":2.271,"fat":15.47,"carb":42.58,"c":323.0,"sugar":0.21},"servingGrams":117.0},
  "173297": {"brand":"McDonald's","title":"Chicken McNuggets (6 pieces)","per100g":{"satFat":3.261,"p":15.79,"sodium":566.0,"fat":19.81,"carb":15.09,"c":302.0,"sugar":0.08},"servingGrams":95.0},
  "173307": {"brand":"McDonald's","title":"Egg McMuffin","per100g":{"f":1.1,"sodium":617.0,"satFat":3.592,"p":13.64,"fat":9.66,"carb":21.67,"c":228.0,"sugar":2.13},"servingGrams":126.0},
  "173298": {"brand":"McDonald's","title":"Hash brown","per100g":{"fat":16.3,"carb":28.56,"c":271.0,"sugar":0.54,"satFat":2.327,"sodium":580.0,"p":2.48,"f":2.8},"servingGrams":53.0},
  "170319": {"brand":"McDonald's","title":"Filet-O-Fish","per100g":{"c":282.0,"sugar":3.67,"fat":14.64,"carb":26.39,"p":11.26,"f":1.4,"sodium":434.0,"satFat":2.833},"servingGrams":134.0},
  "173305": {"brand":"McDonald's","title":"McChicken","per100g":{"f":1.3,"fat":13.21,"carb":27.97,"c":273.0,"sugar":3.57,"satFat":2.346,"sodium":624.0,"p":10.43},"servingGrams":131.0},
  "172066": {"brand":"McDonald's","title":"Double Quarter Pounder with cheese","per100g":{"fat":16.22,"carb":14.43,"c":262.0,"sugar":3.49,"satFat":6.473,"p":16.96,"f":1.0,"sodium":476.0},"servingGrams":280.0},
  "170727": {"brand":"Burger King","title":"Whopper without cheese","per100g":{"fat":12.84,"sugar":4.22,"p":10.74,"f":1.8,"sodium":313.0,"carb":18.55,"c":233.0,"satFat":4.25},"servingGrams":291.0},
  "170728": {"brand":"Burger King","title":"Whopper with cheese","per100g":{"p":11.19,"f":1.0,"sodium":453.0,"satFat":5.782,"fat":15.33,"sugar":4.11,"carb":16.7,"c":250.0},"servingGrams":316.0},
  "170327": {"brand":"Burger King","title":"Medium fries","per100g":{"f":2.9,"fat":12.48,"carb":38.7,"c":280.0,"sugar":0.51,"p":3.23,"sodium":279.0,"satFat":2.137},"servingGrams":117.0},
  "170771": {"brand":"Burger King","title":"Small onion rings","per100g":{"fat":25.23,"carb":43.58,"c":417.0,"sugar":5.43,"satFat":4.194,"sodium":776.0,"p":3.86,"f":2.7},"servingGrams":91.0},
  "170331": {"brand":"Burger King","title":"Original Chicken Sandwich","per100g":{"c":286.0,"sugar":3.02,"fat":14.69,"carb":26.22,"sodium":638.0,"p":12.14,"satFat":2.723,"f":2.4},"servingGrams":199.0},
  "170772": {"brand":"Wendy's","title":"Dave’s Single","per100g":{"p":13.69,"f":1.1,"sodium":473.0,"satFat":5.746,"fat":15.8,"carb":17.73,"c":268.0,"sugar":4.5},"servingGrams":215.0},
  "170726": {"brand":"Wendy's","title":"Small fries","per100g":{"p":3.73,"satFat":2.79,"f":4.0,"sodium":219.0,"fat":14.1,"carb":39.73,"c":301.0,"sugar":0.4},"servingGrams":113.0},
  "170784": {"brand":"Wendy's","title":"Double Stack with cheese","per100g":{"fat":16.6,"carb":15.35,"c":285.0,"sugar":3.87,"p":18.53,"sodium":477.0,"satFat":6.851},"servingGrams":146.0},
  "170326": {"brand":"Wendy's","title":"Small Frosty","per100g":{"carb":23.62,"c":132.0,"satFat":1.635,"fat":2.6,"f":3.3,"sodium":98.0,"p":3.49},"servingGrams":227.0},
  "170332": {"brand":"Taco Bell","title":"Crunchy beef taco with cheese and lettuce","per100g":{"p":8.86,"f":3.9,"sodium":397.0,"satFat":4.384,"fat":12.7,"carb":19.85,"c":229.0,"sugar":0.9},"servingGrams":69.0},
  "170333": {"brand":"Taco Bell","title":"Soft beef taco with cheese and lettuce","per100g":{"fat":9.75,"carb":20.23,"c":206.0,"sugar":1.57,"p":9.25,"f":2.9,"sodium":560.0,"satFat":4.155},"servingGrams":102.0},
  "170334": {"brand":"Taco Bell","title":"Chicken Burrito Supreme","per100g":{"fat":6.42,"carb":20.51,"c":179.0,"p":9.84,"f":2.4,"sodium":564.0,"satFat":2.352},"servingGrams":248.0},
  "170335": {"brand":"Taco Bell","title":"Steak Burrito Supreme","per100g":{"p":9.13,"f":2.4,"sodium":534.0,"satFat":2.674,"fat":7.27,"carb":20.32,"c":183.0},"servingGrams":248.0},
  "170336": {"brand":"Taco Bell","title":"Nachos","per100g":{"fat":21.5,"carb":34.91,"c":350.0,"sugar":2.17,"p":4.32,"f":3.2,"sodium":313.0,"satFat":2.173},"servingGrams":80.0},
  "170341": {"brand":"KFC","title":"Crispy chicken strip (1 piece)","per100g":{"fat":15.42,"carb":13.66,"c":274.0,"sugar":0.0,"p":20.25,"satFat":2.887,"f":1.4,"sodium":948.0},"servingGrams":47.0},
  "170339": {"brand":"KFC","title":"Biscuit","per100g":{"fat":17.05,"carb":43.55,"c":358.0,"sugar":4.04,"f":2.0,"sodium":1070.0,"satFat":11.916,"p":7.5},"servingGrams":49.0},
  "170340": {"brand":"KFC","title":"Coleslaw","per100g":{"p":0.91,"f":2.0,"sodium":189.0,"satFat":1.303,"fat":8.64,"carb":15.65,"c":144.0,"sugar":13.54},"servingGrams":112.0},
  "170338": {"brand":"Popeyes","title":"Spicy chicken strip (1 piece)","per100g":{"p":19.61,"f":1.2,"sodium":997.0,"satFat":4.743,"fat":11.2,"carb":18.52,"c":253.0,"sugar":0.0},"servingGrams":53.0},
  "172088": {"brand":"Popeyes","title":"Mild chicken strip (1 piece)","per100g":{"fat":13.01,"carb":19.31,"c":271.0,"sugar":0.0,"p":19.2,"f":0.8,"sodium":922.0,"satFat":5.442},"servingGrams":54.0},
  "172086": {"brand":"Popeyes","title":"Biscuit","per100g":{"f":3.8,"sodium":745.0,"p":6.0,"satFat":11.515,"sugar":3.46,"fat":23.71,"carb":40.95,"c":401.0},"servingGrams":60.0},
  "172087": {"brand":"Popeyes","title":"Coleslaw","per100g":{"p":0.98,"f":1.7,"sodium":218.0,"fat":11.18,"carb":14.12,"c":161.0,"sugar":10.83,"satFat":1.887},"servingGrams":120.0},
  "170790": {"brand":"Chick-fil-A","title":"Chicken sandwich","per100g":{"fat":11.19,"carb":20.89,"c":249.0,"sugar":3.64,"p":16.28,"f":1.4,"sodium":753.0,"satFat":2.123},"servingGrams":187.0},
  "170303": {"brand":"Chick-fil-A","title":"Chick-n-Strips (4 pieces)","per100g":{"p":21.4,"f":0.9,"sodium":577.0,"satFat":2.057,"fat":11.2,"carb":10.39,"c":228.0,"sugar":1.24},"servingGrams":201.0},
  "170304": {"brand":"Chick-fil-A","title":"Hash browns","per100g":{"fat":18.5,"carb":30.51,"c":301.0,"sugar":0.54,"p":3.0,"f":3.2,"sodium":454.0,"satFat":2.778},"servingGrams":77.0},
  "170307": {"brand":"Subway","title":"6-inch Club on white with lettuce and tomato","per100g":{"p":10.66,"f":1.4,"sodium":348.0,"satFat":0.57,"fat":2.42,"carb":20.36,"c":146.0,"sugar":3.19},"servingGrams":207.0},
  "170310": {"brand":"Subway","title":"6-inch steak & cheese on white with lettuce and tomato","per100g":{"p":12.29,"f":1.2,"sodium":444.0,"satFat":2.032,"fat":5.34,"carb":21.49,"c":183.0,"sugar":3.41},"servingGrams":201.0},
  "170316": {"brand":"Subway","title":"6-inch tuna on white with lettuce and tomato","per100g":{"p":12.33,"f":0.7,"sodium":329.0,"satFat":2.192,"fat":12.04,"carb":15.95,"c":221.0,"sugar":1.93},"servingGrams":237.0},
  "172052": {"brand":"Pizza Hut","title":"Pepperoni hand-tossed pizza (1 slice of a 14-inch pizza)","per100g":{"f":2.6,"fat":12.63,"carb":32.11,"c":291.0,"sugar":2.82,"p":12.23,"sodium":759.0,"satFat":5.404},"servingGrams":110.0},
  "173290": {"brand":"Pizza Hut","title":"Cheese hand-tossed pizza (1 slice of a 14-inch pizza)","per100g":{"satFat":4.819,"p":11.98,"f":2.4,"sodium":674.0,"sugar":3.13,"fat":10.42,"carb":33.42,"c":275.0},"servingGrams":105.0},
  "170789": {"brand":"Pizza Hut","title":"Parmesan garlic breadstick","per100g":{"p":12.2,"f":2.4,"sodium":539.0,"satFat":2.966,"fat":12.88,"carb":44.48,"c":343.0,"sugar":1.11},"servingGrams":43.0},
  "172044": {"brand":"Domino's","title":"Pepperoni hand-tossed pizza (1 slice of a 14-inch pizza)","per100g":{"p":11.25,"f":2.1,"sodium":611.0,"satFat":4.779,"fat":11.18,"carb":31.86,"c":273.0,"sugar":3.69},"servingGrams":113.0},
  "173282": {"brand":"Domino's","title":"Cheese hand-tossed pizza (1 slice of a 14-inch pizza)","per100g":{"fat":8.97,"carb":33.24,"sugar":4.02,"satFat":4.11,"sodium":523.0,"p":10.8,"f":2.2,"c":257.0},"servingGrams":108.0},
  "173285": {"brand":"Papa Johns","title":"Pepperoni original crust pizza (1 slice of a 14-inch pizza)","per100g":{"sugar":4.84,"fat":11.86,"p":11.97,"f":1.2,"sodium":671.0,"carb":30.04,"c":275.0,"satFat":4.908},"servingGrams":123.0},
  "173284": {"brand":"Papa Johns","title":"Cheese original crust pizza (1 slice of a 14-inch pizza)","per100g":{"p":11.53,"f":1.9,"sodium":578.0,"fat":9.25,"sugar":5.32,"satFat":3.871,"carb":32.74,"c":260.0},"servingGrams":117.0},
  "169008": {"brand":"Applebee's","title":"Double Crunch Shrimp","per100g":{"satFat":3.366,"sodium":838.0,"f":2.6,"p":12.31,"sugar":1.07,"fat":18.9,"carb":25.96,"c":323.0},"servingGrams":206.0},
  "169009": {"brand":"Applebee's","title":"French fries","per100g":{"fat":13.17,"carb":39.5,"c":290.0,"sugar":0.0,"f":3.9,"sodium":618.0,"p":3.31,"satFat":2.333},"servingGrams":164.0},
  "169020": {"brand":"Applebee's","title":"Coleslaw","per100g":{"fat":7.09,"carb":13.17,"c":120.0,"sugar":9.33,"p":0.79,"f":2.8,"sodium":178.0,"satFat":1.061},"servingGrams":76.0},
  "169841": {"brand":"Applebee's","title":"Chicken tenders platter","per100g":{"fat":16.24,"carb":17.98,"c":297.0,"sugar":0.36,"satFat":2.849,"p":19.62,"f":1.0,"sodium":740.0},"servingGrams":209.0},
  "167673": {"brand":"Denny's","title":"Top sirloin steak","per100g":{"fat":7.34,"carb":0.14,"c":182.0,"p":28.9,"sodium":349.0,"satFat":2.595},"servingGrams":107.0},
  "169025": {"brand":"Denny's","title":"Hash browns","per100g":{"p":2.49,"f":2.7,"sodium":468.0,"satFat":1.689,"fat":8.99,"carb":26.59,"c":197.0,"sugar":1.38},"servingGrams":124.0},
  "167672": {"brand":"Denny's","title":"French fries","per100g":{"satFat":2.534,"p":3.41,"sodium":44.0,"fat":14.13,"carb":35.2,"c":282.0,"sugar":0.85,"f":3.5},"servingGrams":165.0},
  "169845": {"brand":"Denny's","title":"Spaghetti and meatballs","per100g":{"p":7.84,"f":1.5,"sodium":351.0,"satFat":3.104,"fat":8.52,"carb":15.51,"c":170.0,"sugar":2.03},"servingGrams":565.0},
  "167670": {"brand":"Cracker Barrel","title":"Grilled sirloin steak","per100g":{"satFat":3.045,"p":31.52,"sodium":180.0,"fat":8.52,"carb":0.0,"c":203.0},"servingGrams":151.0},
  "167669": {"brand":"Cracker Barrel","title":"Steak fries","per100g":{"fat":13.18,"carb":30.87,"c":255.0,"sugar":0.86,"p":3.26,"f":3.5,"sodium":43.0,"satFat":2.369},"servingGrams":198.0},
  "169843": {"brand":"Cracker Barrel","title":"Coleslaw","per100g":{"fat":13.22,"carb":13.01,"c":175.0,"sugar":11.07,"p":0.89,"f":1.6,"sodium":110.0,"satFat":2.039},"servingGrams":167.0},
  "169849": {"brand":"Cracker Barrel","title":"Macaroni and cheese","per100g":{"p":6.49,"f":1.1,"sodium":375.0,"satFat":4.178,"fat":11.75,"carb":15.61,"c":194.0,"sugar":2.83},"servingGrams":175.0},
  "168085": {"brand":"Olive Garden","title":"Spaghetti with meat sauce","per100g":{"f":1.7,"sodium":209.0,"satFat":1.024,"p":5.8,"fat":3.28,"carb":17.19,"c":121.0,"sugar":1.67},"servingGrams":525.0},
  "169037": {"brand":"Olive Garden","title":"Cheese ravioli with marinara sauce","per100g":{"fat":5.61,"carb":19.64,"c":159.0,"sugar":4.85,"p":7.44,"f":1.1,"sodium":269.0,"satFat":2.531},"servingGrams":454.0},
  "169851": {"brand":"Olive Garden","title":"Lasagna Classico","per100g":{"p":11.28,"f":1.6,"sodium":450.0,"satFat":5.347,"fat":10.84,"carb":10.33,"c":184.0,"sugar":3.53},"servingGrams":422.0},
  "169858": {"brand":"Olive Garden","title":"Chicken Parmigiana without pasta","per100g":{"fat":11.23,"carb":12.28,"c":211.0,"sugar":2.68,"p":15.33,"f":0.9,"sodium":625.0,"satFat":2.113},"servingGrams":304.0},
  "169019": {"brand":"TGI Fridays","title":"Chicken fingers","per100g":{"p":18.68,"f":0.8,"sodium":787.0,"satFat":3.905,"fat":20.31,"carb":16.84,"c":325.0,"sugar":0.23},"servingGrams":225.0},
  "169833": {"brand":"TGI Fridays","title":"French fries","per100g":{"fat":14.82,"carb":36.9,"c":296.0,"sugar":0.0,"satFat":2.6,"p":3.74,"f":4.1,"sodium":409.0},"servingGrams":184.0},
  "169834": {"brand":"TGI Fridays","title":"Fried mozzarella","per100g":{"p":15.82,"f":2.2,"sodium":738.0,"satFat":7.172,"fat":18.76,"carb":25.33,"c":333.0,"sugar":1.45},"servingGrams":212.0},
};

// Each number is a count of the corresponding item’s listed serving.
const meals = [
  ['Big Mac and medium fries', [[170720,1],[170721,1]]],
  ['Egg McMuffin and hash brown', [[173307,1],[173298,1]]],
  ['6-piece McNuggets and medium fries', [[173297,1],[170721,1]]],
  ['Whopper with cheese and medium fries', [[170728,1],[170327,1]]],
  ['Dave’s Single and small fries', [[170772,1],[170726,1]]],
  ['Two crunchy beef tacos and nachos', [[170332,2],[170336,1]]],
  ['Three crispy strips, biscuit and coleslaw', [[170341,3],[170339,1],[170340,1]]],
  ['Three spicy strips, biscuit and coleslaw', [[170338,3],[172086,1],[172087,1]]],
  ['Two pepperoni slices and a breadstick', [[172052,2],[170789,1]]],
  ['Double Crunch Shrimp, fries and coleslaw', [[169008,1],[169009,1],[169020,1]]],
  ['Top sirloin and hash browns', [[167673,1],[169025,1]]],
  ['Grilled sirloin, steak fries and coleslaw', [[167670,1],[167669,1],[169843,1]]],
  ['Chicken fingers and fries', [[169019,1],[169833,1]]]
];
const source = 'USDA FoodData Central · U.S. SR Legacy (2018)';
const menu = Object.entries(items).map(([id,item]) => ({
  ...item, id:'fdc-'+id, name:item.brand+' · '+item.title, source, kind:'item'
}));
for (const [title,parts] of meals) {
  const brand = items[parts[0][0]].brand;
  const servingGrams = parts.reduce((sum,[id,count]) => sum+items[id].servingGrams*count,0);
  const per100g = {};
  for (const key of Object.keys(items[parts[0][0]].per100g)) {
    if (parts.every(([id]) => items[id].per100g[key] != null))
      per100g[key] = parts.reduce((sum,[id,count]) => sum+items[id].per100g[key]*items[id].servingGrams*count,0)/servingGrams;
  }
  menu.push({brand, title, servingGrams, per100g, kind:'meal', name:brand+' · '+title,
    id:'meal-'+parts.map(([id,count])=>id+'x'+count).join('-'), source,
    components:parts.map(([id,count])=>count+' × '+items[id].title).join(' + ')});
}
const nutrientKeys = ['c','p','f','carb','fat','sodium','sugar','satFat'];
const normalize = text => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
  .replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const categoryNames = new Map(), byBrand = new Map();
for (const [brand, rows] of Object.entries(listings)) {
  for (const [id,title,category,sourceId,unit,size,portion,...values] of rows) {
    const servingSize = size || 1;
    const nutrition = Object.fromEntries(nutrientKeys.map((key,i) =>
      [key, values[i] == null ? null : unit ? values[i]*100/servingSize : values[i]]));
    const source = sources[sourceId];
    const name = brand+' · '+title;
    const food = {id:brand+'-'+id, name, title, brand, category:groups[category], source, portionLabel:portion,
      kind:/\b(?:meal|combo|platter|basket|box meal)\b/i.test(title)?'meal':'item'};
    if (unit) {
      food.basis=unit;food[unit==='ml'?'servingMl':'servingGrams']=size;food.per100g=nutrition;
    } else { food.basis='serving';food.perServing=nutrition; }
    menu.push(food);
  }
}
menu.push(...restaurantFoods);
for (const food of menu) {
  food.category ||= food.kind==='meal'?'Meals':'Individual items';
  food.searchText = normalize(food.name+' '+(food.components || '')+' '+(food.portionLabel || ''));
  food.edition = food.source.match(/20\d{2}/)?.[0] || '';
  if (!categoryNames.has(food.brand)) categoryNames.set(food.brand,new Set());
  categoryNames.get(food.brand).add(food.category);
}
menu.sort((a,b)=>b.edition.localeCompare(a.edition)||a.brand.localeCompare(b.brand)||a.title.localeCompare(b.title));
for (const food of menu) {
  if (!byBrand.has(food.brand)) byBrand.set(food.brand,[]);
  byBrand.get(food.brand).push(food);
}
export const restaurants=[...byBrand.keys()].sort((a,b)=>a.localeCompare(b));
export function categories(restaurant) {
  const names = restaurant ? categoryNames.get(restaurant) || [] : new Set(menu.map(food=>food.category));
  return [...names].sort((a,b)=>a.localeCompare(b));
}
export function searchMenu(query, restaurant = '', kind = '', category = '', limit = Infinity) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const matches=[];
  for (const food of restaurant ? byBrand.get(restaurant) || [] : menu) {
    if (kind && food.kind!==kind || category && food.category!==category) continue;
    if (terms.every(term=>food.searchText.includes(term))) {
      matches.push(food);
      if (matches.length>=limit) break;
    }
  }
  return matches;
}

const drinkCategories=/beverages?|drinks?|coffee|espresso|tea bar|cocktails?|margaritas?|beers?|wines?|mules|spirits|smoothies|^waters$/i;
const drinkItems=menu.filter(food=>drinkCategories.test(food.category));
export function searchDrinks(query,limit=40) {
  const terms=normalize(query).split(/\s+/).filter(Boolean);
  const matches=[];
  for(const food of [...beverages,...drinkItems]){
    const name=food.searchText||normalize(food.name);
    if(terms.every(term=>name.includes(term)))matches.push(food);
    if(matches.length>=limit)break;
  }
  return matches;
}

export function browseDrinks(category,rules){
  const reference=beverages.filter(f=>inDrinkCategory(drinkType(f.name,rules),category)).slice(0,12);
  const brands=new Map();
  for(const food of drinkItems){
    if(!inDrinkCategory(drinkType(food.title,rules),category))continue;
    if(!brands.has(food.brand))brands.set(food.brand,[]);
    brands.get(food.brand).push(food);
  }
  // Represent multiple restaurants before filling the list with sizes from one menu.
  const menus=[...brands.values()].sort((a,b)=>b.length-a.length);
  for(const rows of menus)rows.sort((a,b)=>a.title.length-b.title.length);
  const picks=[];
  for(let i=0;menus.length;i++){
    for(let j=0;j<menus.length;){
      const rows=menus[j];
      picks.push(rows[i]);
      if(i+1===rows.length)menus.splice(j,1);
      else j++;
    }
  }
  return [...reference,...picks];
}
