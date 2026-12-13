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
    ["Avocado",[2709223,"Avocado, raw",160,2.0,6.7,8.53,14.7,0.0,0.66,7.0,2.126,0.0],{}],
    ["Spinach|Baby spinach",[2709614,"Spinach, raw",27.0,2.85,1.6,2.41,0.62,0.0,0.42,111.0,0.063,0.0],{}],
    ["Romaine lettuce|Romaine",[2709590,"Romaine lettuce, raw",21.0,0.98,1.8,4.06,0.07,0.0,1.19,23.0,0.039,0.0],{}],
    ["Tomato|Tomatoes",[2709719,"Tomatoes, raw",20.0,0.82,1.2,4.04,0.31,0.0,2.63,4.0,0.028,0.0],{}],
    ["Cucumber",[2709784,"Cucumber, raw",16.0,0.62,0.5,2.95,0.18,0.0,1.67,2.0,0.037,0.0],{}],
    ["Onion|Onions",[2709795,"Onions, raw",38.0,0.86,1.7,8.46,0.08,0.0,5.8,1.0,0.042,0.0],{}],
    ["Carrot|Carrots",[2709660,"Carrots, raw",44.0,0.87,2.9,9.68,0.24,0.0,4.75,75.0,0.028,0.0],{}],
    ["Mushrooms|Raw mushrooms",[2709793,"Mushrooms, raw",31.0,2.9,1.7,4.13,0.35,0.0,1.98,6.0,0.05,0.0],{}],
    ["Zucchini|Courgette",[169291,"Squash, summer, zucchini, includes skin, raw",17.0,1.21,1.0,3.11,0.32,0.0,2.5,8.0,0.084,0.0],{}],
    ["Red bell pepper|Red capsicum",[2709801,"Peppers, sweet, red, raw",31.0,0.9,1.2,6.65,0.13,0.0,4.2,0.0,0.059,0.0],{}],
    ["Cooked cauliflower",[2709897,"Cauliflower, fresh, cooked, no added fat",26.0,1.99,2.1,5.16,0.29,0.0,1.98,152.0,0.135,0.0],{}],
    ["Cooked asparagus",[2709834,"Asparagus, fresh, cooked, no added fat",21.0,2.36,2.3,4.16,0.13,0.0,2.02,127.0,0.043,0.0],{}],
    ["Cooked green peas|Green peas",[170420,"Peas, green, cooked, boiled, drained, without salt",84.0,5.36,5.5,15.63,0.22,0.0,5.93,3.0,0.039,0.0],{}],
    ["Sweet corn|Cooked corn",[2709910,"Corn, fresh, cooked, no added fat",86.0,3.26,2.0,18.6,1.35,0.0,6.24,131.0,0.324,0.0],{}],
    ["Pinto beans|Cooked pinto beans",[2707373,"Pinto beans, from dried, no added fat",142,8.96,8.9,26.1,0.65,0.0,0.34,232.0,0.135,0.0],{}],
    ["Edamame|Cooked soybeans",[2707436,"Edamame, cooked",140,11.5,5.0,8.63,7.58,0.0,2.12,127.0,1.266,0.0],{}],
    ["Tempeh|Cooked tempeh",[172467,"Tempeh, cooked",195.0,19.91,null,7.62,11.38,null,null,14.0,3.4,null],{}],
    ["Hummus",[2707402,"Hummus, plain",243,7.35,5.4,14.9,17.1,0.0,0.34,438.0,2.22,0.0],{}],
    ["Whole grain pasta|Whole wheat pasta",[2708358,"Pasta, whole grain, cooked",148,5.95,3.9,29.9,1.7,0.0,0.75,235.0,0.242,0.0],{}],
    ["Couscous|Cooked couscous",[2708441,"Couscous, plain, cooked",111,3.77,1.4,23.1,0.16,0.0,0.1,189.0,0.029,0.0],{}],
    ["Pearl barley|Cooked barley",[170285,"Barley, pearled, cooked",123.0,2.26,3.8,28.22,0.44,0.0,0.28,3.0,0.093,0.0],{}],
    ["Shrimp|Cooked shrimp|Prawns",[2706363,"Shrimp, steamed or boiled",90.0,17.2,0.0,1.15,1.28,0.0,0.0,248.0,0.33,0.0],{}],
    ["Part-skim mozzarella|Mozzarella",[2705723,"Cheese, Mozzarella, part skim",296,23.7,0.0,4.44,20.4,0.0,1.81,699.0,11.7,0.0],{}],
    ["Feta cheese|Feta",[2705714,"Cheese, Feta",273,19.7,0.0,5.58,19.1,0.0,1.63,1034.0,11.2,0.0],{}],
    ["Grated Parmesan|Parmesan cheese",[2705728,"Cheese, Parmesan, dry grated",412,29.9,0.0,8.36,28.8,0.0,0.36,1398.0,16.35,0.0],{}],
    ["Almonds|Raw almonds",[2707486,"Almonds, unroasted",626,21.4,10.8,20.0,51.1,0.0,4.35,0.0,3.78,0.0],{}],
    ["Walnuts",[2707531,"Walnuts, excluding honey roasted",730,14.6,5.2,10.9,69.7,0.0,2.61,0.0,6.05,0.0],{}],
    ["Chia seeds",[2707590,"Chia seeds",486,16.5,34.4,42.1,30.7,0.0,1.55,16.0,3.33,0.0],{}],
    ["Pumpkin seeds|Pepitas",[2707581,"Pumpkin seeds, unsalted",574,29.8,6.5,14.7,49.0,0.0,1.29,18.0,8.544,0.0],{}],
    ["Mango",[2709242,"Mango, raw",60.0,0.82,1.6,15.0,0.38,0.0,13.66,1.0,0.092,0.0],{}],
    ["Pineapple",[2709260,"Pineapple, raw",60.0,0.46,0.9,14.1,0.21,0.0,11.42,0.0,0.009,0.0],{}],
    ["Peach",[2709249,"Peach, raw",46.0,0.91,1.5,10.1,0.27,0.0,8.39,13.0,0.019,0.0],{}],
    ["Pear",[2709254,"Pear, raw",59.0,0.37,3.1,15.2,0.15,0.0,9.73,3.0,0.022,0.0],{}],
    ["Kiwi fruit|Kiwi",[2709239,"Kiwi fruit, raw",64.0,1.06,3.0,14.0,0.44,0.0,8.99,5.0,0.029,0.0],{}],
    ["Grapes",[2709237,"Grapes, raw",83.0,0.9,0.9,19.4,0.2,0.0,16.74,5.0,0.054,0.0],{}],
    ["Lemon juice|Fresh lemon juice",[2709181,"Lemon juice, 100%, freshly squeezed",22.0,0.35,0.3,6.9,0.24,0.0,2.52,1.0,0.04,0.0],{}],
    ["Lime juice|Fresh lime juice",[2709184,"Lime juice, 100%, freshly squeezed",25.0,0.42,0.4,8.42,0.07,0.0,1.69,2.0,0.008,0.0],{}],
    ["Pico de gallo|Fresh salsa",[2709737,"Salsa, pico de gallo",17.0,0.71,1.1,3.7,0.14,0.0,2.13,443.0,0.023,0.0],{}],
    ["Tahini|Sesame paste",[2707587,"Tahini",697,19.7,8.4,14.2,62.4,0.0,0.49,64.0,8.97,0.0],{}],
    ["Corn tortillas|Corn tortilla",[2707823,"Tortilla, corn",218,5.7,6.3,44.6,2.85,0.0,0.88,45.0,0.453,0.0],{}],
    ["Whole wheat pita|Pita bread",[2707730,"Bread, pita, whole wheat",262,9.8,6.1,55.9,1.71,0.0,2.87,421.0,0.208,0.0],{}],
    ["Pesto|Basil pesto sauce",[2710175,"Pesto sauce",580,8.61,1.0,5.67,59.2,0.0,0.7,988.0,10.306,0.0],{}],
    ["Marinara sauce|Pasta sauce",[171192,"Sauce, pasta, spaghetti/marinara, ready-to-serve",50.0,1.39,1.8,7.43,1.61,0.0,4.91,437.0,0.218,0.0],{}],
    ["Maple syrup",[169661,"Syrups, maple",260.0,0.04,0.0,67.04,0.06,0.0,60.46,12.0,0.007,0.0],{}],
    ["Flax seeds|Flaxseed",[2707588,"Flax seeds",545,18.0,23.1,34.4,37.3,0.0,1.55,37.0,3.28,0.0],{}],
    ["Honey",[2710281,"Honey",304,0.3,0.2,82.4,0.0,0.0,82.12,4.0,0.0,0.0],{}],
    ["Garlic",[2709786,"Garlic, raw",143,6.62,2.7,28.2,0.38,0.0,1.0,17.0,0.089,0.0],{}],
    ["Ground cinnamon|Cinnamon",[171320,"Spices, cinnamon, ground",247.0,3.99,53.1,80.59,1.24,0.0,2.17,10.0,0.345,0.0],{}],
    ["Unsweetened cocoa powder|Cocoa powder",[169593,"Cocoa, dry powder, unsweetened",228.0,19.6,37.0,57.9,13.7,230.0,1.75,21.0,8.07,0.0],{}],
    ["Pumpkin puree|Canned unsalted pumpkin",[168450,"Pumpkin, canned, without salt",34.0,1.1,2.9,8.09,0.28,0.0,3.3,5.0,0.146,0.0],{}],
    ["Fresh basil|Basil",[2709780,"Basil, raw",23.0,3.15,1.6,2.65,0.64,0.0,0.3,4.0,0.041,0.0],{}],
    ["Cooked egg whites|Egg whites",[2707170,"Egg, white, cooked, no added fat",52.0,10.7,0.0,2.35,0.0,0.0,0.71,281.0,0.0,0.0],{}],
    ["Rice noodles|Cooked rice noodles",[2708356,"Rice noodles, cooked",107,1.78,1.0,23.9,0.2,0.0,0.03,250.0,0.023,0.0],{}],
    ["Wild rice|Cooked wild rice",[168897,"Wild rice, cooked",101.0,3.99,1.8,21.34,0.34,0.0,0.73,3.0,0.049,0.0],{}],
    ["Jalapeño|Jalapeno",[168576,"Peppers, jalapeno, raw",29.0,0.91,2.8,6.5,0.37,0.0,4.12,3.0,0.092,0.0],{}],
    ["Cooked beets|Beetroot",[2709872,"Beets, fresh, cooked, no added fat",45.0,1.67,2.9,9.93,0.18,0.0,7.02,202.0,0.028,0.0],{}],
    ["Sesame oil",[171016,"Oil, sesame, salad or cooking",884.0,0.0,0.0,0.0,100.0,0.0,0.0,0.0,14.2,0.0],{}],
    ["Fresh ginger|Ginger root",[169231,"Ginger root, raw",80.0,1.82,2.0,17.77,0.75,0.0,1.7,13.0,0.203,0.0],{}],
    ["Cilantro|Fresh cilantro",[2709782,"Cilantro, raw",23.0,2.13,2.8,3.67,0.52,0.0,0.87,46.0,0.014,0.0],{}],
    ["Sesame seeds",[2707586,"Sesame seeds",631,20.4,11.6,11.7,61.2,0.0,0.48,47.0,9.055,0.0],{}],
    ["Dried cranberries",[2709202,"Cranberries, dried",308,0.17,5.3,82.8,1.09,0.0,72.56,5.0,0.088,0.0],{}],
    ["Raisins",[168165,"Raisins, dark, seedless (Includes foods for USDA's Food Distribution Program)",299.0,3.3,4.5,79.32,0.25,0.0,65.18,26.0,0.094,0.0],{}],
    ["Reduced sodium soy sauce|Light soy sauce",[2707443,"Soy sauce, reduced sodium",57.0,9.05,0.7,5.59,0.3,0.0,0.5,3598.0,0.035,0.0],{}],
    ["White beans|Cooked white beans",[175203,"Beans, white, mature seeds, cooked, boiled, without salt",139.0,9.73,6.3,25.09,0.35,0.0,0.34,6.0,0.091,0.0],{}],
    ["Green cabbage|Cabbage",[169975,"Cabbage, raw",25.0,1.28,2.5,5.8,0.1,0.0,3.2,18.0,0.034,0.0],{}],
    ["Black olives|Ripe olives",[169094,"Olives, ripe, canned (small-extra large)",116.0,0.84,1.6,6.04,10.9,0.0,0.0,735.0,2.279,0.0],{}],
    ["Almond butter",[2707533,"Almond butter",641,20.7,9.6,21.1,52.7,0.0,4.4,232.0,4.225,0.0],{}],
    ["Cherries",[2709231,"Cherries, raw",71.0,1.04,2.1,16.2,0.19,0.0,13.87,0.0,0.038,0.0],{}],
    ["Cantaloupe",[2709226,"Cantaloupe, raw",38.0,0.82,0.8,8.16,0.18,0.0,7.88,30.0,0.051,0.0],{}],
    ["White cheddar popcorn|Cheese popcorn",[2708236,"Popcorn, ready-to-eat, cheese flavored",526,9.3,9.9,51.6,33.2,0,0.79,889,6.41,0],{}],
    ["Cooked green beans",[2709852,"Green beans, fresh, cooked, no added fat",42.0,2.05,3.1,7.7,0.29,0.0,2.42,121.0,0.052,0.0],{}],
    ["Lemon",[2709168,"Lemon, raw",29.0,1.1,2.8,9.32,0.3,0.0,2.5,2.0,0.039,0.0],{}],
    ["Miso|Miso paste",[2707439,"Miso",198,12.8,5.4,25.4,6.01,0.0,6.2,3728.0,1.025,0.0],{}],
    ["Dill pickles|Pickles",[168558,"Pickles, cucumber, dill or kosher dill",12.0,0.5,1.0,2.41,0.3,0.0,1.07,809.0,0.079,0.0],{}],
    ["Unsweetened almond milk|Almond milk",[2705409,"Almond milk, unsweetened",15.0,0.55,0.0,0.34,1.22,0.0,0.0,60.0,0.104,0.0],{}],
    ["Cooked ground turkey|Ground turkey",[171506,"Turkey, Ground, cooked",203.0,27.37,0.0,0.0,10.4,0.0,0.0,78.0,2.669,0.0],{}],
    ["Plain low-fat yogurt|Plain yogurt",[170886,"Yogurt, plain, low fat",63.0,5.25,0.0,7.04,1.55,0.0,7.04,70.0,1.0,0.0],{}],
  ];
  // USDA FNDDS 2708638, pepperoni pizza from a restaurant, unspecified crust.
  data.push(['Pepperoni pizza|Triple pepperoni|Triple pepperoni pizza',[2708638,'Pizza with pepperoni, from restaurant or fast food, NS as to type of crust',282,11.7,2.3,32,11.9,0,3.26,620,5.092,0],{}]);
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
    ['Cooked grain',['Brown rice','White rice','Wild rice','Quinoa','Couscous','Pearl barley']],
    ['Fish (baked or broiled)',['Salmon','Cod','Tilapia']],
    ['Bread',['White bread','Whole wheat bread','Whole wheat pita']],
    ['Cheese',['Cheese','Provolone','Feta cheese','Part-skim mozzarella','Grated Parmesan']],
    ['Milk',['Milk','2% milk','Soy milk','Unsweetened almond milk']],
    ['Beans and legumes',['Chickpeas','Lentils','Black beans','Pinto beans','White beans','Edamame']],
    ['Fruit',['Apple','Banana','Orange','Strawberries','Blueberries','Raspberries','Kiwi fruit','Mango','Pineapple','Peach','Pear','Grapes','Cherries','Cantaloupe']],
    ['Vegetables',['Spinach','Romaine lettuce','Cucumber','Carrot','Tomato','Red bell pepper','Green cabbage','Broccoli','Cooked asparagus','Cooked cauliflower','Cooked beets','Cooked green beans']],
    ['Nuts and seeds',['Almonds','Walnuts','Roasted peanuts','Pumpkin seeds','Chia seeds','Flax seeds','Sesame seeds']]
  ].map(([label,names])=>({label,foods:names.map(name=>lookup.get(name.toLowerCase()))}));
  function groupFor(source){
    return groups.find(group=>group.foods.some(food=>String(food.id)===String(source?.id)));
  }
  function search(query){
    const term=query.toLowerCase().trim();
    if(!term)return [];
    return [...new Set([...lookup].filter(([alias])=>alias.includes(term)).map(([,food])=>food))];
  }
  function referenceFood(food){
    const name=String(food.name||'').normalize('NFKC').toLowerCase().trim();
    const exact=byId.get(Number(food.scannerSource?.id??food.id))||lookup.get(name);
    if(exact)return exact;
    const unpacked=name.replace(/\s+[\d.,/⁄\s]+(?:oz|z|ounces?|g)\b(?:\s+bag)?$/,'').trim();
    if(/^smart\s*food\s+white\s+ched{1,2}ar(?:\s+cheese)?(?:\s+popcorn)?$/.test(unpacked))return byId.get(2708236);
    return lookup.get(unpacked);
  }
  function completeSource(source){
    const ref=productLibrary.match(source)||referenceFood(source);
    if(!ref)return source;
    if(source.basis==='serving' && ref.per100g){
      // A reference zero applies to any serving, including an unweighed package.
      const perServing={...source.perServing},estimated=new Set(source.estimatedNutrients||[]);
      for(const key of keys){
        if(perServing[key]==null && ref.per100g[key]===0){perServing[key]=0;estimated.add(key);}
      }
      return {...source,perServing,estimatedNutrients:[...estimated]};
    }
    if((source.basis||'g')!==ref.basis)return source;
    const per100g={...source.per100g},estimated=new Set(source.estimatedNutrients||[]);
    for(const key of keys){
      if(per100g[key]==null && ref.per100g[key]!=null){per100g[key]=ref.per100g[key];estimated.add(key);}
    }
    return {...source,group:ref.group??source.group,per100g,abv:source.abv??ref.abv,estimatedNutrients:[...estimated]};
  }
  function ingredient(part){
    if(part.source&&part.amount>0)return {source:completeSource(part.source),amount:part.amount,unit:part.unit};
    const source=lookup.get(String(part.name).trim().toLowerCase())||productLibrary.match(part);
    const factor={g:1,oz:28.349523125,lb:453.59237,...(source?.basis==='ml'?{ml:1,'fl oz':29.5735295625,servings:source.servingMl}:{servings:source?.servingGrams}),...source?.units}[part.unit];
    if(!source||!factor||!(part.amount>0))return null;
    return {source,amount:part.amount*factor,unit:source.basis==='ml'?'ml':part.unit==='oz'?'oz':'g'};
  }
  function savedLabel(food){
    const source=food.scannerSource,code=String(food.barcode||'').padStart(14,'0');
    const library=S.library11||[];
    const exact=library.find(row=>row.scanProduct&&((source?.id!=null&&String(row.scanProduct.id)===String(source.id))||
      (food.barcode&&row.barcode&&String(row.barcode).padStart(14,'0')===code)));
    if(exact)return completeSource(exact.scanProduct);
    const name=food.name?.trim().toLowerCase();
    const labels=library.filter(row=>row.scanProduct?.labelScan&&row.name?.trim().toLowerCase()===name);
    return labels.length===1?completeSource(labels[0].scanProduct):null;
  }
  function enrich(food,parts,count=1){
    if(keys.every(k=>food[k]!=null)&&!food.partialNutrients?.length)return food;
    const saved=savedLabel(food),product=productLibrary.match(food);
    const tracked=saved||product?keys:keys.slice(5);
    const missing=tracked.filter(k=>food[k]==null || (parts?.length && food.partialNutrients?.includes(k)));
    if(!missing.length)return food;
    const basic=referenceFood(food);
    const ref=saved||product||basic;
    const source=food.scannerSource;
    const loggedUnit=ref?.basis==='ml'?'ml':ref?.basis==='serving'?'servings':'grams';
    let amount=source?.[loggedUnit];
    const portionText=String(food.portionPerServing||food.portion||'').trim();
    const measured=portionText.match(/^(?:1 (?:serving|package) · )?(\d+(?:\.\d+)?)\s*(?:US\s+)?(fl oz|ml|g|oz|cups?)\b/i);
    if(ref&&!(amount>0)){
      if(measured){
        const unit=measured[2].toLowerCase().replace(/^cup$/,'cups');
        const factors=ref.basis==='ml'?{ml:1,'fl oz':29.5735295625}:ref.basis==='serving'?{}:{g:1,oz:28.349523125};
        const factor=ref.units?.[unit]||factors[unit];
        if(factor)amount=Number(measured[1])*factor;
      }
      if(!(amount>0)&&saved){
        const servings=/^(\d+(?:\.\d+)?)\s*(?:servings?\b|[×x]\s*1$)/i.exec(portionText);
        const size=saved.basis==='serving'?1:saved.servingMl||saved.servingGrams;
        if(size && (servings||portionText===saved.portionLabel))amount=size*(servings?Number(servings[1]):1);
      }
    }
    let items=ref&&amount>0?[{source:ref,amount}]:parts?.map(ingredient)||[];
    if(!items.some(Boolean)){
      // Older single-food logs sometimes retain calories but no portion weight.
      // Estimate missing tracked nutrients from the same food's energy density.
      if(!saved&&basic?.per100g.c>0&&food.c>0)items=[{source:basic,amount:food.c/count*100/basic.per100g.c}];
      else if(ref && !parts?.length){
        const known=ref.basis==='serving'?ref.perServing:ref.per100g;
        const zeros=missing.filter(key=>known?.[key]===0);
        if(!zeros.length)return food;
        return {...food,...Object.fromEntries(zeros.map(key=>[key,0])),
          estimatedNutrients:[...new Set([...(food.estimatedNutrients||[]),...zeros])]};
      }else return food;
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
      if((!saved||items[0]?.source!==saved||saved.estimatedNutrients?.includes(key))&&!result.estimatedNutrients.includes(key))result.estimatedNutrients.push(key);
      if(incomplete)result.partialNutrients.push(key);
    }
    return result;
  }
  for(const [name,id,basis,amounts,units] of [
    ['Fairlife 2%',2278099,'ml',[50,5,0,3.33,1.88,null,3.33,52,1.04,null],{cups:240,ml:1}],
    ['Original Cheerios',1630512,'g',[357,10.71,10.7,71.43,7.14,null,3.57,500,1.79,null],{cups:28}]
  ])lookup.set(name.toLowerCase(),{name,id,basis,units,source:'USDA Branded Foods',per100g:Object.fromEntries(keys.map((k,i)=>[k,amounts[i]]))});
  // Amounts are edible grams per recipe serving, in the preparation identified by each USDA record.
  const recipeRows = [
    ['Berry chia overnight oats','breakfastChoice',{'Rolled oats':45,'Greek yogurt':100,'2% milk':100,'Blueberries':65,'Chia seeds':10}],
    ['Apple walnut breakfast oats','breakfastChoice',{'Rolled oats':45,'Milk':160,'Apple':90,'Walnuts':15,'Ground cinnamon':1}],
    ['Black bean breakfast tacos','breakfastChoice',{'Corn tortillas':52,'Eggs':100,'Black beans':60,'Pico de gallo':40,'Avocado':35}],
    ['Spinach feta egg pita','breakfastChoice',{'Whole wheat pita':60,'Eggs':100,'Spinach':25,'Feta cheese':20,'Tomato':50}],
    ['Peach almond yogurt parfait','breakfastChoice',{'Greek yogurt':170,'Peach':100,'Almonds':18,'Rolled oats':20}],
    ['Savory cottage cheese toast','breakfastChoice',{'Whole wheat bread':56,'Cottage cheese':110,'Cucumber':45,'Tomato':55,'Sesame seeds':5}],
    ['Pumpkin spice overnight oats','breakfastChoice',{'Rolled oats':45,'Pumpkin puree':80,'Soy milk':130,'Maple syrup':8,'Pumpkin seeds':12,'Ground cinnamon':1}],
    ['Hummus crunch pita','lunchChoice',{'Whole wheat pita':60,'Hummus':65,'Cucumber':60,'Red bell pepper':45,'Carrot':40,'Romaine lettuce':20}],
    ['Lemon chickpea couscous salad','lunchChoice',{'Couscous':130,'Chickpeas':100,'Cucumber':60,'Tomato':70,'Lemon juice':15,'Olive oil':5}],
    ['Turkey avocado sandwich','lunchChoice',{'Whole wheat bread':56,'Turkey breast':90,'Avocado':45,'Spinach':15,'Tomato':50}],
    ['Chicken pesto pasta salad','lunchChoice',{'Whole grain pasta':145,'Chicken breast':95,'Tomato':65,'Pesto':18,'Spinach':20}],
    ['Edamame sesame noodle salad','lunchChoice',{'Rice noodles':135,'Edamame':110,'Carrot':45,'Green cabbage':45,'Sesame seeds':6,'Reduced sodium soy sauce':8,'Lime juice':12}],
    ['Tuna and white bean salad','lunchChoice',{'Tuna':90,'White beans':110,'Cucumber':60,'Tomato':60,'Lemon juice':12,'Olive oil':5}],
    ['Roasted beet and barley bowl','lunchChoice',{'Pearl barley':140,'Cooked beets':100,'Spinach':35,'Feta cheese':25,'Walnuts':12,'Lemon juice':12}],
    ['Chicken corn and avocado bowl','lunchChoice',{'Brown rice':135,'Chicken breast':105,'Sweet corn':65,'Avocado':40,'Pico de gallo':45}],
    ['Tempeh peanut slaw wraps','lunchChoice',{'Flour tortillas':65,'Tempeh':85,'Green cabbage':50,'Carrot':35,'Peanut butter':12,'Lime juice':12}],
    ['Shrimp and mango tacos','dinner',{'Corn tortillas':75,'Shrimp':120,'Mango':65,'Green cabbage':45,'Avocado':35,'Lime juice':12}],
    ['Salmon with lemon wild rice','dinner',{'Salmon':125,'Wild rice':140,'Cooked asparagus':90,'Lemon juice':15,'Olive oil':4}],
    ['Turkey marinara pasta','dinner',{'Whole grain pasta':150,'Cooked ground turkey':95,'Marinara sauce':105,'Grated Parmesan':10}],
    ['Ginger tofu and broccoli bowl','dinner',{'Firm tofu':145,'Brown rice':140,'Broccoli':100,'Fresh ginger':4,'Sesame oil':5,'Reduced sodium soy sauce':10}],
    ['Pinto bean sweet potato tacos','dinner',{'Corn tortillas':75,'Pinto beans':115,'Baked sweet potato':85,'Pico de gallo':45,'Lime juice':10}],
    ['NY strip with garlic mash','dinner',{'New York strip':140,'Mashed potatoes':170,'Cooked green beans':95,'Garlic':3,'Butter':5}],
    ['Lemon cod and couscous fish plate','dinner',{'Cod':140,'Couscous':145,'Cooked asparagus':90,'Lemon juice':12,'Olive oil':5}],
    ['Lentil marinara over mashed potatoes','dinner',{'Lentils':150,'Mashed potatoes':140,'Marinara sauce':95,'Spinach':35,'Olive oil':4}],
    ['Chicken and white bean pesto skillet','dinner',{'Chicken breast':120,'White beans':120,'Tomato':80,'Spinach':45,'Pesto':18}],
    ['Sesame shrimp rice bowl','dinner',{'Shrimp':125,'White rice':150,'Edamame':65,'Carrot':45,'Sesame seeds':6,'Reduced sodium soy sauce':10}],
    ['Apple almond crunch','am',{'Apple':135,'Almond butter':18,'Pumpkin seeds':8}],
    ['Cottage cheese and pineapple bowl','am',{'Cottage cheese':150,'Pineapple':105,'Chia seeds':5}],
    ['Peach and walnut snack plate','am',{'Peach':110,'Walnuts':15,'Greek yogurt':100}],
    ['Hummus and vegetable dippers','pm',{'Hummus':55,'Carrot':75,'Cucumber':75,'Red bell pepper':45}],
    ['Pear and feta snack plate','pm',{'Pear':130,'Feta cheese':28,'Almonds':15}],
    ['Cherry cocoa yogurt cup','pm',{'Greek yogurt':150,'Cherries':80,'Unsweetened cocoa powder':5,'Honey':7}],
    ['Mango pineapple soy smoothie','shakeChoice',{'Mango':100,'Pineapple':80,'Soy milk':200,'Plant protein':25}],
    ['Chocolate banana peanut shake','shakeChoice',{'Banana':105,'2% milk':230,'Whey protein':25,'Peanut butter':15,'Unsweetened cocoa powder':5}],
    ['Strawberry kiwi yogurt smoothie','shakeChoice',{'Strawberries':110,'Kiwi fruit':75,'Greek yogurt':115,'Milk':130}],
    ['Blueberry almond oat smoothie','shakeChoice',{'Blueberries':100,'Banana':65,'Unsweetened almond milk':200,'Rolled oats':25,'Almond butter':18}],
  ];
  const recipes=recipeRows.map(([name,slot,amounts])=>{
    const parts201=Object.entries(amounts).map(([name,amount])=>({name,amount,unit:'g'}));
    const recipe={id:'recipe_'+name.toLowerCase().replace(/[^a-z0-9]+/g,'_'),name,slot,parts201,
      ingredients:parts201.map(p=>p.name).join(', '),
      portion:parts201.map(p=>p.amount+' g '+p.name).join(', '),partialNutrients:[],estimatedNutrients:[]};
    const items=parts201.map(part=>({amount:part.amount,per100g:lookup.get(part.name.toLowerCase()).per100g}));
    for(const key of keys){
      const known=items.filter(item=>Number.isFinite(item.per100g[key]));
      const total=known.reduce((sum,item)=>sum+item.per100g[key]*item.amount/100,0);
      recipe[key]=known.length ? Math.round(total*100)/100 : null;
      if(known.length)recipe.estimatedNutrients.push(key);
      if(known.length && known.length<items.length)recipe.partialNutrients.push(key);
    }
    return recipe;
  });
  function searchMeals(query=''){
    const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return recipes.filter(r=>{
      const text=(r.name+' '+r.ingredients).toLowerCase();
      return terms.every(term=>text.includes(term));
    }).map(recipe=>({id:recipe.id,name:recipe.name,basis:'serving',source:'Recipe calculated from USDA FoodData Central',
      perServing:Object.fromEntries(keys.map(k=>[k,recipe[k]])),portionLabel:recipe.portion,recipe,
      estimatedNutrients:recipe.estimatedNutrients,partialNutrients:recipe.partialNutrients}));
  }
  return {recipes,searchMeals,ingredient,completeSource,enrich,groupFor,groups,search,keys,canonicalName:source=>byId.get(Number(source.id))?.name||source.name};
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
