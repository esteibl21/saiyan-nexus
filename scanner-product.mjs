// Open Food Facts normalizes amounts to g per 100 g or 100 mL, including sodium and caffeine.
export function openFactsProduct(product, code) {
  const n = product.nutriments || {};
  function amount(name, scale=1) {
    const value = n[name+'_100g'];
    if (value == null || value === '' || !Number.isFinite(Number(value)) || Number(value)<0) return null;
    return Number(value)*scale;
  }
  const serving = String(product.serving_size || '');
  const weight = serving.match(/([\d.,]+)\s*g(?:rams?)?\b/i);
  const volume = serving.match(/([\d.,]+)\s*ml\b/i);
  const oz = serving.match(/([\d.,]+)\s*(?:US\s*)?fl\.?\s*oz/i);
  const size = match => match ? Number(match[1].replace(',', '.')) : null;
  const ml = size(volume) || (size(oz) ? size(oz)*29.5735295625 : null);
  const liquid = product.nutrition_data_per === '100ml' || Boolean(ml && !weight);
  const factors=liquid?{ml:1,cl:10,l:1000}:{g:1,kg:1000};
  const quantity=Number(product.product_quantity)*factors[String(product.product_quantity_unit).toLowerCase()];
  const abv = amount('alcohol');
  return {packageAmount:Number.isFinite(quantity)&&quantity>0?quantity:null,id:code, barcode:code,brand:product.brands,imageUrl:product.image_front_small_url,name:product.product_name || code, source:'Open Food Facts',
    servingGrams:size(weight), servingMl:ml, basis:liquid?'ml':'g',
    abv:abv!=null && abv<=100 ? abv : null,
    per100g:{c:amount('energy-kcal') ?? (amount('energy-kj')==null?null:amount('energy-kj')/4.184),
      p:amount('proteins'),f:amount('fiber'),carb:amount('carbohydrates'),fat:amount('fat'),
      caffeine:amount('caffeine',1000),sugar:amount('sugars'),sodium:amount('sodium',1000) ?? amount('salt',400),
      satFat:amount('saturated-fat'),alcohol:liquid && abv!=null && abv<=100 ? abv*.789 : null}};
}
