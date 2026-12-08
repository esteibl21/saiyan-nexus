// U.S. USDA branded label values per 100 mL, in foodPortions.keys order.
// Caffeine references are mg per listed can. See meal-art/product-sources.md.
const productLibrary=(()=>{
  const rows=[
    [1594697,"049000057768","Coca-Cola Original",["Coca-Cola","Coke","Coca-Cola Classic","Coca-Cola Original Taste","Coca-Cola Cola"],"Soda","coke",355,34,[39.0,0.0,null,10.99,0.0,null,10.99,13.0,null,null]],
    [2211896,"049000052381","Coca-Cola Zero Sugar",["Coke Zero","Coke Zero Sugar","Coca-Cola Zero Zero Calorie Cola"],"Soda","",355,34,[0.0,0.0,null,0.0,0.0,null,null,7.0,null,null]],
    [1627627,"049000038118","Caffeine Free Coca-Cola",["Caffeine Free Coke","Coca-Cola Caffeine Free Cola"],"Soda","",355,0,[39.0,0.0,null,10.99,0.0,null,10.99,13.0,null,null]],
    [1627595,"049000005479","Diet Coke",["Diet Coke Diet Cola"],"Soda","",355,46,[0.0,0.0,null,0.0,0.0,null,null,11.0,null,null]],
    [1619868,"012000163678","Pepsi",["Pepsi Cola","Pepsi Cola"],"Soda","pepsi",355,38,[45.0,0.0,null,11.27,0.0,null,11.27,8.0,null,null]],
    [1594066,"012000008313","Diet Pepsi",["Diet Pepsi Diet Cola"],"Soda","",355,35,[0.0,0.0,null,0.0,0.0,null,0.0,10.0,null,null]],
    [2493778,"012000033131","Pepsi Zero Sugar",["Pepsi Zero Sugar Cola"],"Soda","",355,38,[0.0,0.0,null,0.0,0.0,null,0.0,11.0,null,null]],
    [1598039,"012000043192","Mountain Dew",["Mtn Dew","Mtn Dew Soda"],"Soda","",355,54,[48.0,0.0,null,12.96,0.0,null,12.96,17.0,null,null]],
    [1627716,"012000014352","Diet Mountain Dew",["Diet Mtn Dew","Mountain Dew Diet Soda"],"Soda","mountain-dew",355,54,[0.0,0.0,null,0.0,0.0,null,0.0,11.0,null,null]],
    [2551370,"0012000223082","Mountain Dew Zero Sugar",["Mtn Dew Zero Sugar","Mtn Dew Zero Sugar Soda"],"Soda","",355,68,[0.0,0.0,null,0.0,0.0,null,0.0,14.0,null,null]],
    [2109351,"078000809879","Dr Pepper",["Dr Pepper Soda"],"Soda","dr-pepper",355,41,[42.0,0.0,null,11.27,0.0,null,11.27,15.0,null,null]],
    [2109683,"078000020977","Diet Dr Pepper",["Dr Pepper Diet Soda"],"Soda","",355,41,[0.0,0.0,null,0.0,0.0,null,null,15.0,null,null]],
    [2211636,"049000061512","Sprite",["Sprite Lemon-Lime Soda"],"Soda","sprite",355,0,[39.0,0.0,null,10.7,0.0,null,10.7,18.0,null,null]],
    [2111008,"078000019544","7UP",["7Up Soda"],"Soda","",355,0,[39.0,0.0,null,9.86,0.0,null,9.86,11.0,null,null]],
    [2566584,"0049000075472","Fanta Orange",["Fanta Orange Soda"],"Soda","fanta-orange",355,0,[45.0,0.0,null,11.83,0.0,null,11.83,25.0,null,null]],
    [2091942,"07806207","A&W Root Beer",["A&W Root Beer"],"Soda","",355,0,[3.0,0.0,null,0.85,0.0,null,0.56,23.0,null,null]],
    [2111430,"078000011142","Canada Dry Ginger Ale",["Canada Dry Ginger Ale"],"Soda","",355,0,[3.0,0.0,null,0.56,0.0,null,0.56,32.0,null,null]],
    [1947911,"07827404","Sunkist Orange",["Sunkist Orange Soda"],"Soda","",355,19,[48.0,0.0,null,12.39,0.0,null,12.11,20.0,null,null]],
    [2465551,"611269426724","Red Bull Original",["Red Bull","Red Bull Energy Drink"],"Energy drink","red-bull",250,80,[44.0,0.0,null,11.6,0.0,null,10.8,42.0,null,null]],
    [2578054,"0611269432695","Red Bull Sugarfree",["Sugar Free Red Bull","Red Bull Sugarfree Energy Drink"],"Energy drink","",250,80,[2.0,0.4,null,1.2,0.0,null,0.0,42.0,null,null]],
    [2568239,"0070847037569","Monster Energy Original",["Monster Original","Monster Energy Green Energy Drink"],"Energy drink","",473,160,[49.0,0.0,null,12.26,0.0,null,11.42,78.0,null,null]],
    [1459170,"00818094000017","Rockstar Original Energy",["Rockstar Rockstar Energy Drink 16 Fluid Ounce Aluminum Can"],"Energy drink","",473,160,[54.0,0.0,null,13.33,0.0,33.0,12.92,15.0,null,null]],
    [2592321,"0889392000559","Celsius Sparkling Orange",["Celsius Sparkling Orange Energy Drink"],"Energy drink","",355,200,[3.0,0.0,null,0.0,0.0,null,null,1.0,null,null]],
    [2592320,"0889392000320","Celsius Sparkling Wild Berry",["Celsius Sparkling Wild Berry Energy Drink"],"Energy drink","",355,200,[3.0,0.0,null,0.0,0.0,null,null,1.0,null,null]],
    [2578027,"0610764863638","Bang Blue Razz",["Bang Blue Razz Energy Drink"],"Energy drink","",473,300,[0.0,0.0,0.0,0.0,0.0,null,0.0,8.0,0.0,null]],
    [2415585,"610764863683","Bang Sour Heads",["Bang Sour Heads Energy Drink"],"Energy drink","",473,300,[0.0,0.0,0.0,0.0,0.0,null,0.0,8.0,0.0,null]],
    [2630506,"0810030516842","Alani Nu Kiwi Guava",["Alani Nu Kiwi Guava Energy Drink, Kiwi; Guawa"],"Energy drink","",355,200,[3.0,0.0,null,1.13,0.0,null,0.0,56.0,null,null]],
    [2554138,"810030513711","Alani Nu Berry Pop",["Alani Nu Berry Pop Energy Drink"],"Energy drink","",355,200,[3.0,0.0,null,0.83,0.0,null,0.0,47.0,null,null]],
    [2593035,"810030514145","Alani Nu Tropsicle",["Alani Nu Tropsicle Energy Drink"],"Energy drink","",355,200,[3.0,0.0,null,0.83,0.0,null,0.0,47.0,null,null]],
    [2604544,"0842595121650","C4 Performance Fruit Punch",["C4 Fruit Punch Performance Energy Drink"],"Energy drink","",473,200,[0.0,0.0,null,0.0,0.0,null,0.0,27.0,null,null]],
    [2604541,"0842595109368","C4 Performance Orange Slice",["C4 Orange Slice Performance Energy Drink"],"Energy drink","",473,200,[0.0,0.0,null,0.0,0.0,null,0.0,0.0,null,null]],
    [2364512,"815154020039","NOS Original",["Nos High Performance Energy Drink"],"Energy drink","",473,160,[45.0,0.0,null,11.27,0.0,null,11.27,87.0,null,null]]
  ];
  const normalize=text=>String(text||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const byId=new Map(),byName=new Map(),byCode=new Map(),drinks=[];
  for(const [id,barcode,name,aliases,category,photo,ml,caffeine,values] of rows){
    const keys=['c','p','f','carb','fat','caffeine','sugar','sodium','satFat','alcohol'];
    const per100g=Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
    const estimatedNutrients=[];
    for(const [key,value] of Object.entries({caffeine:caffeine*100/ml,alcohol:0,...(per100g.carb===0?{sugar:0}:{}),...(category==='Soda'?{f:0}:{}),...(per100g.fat===0?{satFat:0}:{})})){
      if(per100g[key]==null){per100g[key]=value;estimatedNutrients.push(key);}
    }
    const drink={id,barcode,name,category,per100g,estimatedNutrients,basis:'ml',group:'drink',servingMl:ml,
      source:'USDA Branded Foods · U.S. beverage reference',photo,aliases};
    drinks.push(drink);byId.set(String(id),drink);byCode.set(barcode.padStart(14,'0'),drink);
    for(const alias of [name,...aliases])byName.set(normalize(alias),drink);
  }
  function match(food){
    return byId.get(String(food.scannerSource?.id??food.id))||byCode.get(String(food.barcode||'').padStart(14,'0'))||byName.get(normalize(food.name));
  }
  function search(query){
    const q=normalize(query);
    return q?drinks.filter(d=>[d.name,d.category,...d.aliases].some(text=>normalize(text).includes(q))):[];
  }
  const menuPhotos={
    'mcdonalds big mac':'big-mac','mcdonalds world famous fries':'mcd-fries','mcdonalds mcchicken':'mcchicken',
    'mcdonalds cheeseburger':'mcd-cheeseburger','mcdonalds filet o fish':'filet-o-fish','mcdonalds egg mcmuffin':'egg-mcmuffin',
    'mcdonalds quarter pounder with cheese':'quarter-pounder','chick fil a chicken sandwich':'cfa-sandwich',
    'chick fil a chick fil a chicken sandwich':'cfa-sandwich','chick fil a chick fil a nuggets':'cfa-nuggets'
  };
  function picture(food){
    if(typeof food.imageUrl==='string'&&/^https:\/\/images\.openfoodfacts\.org\//.test(food.imageUrl))return food.imageUrl;
    const title=normalize(food.name).replace(/ [0-9]+ ct /,' ');
    const slug=match(food)?.photo||menuPhotos[title];
    return slug?'meal-art/product-'+slug+'.webp':null;
  }
  return {match,search,picture};
})();
