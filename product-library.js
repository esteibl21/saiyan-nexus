// U.S. USDA branded label values per 100 mL, in foodPortions.keys order.
// Caffeine references are mg per listed can. See meal-art/product-sources.md.
const productLibrary=(()=>{
  const rows=[
    [1594697,"049000057768","Coca-Cola Original",["Coca-Cola","Coke","Coca-Cola Classic","Coca-Cola Original Taste","Coca-Cola Cola"],"Soda","coke",355,34,[39.0,0.0,null,10.99,0.0,null,10.99,13.0,null,null]],
    [2211896,"049000052381","Coca-Cola Zero Sugar",["Coke Zero","Coke Zero Sugar","Coca-Cola Zero Zero Calorie Cola"],"Soda","coca-cola-zero-sugar",355,34,[0.0,0.0,null,0.0,0.0,null,null,7.0,null,null]],
    [1627627,"049000038118","Caffeine Free Coca-Cola",["Caffeine Free Coke","Coca-Cola Caffeine Free Cola"],"Soda","caffeine-free-coca-cola",355,0,[39.0,0.0,null,10.99,0.0,null,10.99,13.0,null,null]],
    [1627595,"049000005479","Diet Coke",["Diet Coke Diet Cola"],"Soda","diet-coke",355,46,[0.0,0.0,null,0.0,0.0,null,null,11.0,null,null]],
    [1619868,"012000163678","Pepsi",["Pepsi Cola","Pepsi Cola"],"Soda","pepsi",355,38,[45.0,0.0,null,11.27,0.0,null,11.27,8.0,null,null]],
    [1594066,"012000008313","Diet Pepsi",["Diet Pepsi Diet Cola"],"Soda","diet-pepsi",355,35,[0.0,0.0,null,0.0,0.0,null,0.0,10.0,null,null]],
    [2493778,"012000033131","Pepsi Zero Sugar",["Pepsi Zero Sugar Cola"],"Soda","",355,38,[0.0,0.0,null,0.0,0.0,null,0.0,11.0,null,null]],
    [1598039,"012000043192","Mountain Dew",["Mtn Dew","Mtn Dew Soda"],"Soda","mountain-dew-original",355,54,[48.0,0.0,null,12.96,0.0,null,12.96,17.0,null,null]],
    [1627716,"012000014352","Diet Mountain Dew",["Diet Mtn Dew","Mountain Dew Diet Soda"],"Soda","mountain-dew",355,54,[0.0,0.0,null,0.0,0.0,null,0.0,11.0,null,null]],
    [2551370,"0012000223082","Mountain Dew Zero Sugar",["Mtn Dew Zero Sugar","Mtn Dew Zero Sugar Soda"],"Soda","",355,68,[0.0,0.0,null,0.0,0.0,null,0.0,14.0,null,null]],
    [2109351,"078000809879","Dr Pepper",["Dr Pepper Soda"],"Soda","dr-pepper",355,41,[42.0,0.0,null,11.27,0.0,null,11.27,15.0,null,null]],
    [2109683,"078000020977","Diet Dr Pepper",["Dr Pepper Diet Soda"],"Soda","diet-dr-pepper",355,41,[0.0,0.0,null,0.0,0.0,null,null,15.0,null,null]],
    [2211636,"049000061512","Sprite",["Sprite Lemon-Lime Soda"],"Soda","sprite",355,0,[39.0,0.0,null,10.7,0.0,null,10.7,18.0,null,null]],
    [2111008,"078000019544","7UP",["7Up Soda"],"Soda","7up",355,0,[39.0,0.0,null,9.86,0.0,null,9.86,11.0,null,null]],
    [2566584,"0049000075472","Fanta Orange",["Fanta Orange Soda"],"Soda","fanta-orange",355,0,[45.0,0.0,null,11.83,0.0,null,11.83,25.0,null,null]],
    [2091942,"07806207","A&W Root Beer",["A&W Root Beer"],"Soda","aw-root-beer",355,0,[3.0,0.0,null,0.85,0.0,null,0.56,23.0,null,null]],
    [2111430,"078000011142","Canada Dry Ginger Ale",["Canada Dry Ginger Ale"],"Soda","canada-dry-ginger-ale",355,0,[3.0,0.0,null,0.56,0.0,null,0.56,32.0,null,null]],
    [1947911,"07827404","Sunkist Orange",["Sunkist Orange Soda"],"Soda","sunkist-orange",355,19,[48.0,0.0,null,12.39,0.0,null,12.11,20.0,null,null]],
    [2465551,"611269426724","Red Bull Original",["Red Bull","Red Bull Energy Drink"],"Energy drink","red-bull",250,80,[44.0,0.0,null,11.6,0.0,null,10.8,42.0,null,null]],
    [2578054,"0611269432695","Red Bull Sugarfree",["Sugar Free Red Bull","Red Bull Sugarfree Energy Drink"],"Energy drink","red-bull-sugarfree",250,80,[2.0,0.4,null,1.2,0.0,null,0.0,42.0,null,null]],
    [2568239,"0070847037569","Monster Energy Original",["Monster Original","Monster Energy Green Energy Drink"],"Energy drink","monster-energy-original",473,160,[49.0,0.0,null,12.26,0.0,null,11.42,78.0,null,null]],
    [1459170,"00818094000017","Rockstar Original Energy",["Rockstar Rockstar Energy Drink 16 Fluid Ounce Aluminum Can"],"Energy drink","rockstar-original-energy",473,160,[54.0,0.0,null,13.33,0.0,33.0,12.92,15.0,null,null]],
    [2592321,"0889392000559","Celsius Sparkling Orange",["Celsius Sparkling Orange Energy Drink"],"Energy drink","celsius-sparkling-orange",355,200,[3.0,0.0,null,0.0,0.0,null,null,1.0,null,null]],
    [2592320,"0889392000320","Celsius Sparkling Wild Berry",["Celsius Sparkling Wild Berry Energy Drink"],"Energy drink","celsius-sparkling-wild-berry",355,200,[3.0,0.0,null,0.0,0.0,null,null,1.0,null,null]],
    [2578027,"0610764863638","Bang Blue Razz",["Bang Blue Razz Energy Drink"],"Energy drink","bang-blue-razz",473,300,[0.0,0.0,0.0,0.0,0.0,null,0.0,8.0,0.0,null]],
    [2415585,"610764863683","Bang Sour Heads",["Bang Sour Heads Energy Drink"],"Energy drink","bang-sour-heads",473,300,[0.0,0.0,0.0,0.0,0.0,null,0.0,8.0,0.0,null]],
    [2630506,"0810030516842","Alani Nu Kiwi Guava",["Alani Nu Kiwi Guava Energy Drink, Kiwi; Guawa"],"Energy drink","alani-nu-kiwi-guava",355,200,[3.0,0.0,null,1.13,0.0,null,0.0,56.0,null,null]],
    [2554138,"810030513711","Alani Nu Berry Pop",["Alani Nu Berry Pop Energy Drink"],"Energy drink","alani-nu-berry-pop",355,200,[3.0,0.0,null,0.83,0.0,null,0.0,47.0,null,null]],
    [2593035,"810030514145","Alani Nu Tropsicle",["Alani Nu Tropsicle Energy Drink"],"Energy drink","",355,200,[3.0,0.0,null,0.83,0.0,null,0.0,47.0,null,null]],
    [2604544,"0842595121650","C4 Performance Fruit Punch",["C4 Fruit Punch Performance Energy Drink"],"Energy drink","",473,200,[0.0,0.0,null,0.0,0.0,null,0.0,27.0,null,null]],
    [2604541,"0842595109368","C4 Performance Orange Slice",["C4 Orange Slice Performance Energy Drink"],"Energy drink","c4-performance-orange-slice",473,200,[0.0,0.0,null,0.0,0.0,null,0.0,0.0,null,null]],
    [2364512,"815154020039","NOS Original",["Nos High Performance Energy Drink"],"Energy drink","",473,160,[45.0,0.0,null,11.27,0.0,null,11.27,87.0,null,null]]
  ];
  const normalize=text=>String(text||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  // Packaged label rows: USDA ID, GTIN, label, catalog name, category, group, photo, unit, serving and nutrients per 100 g/mL.
  const packaged=[
    [2560351,"0013000005890","Heinz Sweet Relish","Heinz Sweet Relish","Sauces & condiments","condiment","heinz-sweet-relish","g",15.0,[67.0,0.0,0.0,20.0,0.0,null,20.0,400.0,0.0,null]],
    [707042,"01307401","Heinz Tomato Ketchup","Heinz Tomato Ketchup","Sauces & condiments","condiment","heinz-tomato-ketchup","g",17.0,[118.0,0.0,0.0,29.41,0.0,null,23.53,941.0,0.0,null]],
    [2560342,"0013000001434","Heinz Medium Chipotle Tomato Ketchup","Heinz Medium Chipotle Tomato Ketchup","Sauces & condiments","condiment","heinz-medium-chipotle-tomato-ketchup","g",17.0,[118.0,0.0,0.0,29.41,0.0,null,23.53,1000.0,0.0,null]],
    [2560343,"0013000001441","Heinz Extra Hot Habanero Tomato Ketchup","Heinz Extra Hot Habanero Tomato Ketchup","Sauces & condiments","condiment","heinz-extra-hot-habanero-tomato-ketchup","g",17.0,[118.0,0.0,0.0,29.41,0.0,null,23.53,1000.0,0.0,null]],
    [2120213,"041500983035","French’s Classic Yellow Mustard","French'S Classic Yellow Mustard","Sauces & condiments","condiment","french-s-classic-yellow-mustard","g",7.0,[0.0,0.0,0.0,0.0,0.0,null,0.0,1143.0,0.0,null]],
    [2543510,"048001354500","Hellmann’s Real Mayonnaise","Hellmann'S Real Mayonnaise","Sauces & condiments","condiment","hellmann-s-real-mayonnaise","g",14.0,[714.0,0.0,null,0.0,78.57,null,null,679.0,10.71,null]],
    [2566516,"0048001354722","Hellmann’s Light Mayonnaise","Hellmann'S Light Mayonnaise","Sauces & condiments","condiment","hellmann-s-light-mayonnaise","g",15.0,[233.0,0.0,null,6.67,23.33,null,6.67,733.0,3.33,null]],
    [2673887,"013409517420","Sweet Baby Ray’s Sweet & Smoky Barbecue Sauce","Sweet Baby Ray'S Sweet & Smoky Barbecue Sauce","Sauces & condiments","condiment","","g",32.0,[47.0,3.12,3.1,12.5,0.0,null,3.12,1094.0,0.0,null]],
    [2673891,"013409515983","Sweet Baby Ray’s Hawaiian Style Barbecue Sauce","Sweet Baby Ray'S Hawaiian Style Barbecue Sauce","Sauces & condiments","condiment","sweet-baby-ray-s-hawaiian-style-barbecue-sauce","g",32.0,[188.0,0.0,0.0,50.0,0.0,null,46.88,781.0,0.0,null]],
    [2036670,"013409515976","Sweet Baby Ray’s Sweet Golden Mustard Barbecue Sauce","Sweet Baby Ray'S Sweet Golden Mustard Barbecue Sauce","Sauces & condiments","condiment","sweet-baby-ray-s-sweet-golden-mustard-barbecue-sauce","g",32.0,[188.0,3.12,3.1,43.75,1.56,null,40.62,1000.0,0.0,null]],
    [2085627,"071100212266","Hidden Valley Original Ranch","Hidden Valley The Original Ranch","Sauces & condiments","condiment","hidden-valley-original-ranch","ml",30.0,[467.0,3.33,0.0,6.67,46.67,null,3.33,867.0,8.33,null]],
    [1910678,"071100212181","Hidden Valley Sriracha Ranch","Hidden Valley Ranch Dressing, Sriracha","Sauces & condiments","condiment","hidden-valley-sriracha-ranch","ml",30.0,[367.0,0.0,0.0,6.67,36.67,null,6.67,1067.0,5.0,null]],
    [2085161,"041390002946","Kikkoman Soy Sauce","Kikkoman Soy Sauce","Sauces & condiments","condiment","kikkoman-soy-sauce","ml",15.0,[100.0,13.33,null,6.67,0.0,null,6.67,5933.0,null,null]],
    [2162376,"041390014598","Kikkoman Spicy Miso Teriyaki Sauce","Kikkoman Spicy Miso Teriyaki Sauce","Sauces & condiments","condiment","","ml",15.0,[200.0,6.67,6.7,46.67,0.0,null,46.67,3267.0,null,null]],
    [2039340,"041500899268","Frank’s RedHot Buffalo Wings Sauce","Frank'S Redhot Buffalo Wings Sauce","Sauces & condiments","condiment","frank-s-redhot-buffalo-wings-sauce","ml",15.0,[0.0,0.0,0.0,0.0,0.0,null,0.0,3067.0,0.0,null]],
    [2621729,"041500011974","Frank’s RedHot Nashville Hot Wings Sauce","Frank'S Redhot Nashville Hot Wings Sauce","Sauces & condiments","condiment","frank-s-redhot-nashville-hot-wings-sauce","ml",15.0,[200.0,0.0,0.0,26.67,10.0,null,13.33,2267.0,0.0,null]],
    [2129478,"011210001459","Tabasco Pepper Sauce","Tabasco Pepper Sauce","Sauces & condiments","condiment","tabasco-pepper-sauce","ml",5.0,[0.0,0.0,null,0.0,0.0,null,null,900.0,0.0,null]],
    [2095617,"011210001725","Tabasco Chipotle Pepper Sauce","Tabasco Chipotle Pepper Sauce","Sauces & condiments","condiment","tabasco-chipotle-pepper-sauce","ml",5.0,[0.0,0.0,null,20.0,0.0,null,0.0,2400.0,null,null]],
    [2543807,"041565273478","Pace Mild Chunky Salsa","Pace Mild Chunky Salsa","Sauces & condiments","condiment","pace-mild-chunky-salsa","ml",30.0,[33.0,0.0,3.3,10.0,0.0,null,3.33,767.0,0.0,null]],
    [2601470,"041565141708","Pace Medium Chunky Salsa","Pace Medium Chunky Salsa","Sauces & condiments","condiment","pace-medium-chunky-salsa","ml",30.0,[33.0,0.0,3.3,10.0,0.0,null,3.33,767.0,0.0,null]],
    [2559847,"00070200790063","Chick-fil-A Polynesian Sauce","Chick-Fil-A Polynesian Sauce","Sauces & condiments","condiment","chick-fil-a-polynesian-sauce","g",36.0,[389.0,0.0,0.0,47.22,22.22,null,44.44,750.0,2.78,null]],
    [2561375,"0021000046935","Taco Bell Hot Sauce","Taco Bell Taco Bell Hot Sauce, 7.5 Oz","Sauces & condiments","condiment","taco-bell-hot-sauce","g",5.0,[0.0,0.0,null,0.0,0.0,null,null,700.0,null,null]],
    [2036662,"024463062801","Huy Fong Sriracha Hot Chili Sauce","Huy Fong Foods, Inc. Sriracha Hot Chili Sauce","Sauces & condiments","condiment","huy-fong-sriracha-hot-chili-sauce","g",5.0,[100.0,0.0,null,20.0,0.0,null,20.0,1600.0,null,null]],
    [2211586,"054400015249","Grey Poupon Mild & Creamy Dijon Mustard","Grey Poupon Mild & Creamy Dijon Mustard","Sauces & condiments","condiment","grey-poupon-mild-creamy-dijon-mustard","g",5.0,[0.0,0.0,null,20.0,0.0,null,0.0,1200.0,null,null]],
    [1625209,"025000000218","Simply Lemonade","Simply Lemonade Simply Lemonade, Lemon Juice","Lemonade","drink","simply-lemonade","ml",340.0,[47.0,0.0,null,12.65,0.0,null,11.76,6.0,null,null]],
    [2563233,"0031200000583","Ocean Spray Cran-Grape","Ocean Spray Cran-Grape Juice Drink, Grape Cranberry","Juice","drink","ocean-spray-cran-grape","ml",295.0,[44.0,0.0,null,11.53,0.0,null,10.85,22.0,null,null]],
    [2563280,"0031200202970","Ocean Spray Cran-Apple","Ocean Spray Cran-Apple Juice Drink, Cranberry Apple","Juice","drink","ocean-spray-cran-apple","ml",240.0,[42.0,0.0,null,11.25,0.0,null,10.83,19.0,null,null]],
    [2674083,"014800316568","Mott’s 100% Apple Juice","Mott'S 100% Apple Juice","Juice","drink","mott-s-100-apple-juice","ml",240.0,[50.0,0.0,null,12.08,0.0,null,10.42,6.0,null,null]],
    [2501498,"048500008188","Tropicana No Pulp Orange Juice with Calcium & Vitamin D","Tropicana No Pulp Orange Juice With Calcium & Vitamin D","Juice","drink","tropicana-no-pulp-orange-juice-with-calcium-vitamin-d","ml",240.0,[46.0,0.83,null,10.83,0.0,null,9.17,0.0,null,null]],
    [2705310,"00051000003362","V8 Original 100% Vegetable Juice","V8 V8 Original 100% Vegetable Juice, 46 fl oz Can","Juice","drink","v8-original","ml",240.0,[19.0,0.83,0.4,3.73,0.0,null,2.9,266.0,0.0,null]],
    [1927055,"076183323564","Snapple Peach Tea","Snapple Peach Tea","Iced tea","drink","snapple-peach-tea","ml",355.0,[34.0,0.0,null,8.45,0.0,null,8.45,3.0,null,null]],
    [540033,"076183003749","Snapple Lemon Tea","Snapple Beverage Corp. Lemon Tea","Iced tea","drink","snapple-lemon-tea","ml",473.0,[32.0,0.0,null,7.82,0.0,null,7.61,2.0,null,null]],
    [2171986,"635985100331","White Claw Mango","White Claw Mango Hard Seltzer Spiked Sparkling Water","Hard seltzer","alcohol","white-claw-mango","ml",355.0,[28.0,0.0,null,0.56,0.0,null,0.56,6.0,null,null]],
    [2127272,"072890000316","Heineken Original","Heineken Premium Large Beer","Beer","alcohol","heineken-original","ml",355.0,[40.0,0.56,null,3.1,0.0,null,null,null,null,null]]
  ];
  const keys=['c','p','f','carb','fat','caffeine','sugar','sodium','satFat','alcohol'];
  const byId=new Map(),byName=new Map(),byCode=new Map(),products=[];
  function index(product){
    products.push(product);byId.set(String(product.id),product);
    if(product.barcode)byCode.set(product.barcode.padStart(14,'0'),product);
    for(const alias of [product.name,...product.aliases])byName.set(normalize(alias),product);
  }
  for(const [id,barcode,name,aliases,category,photo,ml,caffeine,values] of rows){
    const per100g=Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
    const estimatedNutrients=[];
    for(const [key,value] of Object.entries({caffeine:caffeine*100/ml,alcohol:0,...(per100g.carb===0?{sugar:0}:{}),...(category==='Soda'?{f:0}:{}),...(per100g.fat===0?{satFat:0}:{})})){
      if(per100g[key]==null){per100g[key]=value;estimatedNutrients.push(key);}
    }
    const drink={id,barcode,name,category,per100g,estimatedNutrients,basis:'ml',group:'drink',servingMl:ml,
      source:'USDA Branded Foods · U.S. beverage reference',photo,aliases};
    index(drink);
  }
  // U.S. label variants in the shipped USDA branded catalog. The standard
  // Cool Blue and peanut butter bar have no caffeinated or alcoholic ingredients.
  // Regular Mtn Dew lists 54 mg caffeine per 12 fl oz can.
  for(const [id,barcode,name,alias,category,basis,size,values] of [
    [1458977,'00052000324815','Gatorade Thirst Quencher Cool Blue Sports Drink 20 Fluid Ounce Plastic Bottle','Gatorade Thirst Quencher Cool Blue','Sports drink','ml',600,[23,0,0,5.98,0,0,5.68,44,0,0]],
    [2507688,'722252120083','Clif Bar · Crunchy Peanut Butter Energy Bar','Clif Bar Crunchy Peanut Butter Energy Bars','Energy bar','g',68,[382,16.18,7.4,58.82,11.76,0,25,338,1.47,0]],
    [1457705,'00012000000850','Mtn Dew Soda 12 Fluid Ounce Can','Mtn Dew Soda 12 Fluid Ounce Aluminum Can','Soda','ml',360,[47,0,0,12.78,0,54*100/360,12.78,17,0,0]]
  ]){
    index({id,barcode,name,aliases:[alias],category,basis,group:basis==='ml'?'drink':'food',
      [basis==='ml'?'servingMl':'servingGrams']:size,source:'USDA Branded Foods · FDC '+id,
      estimatedNutrients:['caffeine','alcohol'],per100g:Object.fromEntries(keys.map((k,i)=>[k,values[i]]))});
  }
  const packageAbv={'White Claw Mango':5,'Heineken Original':5};
  const spoons={5:'1 tsp',15:'1 tbsp',30:'2 tbsp'};
  for(const [id,barcode,name,alias,category,group,photo,basis,size,values] of packaged){
    const per100g=Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
    const abv=packageAbv[name];
    if(abv!=null)per100g.alcohol=abv*.789;
    const portionLabel=group==='condiment'&&basis==='ml'?spoons[size]:undefined;
    index({id,barcode,name,aliases:[alias],category,group,photo,basis,per100g,portionLabel,abv,
      [basis==='ml'?'servingMl':'servingGrams']:size,source:'USDA Branded Foods · FDC '+id});
  }
  index({id:'grey-goose-original',name:'Grey Goose Vodka',aliases:['Grey Goose Original Vodka'],category:'Vodka',group:'alcohol',
    photo:'grey-goose-vodka',basis:'ml',servingMl:44,abv:40,source:'Grey Goose · original vodka label, 1.5 fl oz (44 mL)',
    per100g:{c:98*100/44,p:0,carb:0,fat:0,satFat:0,alcohol:40*.789}});

  function match(food){
    const barcode=food.barcode||food.scannerSource?.barcode;
    const exact=barcode&&byCode.get(String(barcode).padStart(14,'0'));
    if(exact)return exact;
    return byId.get(String(food.scannerSource?.id??food.id))||byName.get(normalize(food.name));
  }
  function search(query,drinksOnly=false){
    const q=normalize(query);
    return q?products.filter(d=>(!drinksOnly||d.group==='drink'||d.group==='alcohol')&&[d.name,d.category,...d.aliases].some(text=>normalize(text).includes(q))):[];
  }
  const menuPhotos={
    'mcdonalds big mac':'big-mac','mcdonalds world famous fries':'mcd-fries','mcdonalds mcchicken':'mcchicken',
    'mcdonalds cheeseburger':'mcd-cheeseburger','mcdonalds filet o fish':'filet-o-fish','mcdonalds egg mcmuffin':'egg-mcmuffin',
    'mcdonalds quarter pounder with cheese':'quarter-pounder','chick fil a chicken sandwich':'cfa-sandwich',
    'chick fil a chick fil a chicken sandwich':'cfa-sandwich','chick fil a chick fil a nuggets':'cfa-nuggets',
    "chick fil a chick fil a chicken biscuit":"cfa-chick-fil-a-chicken-biscuit",
    "chick fil a chick fil a deluxe sandwich":"cfa-chick-fil-a-deluxe-sandwich",
    "chick fil a chick fil a diet lemonade":"cfa-chick-fil-a-diet-lemonade",
    "chick fil a chick fil a lemonade":"cfa-chick-fil-a-lemonade",
    "chick fil a chick fil a waffle potato fries":"cfa-chick-fil-a-waffle-potato-fries",
    "chick fil a chocolate chunk cookie":"cfa-chocolate-chunk-cookie",
    "chick fil a chocolate milkshake":"cfa-chocolate-milkshake",
    "chick fil a cobb salad":"cfa-cobb-salad",
    "chick fil a frosted lemonade":"cfa-frosted-lemonade",
    "chick fil a fruit cup":"cfa-fruit-cup",
    "chick fil a grilled chicken sandwich":"cfa-grilled-chicken-sandwich",
    "chick fil a grilled nuggets":"cfa-grilled-nuggets",
    "chick fil a mac cheese":"cfa-mac-cheese",
    "chick fil a simply orange":"cfa-simply-orange",
    "chick fil a spicy chicken sandwich":"cfa-spicy-chicken-sandwich",
    "culvers 4 buffalo chicken tenders":"culvers-buffalo-chicken-tenders-4pc",
    "culvers 4 chicken tenders original":"culvers-original-chicken-tenders-4pc",
    "culvers butterburger cheese double":"culvers-cheese-double",
    "culvers butterburger the original double":"culvers-original-double",
    "culvers crispy chicken sandwich":"culvers-crispy-chicken-sandwich",
    "culvers grilled chicken sandwich":"culvers-grilled-chicken-sandwich",
    "culvers mushroom swiss butterburger double":"culvers-mushroom-swiss-double",
    "culvers sourdough melt double":"culvers-sourdough-double",
    "culvers the culvers bacon deluxe double":"culvers-bacon-deluxe-double",
    "culvers the culvers deluxe double":"culvers-deluxe-double",
    "culvers wisconsin swiss melt double":"culvers-wi-swiss-double",
    "mcdonalds apple slices":"mcd-apple-slices",
    "mcdonalds bacon egg cheese bagel":"mcd-bacon-egg-cheese-bagel",
    "mcdonalds bacon egg cheese biscuit":"mcd-bacon-egg-cheese-biscuit",
    "mcdonalds bacon egg cheese mcgriddles":"mcd-bacon-egg-cheese-mcgriddles",
    "mcdonalds bagel plain":"mcd-bagel-plain",
    "mcdonalds baked apple pie":"mcd-baked-apple-pie",
    "mcdonalds big breakfast":"mcd-big-breakfast",
    "mcdonalds big breakfast with hotcakes":"mcd-big-breakfast-with-hotcakes",
    "mcdonalds chocolate chip cookie":"mcd-chocolate-chip-cookie",
    "mcdonalds chocolate shake":"mcd-chocolate-shake",
    "mcdonalds creamy ranch sauce":"mcd-creamy-ranch-sauce",
    "mcdonalds daily double":"mcd-daily-double",
    "mcdonalds dasani water":"mcd-dasani-water",
    "mcdonalds deluxe mccrispy":"mcd-deluxe-mccrispy",
    "mcdonalds diet coke":"mcd-diet-coke",
    "mcdonalds dirty dr pepper":"mcd-dirty-dr-pepper",
    "mcdonalds double cheeseburger":"mcd-double-cheeseburger",
    "mcdonalds double quarter pounder with cheese":"mcd-double-quarter-pounder-with-cheese",
    "mcdonalds egg and cheese bagel":"mcd-egg-and-cheese-bagel",
    "mcdonalds frozen fanta blue raspberry":"mcd-frozen-fanta-blue-raspberry",
    "mcdonalds fruit maple oatmeal":"mcd-fruit-maple-oatmeal",
    "mcdonalds hash browns":"mcd-hash-browns",
    "mcdonalds honest kids appley ever after organic juice drink":"mcd-honest-kids-appley-ever-after-organic-juice-drink",
    "mcdonalds honey":"mcd-honey",
    "mcdonalds honey mustard sauce":"mcd-honey-mustard-sauce",
    "mcdonalds hot caramel sundae":"mcd-hot-caramel-sundae",
    "mcdonalds hot fudge sundae":"mcd-hot-fudge-sundae",
    "mcdonalds hot tea":"mcd-hot-tea",
    "mcdonalds hotcakes":"mcd-hotcakes",
    "mcdonalds hotcakes and sausage":"mcd-hotcakes-and-sausage",
    "mcdonalds ketchup packet":"mcd-ketchup-packet",
    "mcdonalds mango pineapple smoothie":"mcd-mango-pineapple-smoothie",
    "mcdonalds mccrispy":"mcd-mccrispy",
    "mcdonalds mcdouble":"mcd-mcdouble",
    "mcdonalds minute maid premium orange juice":"mcd-minute-maid-premium-orange-juice",
    "mcdonalds quarter pounder with cheese deluxe":"mcd-quarter-pounder-with-cheese-deluxe",
    "mcdonalds sausage biscuit":"mcd-sausage-biscuit",
    "mcdonalds sausage biscuit with egg":"mcd-sausage-biscuit-with-egg",
    "mcdonalds sausage burrito":"mcd-sausage-burrito",
    "mcdonalds sausage egg cheese mcgriddles":"mcd-sausage-egg-cheese-mcgriddles",
    "mcdonalds sausage mcgriddles":"mcd-sausage-mcgriddles",
    "mcdonalds sausage mcmuffin":"mcd-sausage-mcmuffin",
    "mcdonalds sausage mcmuffin with egg":"mcd-sausage-mcmuffin-with-egg",
    "mcdonalds spicy buffalo sauce":"mcd-spicy-buffalo-sauce",
    "mcdonalds spicy deluxe mccrispy":"mcd-spicy-deluxe-mccrispy",
    "mcdonalds spicy mccrispy":"mcd-spicy-mccrispy",
    "mcdonalds sprite berry blast":"mcd-sprite-berry-blast",
    "mcdonalds steak egg cheese bagel":"mcd-steak-egg-cheese-bagel",
    "mcdonalds strawberry banana smoothie":"mcd-strawberry-banana-smoothie",
    "mcdonalds strawberry shake":"mcd-strawberry-shake",
    "mcdonalds sweet n sour sauce":"mcd-sweet-n-sour-sauce",
    "mcdonalds tangy barbeque sauce":"mcd-tangy-barbeque-sauce",
    "mcdonalds unsweetened iced tea":"mcd-unsweetened-iced-tea",
    "mcdonalds vanilla cone":"mcd-vanilla-cone",
    "mcdonalds vanilla shake":"mcd-vanilla-shake"
  };
  const bottledPhotos={
    "absolut vodka":"absolut-vodka",
    "beer light bud light":"beer-bud-light",
    "bud light":"beer-bud-light",
    "bud light draft":"beer-bud-light",
    "coors light":"beer-coors-light",
    "corona extra":"beer-corona-extra",
    "grey goose vodka":"grey-goose-vodka",
    "guinness draught":"beer-guinness-draught",
    "guinness draught stout":"beer-guinness-draught",
    "heineken":"heineken-original",
    "miller lite":"beer-miller-lite",
    "premium spirits absolut":"absolut-vodka",
    "stella artois":"beer-stella-artois"
  };
  function picture(food){
    const fullName=normalize(food.name || [food.brand,food.title].filter(Boolean).join(" "));
    const official=restaurantPhotoIds[fullName];
    if(typeof official==="string")return "meal-art/menu-photo-"+official+".webp";
    const title=fullName.replace(/ [0-9]+ ct /,' ');
    const drinkName=String(food.title||String(food.name||'').split(' · ').pop()).replace(/,?\s+\(?\d+(?:\.\d+)?\s*(?:fl\.?\s*)?oz\.?\)?$/i,'');
    const slug=menuPhotos[title]||match(food)?.photo||bottledPhotos[normalize(drinkName)];
    if(slug)return 'meal-art/product-'+slug+'.webp';
    return typeof food.imageUrl==='string'&&/^https:\/\/images\.openfoodfacts\.org\//.test(food.imageUrl)?food.imageUrl:null;
  }
  return {match,search,picture,drinks:()=>products.filter(p=>p.group==='drink'||p.group==='alcohol')};
})();
