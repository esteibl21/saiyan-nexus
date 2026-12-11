# Restaurant menu sources

The Android and web scanners bundle U.S. menu records for offline use. Menu choices identify their reference year. A current guide can coexist with older items from the same chain. Locations, portions and limited-time menus vary.

- The 2018 NYC Department of Health and Mental Hygiene MenuStat survey supplies the broad historical menu catalog. It includes individual sizes and ingredients. [NYC Open Data](https://data.cityofnewyork.us/d/qgc5-ecnb)
- National restaurant guides checked in December 2026 supply additional items and revised portions. [McDonald’s](https://www.mcdonalds.com/us/en-us/full-menu.html) · [Chick-fil-A](https://www.chick-fil-a.com/nutrition-allergens) · [Papa Johns](https://www.papajohns.com/company/nutritional-details/index.html) · [Dairy Queen](https://www.dairyqueen.com/en-us/nutrition/food-treats/) · [Arby’s](https://www.arbys.com/nutrition/) · [CAVA](https://cava.com/nutrition)
- The dated national nutrition guides also cover U.S. dine-in and sandwich menus. [Denny’s](https://www.dennys.com/nutrition) · [Subway](https://www.subway.com/en-us/menunutrition/nutrition) · [Olive Garden](https://www.olivegarden.com/nutrition) · [TGI Fridays](https://tgifridays.com/nutrition/)
- The additional measured items and meal combinations in restaurant-menu.mjs use USDA SR Legacy (April 2018). A combination sums the specified portions, including only the listed components. [FoodData Central](https://fdc.nal.usda.gov/download-datasets/)

Rows in restaurant-listings.mjs are grouped by brand. The fields in order are source item ID, item name, category index, source index, measurement unit, measured serving size, portion description, calories, protein, fiber, carbohydrate, fat, sodium, sugar and saturated fat. Sodium uses milligrams. Other nutrients use grams. Each row reports the nutrients for its listed serving. Missing values and nonnumeric ranges remain unknown. Entries without a known weight or volume scale by number of servings.

The December 2026 expansion includes menu servings from the [Outback Steakhouse guide](https://edge.sitecorecloud.io/osirestaurantpartners-piq24hos/media/Project/BBI/outback/files/obs-full-nutrition-information.pdf), the [Yard House guide](https://media.yardhouse.com/en_us/pdf/Nutrition_Dietary_Allergen_Guide.pdf) and the [LongHorn Steakhouse guide](https://media.longhornsteakhouse.com/en_us/pdf/longhorn_steakhouse_nutrition.pdf). Each entry carries its guide date. Amounts below a guide’s reporting threshold are left unreported. Additional drinks use USDA SR Legacy food IDs, composition per 100 g and published fluid-ounce weights. Alcohol is shown in grams when reported.

## Official menu photos in Android 1.4.39

Checked the official U.S. menu or ordering site for each catalog chain. The table counts newly linked catalog entries. Different serving sizes can share a photo when the source identifies the same item. Individual photo credits are in [the source index](../meal-art/restaurant-photo-sources.tsv).

| Chain | Newly matched entries |
| --- | ---: |
| [7-Eleven](https://www.7-eleven.com/products) | 6 |
| [Applebee's](https://www.applebees.com/en/menu) | 0 |
| [Arby's](https://www.arbys.com/menu/) | 0 |
| [Auntie Anne's](https://www.auntieannes.com/menu) | 11 |
| [Baskin-Robbins](https://www.baskinrobbins.com/en/menu) | 0 |
| [BJ's Restaurant & Brewhouse](https://www.bjsrestaurants.com/menu) | 0 |
| [Bob Evans](https://www.bobevansrestaurants.com/menu) | 0 |
| [Bojangles](https://www.bojangles.com/menu/) | 11 |
| [Bonefish Grill](https://www.bonefishgrill.com/food/menu) | 2 |
| [Boston Market](https://www.bostonmarket.com/menu) | 0 |
| [Burger King](https://news.bk.com/media-assets) | 18 |
| [California Pizza Kitchen](https://www.cpk.com/menu) | 0 |
| [Captain D's](https://www.captainds.com/menu/) | 17 |
| [Carl's Jr.](https://www.carlsjr.com/menu) | 19 |
| [Carrabba's Italian Grill](https://www.carrabbas.com/food/menu) | 0 |
| [Casey's General Store](https://www.caseys.com/menu) | 0 |
| [CAVA](https://www.cava.com/menu) | 53 |
| [Checkers & Rally's](https://www.checkers.com/menu/) | 17 |
| [Chick-fil-A](https://www.chick-fil-a.com/menu) | 122 |
| [Chili's](https://www.chilis.com/menu) | 11 |
| [Chipotle](https://www.chipotle.com/menu) | 0 |
| [Chuck E. Cheese](https://www.chuckecheese.com/menu/) | 0 |
| [Church's Chicken](https://www.churchs.com/menu/) | 0 |
| [Ci Ci's Pizza](https://www.cicis.com/menu/) | 3 |
| [Cracker Barrel](https://www.crackerbarrel.com/menu) | 1 |
| [Culver's](https://www.culvers.com/menu-and-nutrition) | 28 |
| [Dairy Queen](https://www.dairyqueen.com/en-us/menu/) | 64 |
| [Del Taco](https://www.deltaco.com/menu) | 15 |
| [Denny's](https://www.dennys.com/menu) | 23 |
| [Dickey's Barbeque Pit](https://www.dickeys.com/menu) | 0 |
| [Domino's](https://www.dominos.com/en/pages/order/menu) | 0 |
| [Dunkin' Donuts](https://www.dunkindonuts.com/en/menu) | 0 |
| [Einstein Bros](https://www.einsteinbros.com/menu/) | 29 |
| [El Pollo Loco](https://www.elpolloloco.com/our-food/) | 45 |
| [Famous Dave's](https://www.famousdaves.com/Menu) | 0 |
| [Firehouse Subs](https://www.firehousesubs.com/menu) | 0 |
| [Five Guys](https://www.fiveguys.com/menu) | 32 |
| [Friendly's](https://www.friendlysrestaurants.com/menu/) | 41 |
| [Frisch's Big Boy](https://www.frischs.com/menu/) | 0 |
| [Golden Corral](https://www.goldencorral.com/menu/) | 0 |
| [Hardee's](https://www.hardees.com/menu) | 27 |
| [Hooters](https://www.hooters.com/menu/) | 12 |
| [IHOP](https://www.ihop.com/en/menu) | 19 |
| [In-N-Out Burger](https://www.in-n-out.com/menu) | 0 |
| [Jack in the Box](https://www.jackinthebox.com/menu) | 0 |
| [Jamba Juice](https://www.jamba.com/menu) | 0 |
| [Jason's Deli](https://www.jasonsdeli.com/menu) | 0 |
| [Jersey Mike's Subs](https://www.jerseymikes.com/menu) | 0 |
| [Jimmy John's](https://www.jimmyjohns.com/menu/) | 0 |
| [Joe's Crab Shack](https://www.joescrabshack.com/menu/) | 0 |
| [KFC](https://www.kfc.com/menu) | 0 |
| [Krispy Kreme](https://www.krispykreme.com/menu/doughnuts) | 2 |
| [Krystal](https://www.krystal.com/menu/) | 0 |
| [Little Caesars](https://www.littlecaesars.com/en-us/order/) | 0 |
| [Long John Silver's](https://www.ljsilvers.com/menu/) | 12 |
| [LongHorn Steakhouse](https://www.longhornsteakhouse.com/menu) | 0 |
| [Marco's Pizza](https://www.marcos.com/menu/) | 0 |
| [McAlister's Deli](https://www.mcalistersdeli.com/menu) | 24 |
| [McDonald's](https://www.mcdonalds.com/us/en-us/full-menu.html) | 26 |
| [Moe's Southwest Grill](https://www.moes.com/menu) | 2 |
| [Noodles & Company](https://www.noodles.com/menu/) | 0 |
| [O'Charley's](https://www.ocharleys.com/menu/) | 0 |
| [Olive Garden](https://www.olivegarden.com/menu) | 0 |
| [On the Border](https://www.ontheborder.com/menu/) | 0 |
| [Outback Steakhouse](https://www.outback.com/menu) | 0 |
| [P.F. Chang’s](https://www.pfchangs.com/menu) | 15 |
| [Panda Express](https://www.pandaexpress.com/our-food) | 0 |
| [Panera Bread](https://www.panerabread.com/en-us/menu.html) | 0 |
| [Papa Johns](https://www.papajohns.com/order/menu) | 0 |
| [Papa Murphy's](https://www.papamurphys.com/menu/) | 10 |
| [Perkins](https://www.perkinsrestaurants.com/menu/) | 23 |
| [Pizza Hut](https://www.pizzahut.com/menu) | 0 |
| [Popeyes](https://www.popeyes.com/menu) | 0 |
| [Potbelly Sandwich Shop](https://www.potbelly.com/menu) | 0 |
| [Qdoba](https://www.qdoba.com/menu) | 0 |
| [Quiznos](https://www.quiznos.com/menu/) | 0 |
| [Red Lobster](https://www.redlobster.com/menu/) | 17 |
| [Red Robin](https://www.redrobin.com/menu) | 29 |
| [Romano's Macaroni Grill](https://www.macaronigrill.com/menus) | 0 |
| [Round Table Pizza](https://www.roundtablepizza.com/menu/) | 0 |
| [Ruby Tuesday](https://www.rubytuesday.com/menu/) | 0 |
| [Sbarro](https://www.sbarro.com/menu/) | 0 |
| [Sheetz](https://www.sheetz.com/food) | 1 |
| [Sonic](https://www.sonicdrivein.com/menu/) | 0 |
| [Starbucks](https://www.starbucks.com/menu) | 0 |
| [Steak 'N Shake](https://www.steaknshake.com/menu/) | 0 |
| [Subway](https://www.subway.com/en-us/menunutrition/menu) | 0 |
| [Taco Bell](https://www.tacobell.com/food) | 28 |
| [TGI Fridays](https://www.tgifridays.com/menu/) | 0 |
| [The Capital Grille](https://www.thecapitalgrille.com/menu) | 0 |
| [Tim Hortons](https://www.timhortons.com/menu) | 0 |
| [Wawa](https://www.wawa.com/menu) | 0 |
| [Wendy's](https://www.wendys.com/en-us/menu) | 18 |
| [Whataburger](https://www.whataburger.com/locations/menu) | 0 |
| [White Castle](https://www.whitecastle.com/menu) | 0 |
| [Wingstop](https://www.wingstop.com/menu) | 0 |
| [Yard House](https://www.yardhouse.com/menu) | 0 |
| [Zaxby's](https://www.zaxbys.com/menu) | 0 |
