'use strict';
const COLOURS = [['Navy','#1B2A4A'],['White','#FFFFFF'],['Cream','#F1E7CC'],['Beige','#C9B99A'],['Light blue','#B9CFE6'],['Pink','#EBC8CB'],['Olive','#5E6337'],['Forest','#24483A'],['Burgundy','#6E2A34'],['Brown','#5A3E2B'],['Grey','#8A8D93'],['Charcoal','#3C3F45'],['Black','#111111']];
const ACCENTS = ['Olive','Forest','Burgundy','Pink'];
/* category: [slot, default level] */
const CATS = {'Shirt':['top',2],'Polo':['top',2],'T-shirt':['top',1],'Knitwear':['top',2],'Trousers or chinos':['bottom',2],'Jeans':['bottom',1],'Shorts':['bottom',1],'Shoes':['shoes',2],'Belt':['belt',2],'Blazer':['layer',3],'Jacket':['layer',2],'Ethnic wear':['other',3],'Sportswear':['other',1],'Watch':['extra',2],'Chain':['extra',1],'Socks':['extra',2],'Sunglasses':['extra',1],'Tie or pocket square':['extra',3],'Cap':['extra',1],'Bag':['extra',2]};
const GROUPS = [['Core: old money',['Shirt','Polo','Trousers or chinos','Blazer','Knitwear','Shoes']],['Casual',['T-shirt','Jeans','Shorts','Jacket','Sportswear','Ethnic wear']],['Extras (optional)',['Watch','Belt','Chain','Socks','Sunglasses','Tie or pocket square','Cap','Bag']]];
const LEVELS = ['Relaxed','Smart','Formal'];
const CUTS = ['Fitted','Tailored','Regular','Loose'];
const STYLES = ['Old money','Minimalist','Smart casual','Business formal','Italian sartorial','Streetwear','Rugged workwear','Modern Indian'];
const RULED = ['Old money','Smart casual','Business formal'];
const HELP = [
['Old money','Quiet quality','Restraint, fit, natural fabrics, no logos','Oxford shirts, knit polos, pleated trousers, loafers','Navy, cream, forest, burgundy'],
['Minimalist','Less, but better','Simplicity, clean lines, everything matches','Plain tees, straight trousers, clean sneakers','Black, white, grey, beige'],
['Smart casual','Relaxed but put together','Versatility, comfort, easy to dress up or down','Polos, chinos, unstructured blazer, suede shoes','Navy, khaki, white, olive'],
['Business formal','Authority','Precision, consistency, tailoring','Suits, dress shirts, ties, Oxford shoes','Navy, charcoal, white'],
['Italian sartorial','Effortless flair','Sharp tailoring, texture, relaxed confidence','Soft blazer, open collar, tapered trousers, tassel loafers','Tan, blue, brown, off-white'],
['Streetwear','Self-expression','Comfort, statement pieces, sneaker culture','Graphic tees, hoodies, cargos, sneakers','Black, neutrals, bold accents'],
['Rugged workwear','Built to last','Durability, function, texture','Overshirts, dark denim, boots, henleys','Brown, olive, indigo, rust'],
['Modern Indian','Heritage, updated','Craft, occasion, clean tailoring','Kurtas, bandhgala, Nehru jacket, juttis or loafers','Ivory, navy, maroon, bottle green']];
/* Starter list: id, name, category, colour, level, buy first */
const STARTER = [
['white-oxford','White Oxford shirt','Shirt','White',3,1],['blue-shirt','Light blue shirt','Shirt','Light blue',2,1],['charcoal','Charcoal trousers','Trousers or chinos','Charcoal',3,1],['chinos','Stone chinos','Trousers or chinos','Beige',2,1],['loafers','Dark brown loafers','Shoes','Brown',2,1],
['stripe','Blue stripe shirt','Shirt','Light blue',2,0],['pink','Pale pink shirt','Shirt','Pink',2,0],['grey','Grey trousers','Trousers or chinos','Grey',3,0],['polo-navy','Navy knit polo','Polo','Navy',2,0],['polo-cream','Cream knit polo','Polo','Cream',2,0],['polo-forest','Forest knit polo','Polo','Forest',2,0],['blazer','Navy blazer','Blazer','Navy',3,0],['belt','Brown belt','Belt','Brown',2,0],['derbies','Dark brown derbies','Shoes','Brown',3,0]];
const SHIRT_FIT = [['Shoulders','Seam sits at the edge of your shoulder'],['Collar','Two fingers fit inside when buttoned'],['Sleeves','Cuff ends at the wrist bone'],['Waist','Skims the body without pulling']];
const FITS = {
'Shirt':SHIRT_FIT,
'Polo':[['Shoulders','Seam sits at the edge of your shoulder'],['Collar','Lies flat without curling'],['Sleeves','Ends around mid-bicep without squeezing'],['Waist','Skims the body without pulling']],
'Trousers or chinos':[['Waist','Stays up without a belt'],['Seat','Smooth, with no pulling'],['Leg','Straight or gently tapered'],['Break','Hem just touches the shoe']],
'Shoes':[['Length','Toes can move freely'],['Width','No pinching at the sides'],['Heel','Little or no slipping'],['Comfort','Still fine after walking indoors']],
'Blazer':[['Shoulders','No overhang and no dimple'],['Button','Closes without an X-shaped pull'],['Sleeves','A little shirt cuff shows'],['Length','Covers most of your seat']],
'Belt':[['Hole','Fastens at or near the middle hole'],['Width','Passes through trouser loops easily'],['Leather','Matches your shoes']]};
const MEASURES = [['Height','Barefoot'],['Neck','Where the collar sits'],['Chest','Fullest part'],['Shoulders','Edge to edge, across back'],['Sleeve','Shoulder to wrist bone'],['Waist','Where trousers sit'],['Hips','Fullest part'],['Thigh','Fullest part'],['Inseam','Crotch to ankle'],['Shoe size','Note UK, EU or US']];
if (typeof module !== 'undefined') module.exports = { COLOURS, ACCENTS, CATS, GROUPS, LEVELS, CUTS, STYLES, RULED, HELP, STARTER, FITS, MEASURES };
