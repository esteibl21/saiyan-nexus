// OFF's normalized nutrient amounts use grams per 100 g or 100 mL, including sodium and caffeine.
export const openFactsFields='code,product_name,product_name_en,brands,image_front_small_url,nutriments,serving_size,serving_quantity,serving_quantity_unit,nutrition_data_per,product_quantity,product_quantity_unit';
export function openFactsProduct(product, code) {
  if (product.code && String(product.code).padStart(14,'0')!==String(code).padStart(14,'0'))
    throw Error('The returned product has a different barcode. Check the package label.');
  const positive=value=>Number.isFinite(Number(value))&&Number(value)>0?Number(value):null;
  const serving=String(product.serving_size||'');
  function labelSize(pattern){
    const value=serving.match(pattern)?.[1];
    return value?positive(value.replace(',','.')):null;
  }
  const unit=String(product.serving_quantity_unit||'').trim().toLowerCase();
  const listed=positive(product.serving_quantity);
  const grams=labelSize(/([\d.,]+)\s*g(?:rams?)?\b/i) || (unit==='g'?listed:null);
  const flOz=labelSize(/([\d.,]+)\s*(?:US\s*)?fl\.?\s*oz/i);
  const ml=labelSize(/([\d.,]+)\s*ml\b/i)||(unit==='ml'?listed:null)||(flOz?flOz*29.5735295625:null);
  const liquid=product.nutrition_data_per==='100ml'||Boolean(ml&&!grams)||!grams&&!ml&&['l','cl','ml'].includes(String(product.product_quantity_unit).toLowerCase());
  const ounces=labelSize(/([\d.,]+)\s*oz\b/i);
  const servingGrams=liquid?null:grams||(ounces?ounces*28.349523125:null);
  const servingMl=liquid?ml:null;
  const portion=servingMl||servingGrams;
  const n=product.nutriments||{};
  function numeric(value){
    return value!=null && value!=='' && Number.isFinite(Number(value)) && Number(value)>=0?Number(value):null;
  }
  function amount(name,scale=1){
    const reference=numeric(n[name+'_100g']), perServing=numeric(n[name+'_serving']);
    if(reference!=null)return reference*scale;
    return portion && perServing!=null?perServing*scale*100/portion:null;
  }
  const factors=liquid?{ml:1,cl:10,l:1000}:{g:1,kg:1000};
  const packageAmount=positive(product.product_quantity)*factors[String(product.product_quantity_unit).toLowerCase()];
  const kj=amount('energy-kj')??amount('energy'), abv=amount('alcohol');
  return {packageAmount:positive(packageAmount),id:code,barcode:code,brand:product.brands,imageUrl:product.image_front_small_url,
    name:product.product_name||product.product_name_en||product.brands||code,source:'Open Food Facts',servingGrams,servingMl,basis:liquid?'ml':'g',
    abv:abv!=null&&abv<=100?abv:null,per100g:{c:amount('energy-kcal')??(kj==null?null:kj/4.184),p:amount('proteins'),
      f:amount('fiber'),carb:amount('carbohydrates'),fat:amount('fat'),caffeine:amount('caffeine',1000),sugar:amount('sugars'),
      sodium:amount('sodium',1000)??amount('salt',400),satFat:amount('saturated-fat'),alcohol:liquid&&abv!=null&&abv<=100?abv*.789:null}};
}
