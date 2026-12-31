/* What a dish has in it, for Photo to calories (food.js): name | kcal in 100 g | how far off it can be, % | the usual amounts in grams | 1 = a plain recipe.
   Worked out from the USDA's public table of foods as eaten (FNDDS 2021-2023, public domain): straight from it, or, for a dish it does not
   have, from a plain recipe of foods it does have (1). Averages: a cook's hand with the oil changes them. Made by ai-lab/food/table/make.py. */
var FOOD_TABLE = `biryani|166|25|plate=300;small plate=200;full plate=450|1
chole bhature|239|25|plate (2 bhature)=380;bhatura with chole=220|1
dabeli|264|20|dabeli=125|1
dal|105|30|small bowl=150;bowl=250;ladle=60|1
dal makhani|134|25|small bowl=150;bowl=250|1
dhokla|216|20|piece=40|1
masala dosa|184|25|dosa=220;large dosa=330|0
plain dosa|210|20|dosa=80;large dosa=130|0
jalebi|393|20|piece=30;small plate=100|1
kathi roll|228|25|roll=200|1
malai kofta|186|30|small bowl=150;bowl=250|1
naan|311|15|naan=90;half=45|0
butter naan|341|15|naan=95;half=48|1
chapati|299|15|chapati=40;large=60|0
paratha|326|20|paratha=80;stuffed paratha=130|0
poori|409|15|poori=30|0
pakora|265|25|piece=20;small plate=100|1
bajji|258|25|piece=45|1
paneer butter masala|180|25|small bowl=150;bowl=250|1
shahi paneer|184|25|small bowl=150;bowl=250|1
kadai paneer|177|25|small bowl=150;bowl=250|1
palak paneer|149|25|small bowl=150;bowl=250|1
paneer tikka|250|20|piece=30;plate (6 pieces)=180|1
pani puri|129|25|piece=25;plate (6 pieces)=150|1
bhel puri|223|25|plate=150;small plate=100|1
sev puri|227|25|plate (6 pieces)=150;piece=25|1
pav bhaji|159|25|plate (2 pav)=350;pav with bhaji=190|1
vada pav|254|20|vada pav=140|1
samosa chaat|220|25|plate=250;small plate=150|1
aloo gobi|103|25|small bowl=130;bowl=200|1
aloo masala|123|25|small bowl=130;bowl=200|1
dum aloo|129|25|small bowl=150;bowl=250|1
bhindi masala|113|25|small bowl=100;bowl=180|1
baingan bharta|90|25|small bowl=130;bowl=200|1
mixed vegetable curry|86|30|small bowl=150;bowl=240|0
chai|51|25|cup=150;small glass=90;mug=250|1
filter coffee|58|25|tumbler=120;mug=250|1
black coffee|1|50|cup=200|0
buttermilk|23|25|glass=200|1
lassi|85|20|glass=250;small glass=180|1
chole|148|25|small bowl=150;bowl=250|1
rajma|142|25|small bowl=150;bowl=250|1
coconut chutney|191|25|tablespoon=15;small bowl=50|1
green chutney|46|30|tablespoon=15;small bowl=50|1
sambar|63|30|small bowl=150;bowl=250;ladle=70|1
rasam|21|40|small bowl=150;glass=200|1
fish curry|109|25|small bowl=150;bowl=250|1
fish fry|192|25|piece=90;small piece=50|1
mutton curry|141|25|small bowl=150;bowl=250|1
butter chicken|146|25|small bowl=150;bowl=250|1
tandoori chicken|176|20|leg piece=110;half chicken=300|1
chicken 65|260|25|plate=200;small plate=120;piece=25|1
chicken curry|123|25|small bowl=150;bowl=250|1
egg curry|131|25|egg with gravy=110;2 eggs with gravy=220|1
boiled eggs|143|10|egg=50|0
fried egg|192|15|egg=50|0
ghevar|436|20|piece=80|1
gulab jamun|377|20|piece=45|1
kheer|129|25|small bowl=150;bowl=220|1
payasam|161|25|small bowl=150;glass=180|1
kulfi|183|20|kulfi=80|1
rasmalai|177|25|piece=70|1
rasgulla|192|20|piece=50|1
modak|235|20|piece=45|1
laddu|494|15|laddu=40|1
barfi|284|15|piece=40|0
halwa|282|25|small bowl=100;bowl=180|1
idli|128|15|idli=40|0
medu vada|266|20|vada=45|0
upma|156|25|small bowl=150;plate=250|1
pongal|136|25|small bowl=150;plate=250|1
uttapam|189|20|uttapam=130|1
appam|157|20|appam=65|1
puttu|196|20|piece=120|1
poha|191|25|small bowl=130;plate=220|1
momos|191|25|piece=22;plate (6 pieces)=130|1
kebab|178|25|skewer=80;piece=40|1
white rice|129|15|small bowl=130;plate=200;large plate=300|0
curd rice|111|20|small bowl=180;plate=280|1
lemon rice|182|20|small bowl=150;plate=250|1
khichdi|114|25|small bowl=180;plate=280|1
vegetable pulao|148|20|small bowl=150;plate=250|1
curd|78|15|small bowl=100;bowl=200|0
thali|155|35|thali=600;small thali=450;large thali=850|1
hakka noodles|160|20|plate=280;small plate=180|1
instant noodles|127|20|small bowl=200;bowl=320|0
gobi manchurian|182|25|plate=200;small plate=120|1
bread toast|310|20|slice=32|1
sandwich|192|25|sandwich=150;half=75|1
oats porridge|83|25|bowl=250;small bowl=150|1
corn flakes|123|20|bowl=200;small bowl=130|1
fruit salad|68|20|small bowl=150;bowl=250|1
banana|97|15|banana=100;small banana=60;large banana=130|0
apple|61|15|apple=165;half=80|0
mango|60|15|mango=200;half=100;small bowl=120|0
orange|50|15|orange=130|0
grapes|83|10|small bowl=100;handful=50|0
watermelon|30|10|slice=250;small bowl=150|0
papaya|43|10|small bowl=150;slice=80|0
green salad|28|30|small bowl=100;bowl=180|1
biscuits|492|15|biscuit=10;pack=60|0
potato chips|532|10|small pack=28;handful=15;large pack=85|0
chocolate bar|535|10|bar=40;piece=8|0
peanuts|587|10|handful=30|0
almonds|610|10|handful=30;nut=1.3|0
juice|51|20|glass=220;small glass=150|0
soft drink|42|10|glass=220;can=330;bottle=500|0
milk|61|15|glass=200;cup=150|0
beer|43|15|glass=330;large bottle=650|0
smoothie|99|25|glass=250;large glass=350|1
soup|45|35|bowl=250;small bowl=150|1
pasta|160|25|plate=250;small plate=150|0
fried chicken|261|20|leg piece=90;breast piece=150;wing=45|1
grilled chicken breast|206|15|breast=130;half=65|0
shawarma|201|25|shawarma=220|1
burger|288|20|burger=150;large burger=230|0
apple pie|296|15|slice=150;small slice=75|0
baby back ribs|254|20|rib=35;half rack=210|0
baklava|440|15|piece=60|0
beef carpaccio|271|25|plate=100|1
beef tartare|211|25|portion=120|1
beet salad|132|30|bowl=180;small bowl=100|1
beignets|417|15|piece=45|0
bibimbap|137|25|bowl=450|1
bread pudding|156|20|piece=150|0
breakfast burrito|228|25|burrito=230|1
bruschetta|171|20|slice=45|0
caesar salad|160|30|bowl=220;small bowl=130|1
cannoli|301|20|piece=80|1
caprese salad|183|25|plate=200|1
carrot cake|374|15|slice=120|0
ceviche|63|25|bowl=250;small bowl=150|0
cheesecake|399|15|slice=130|0
cheese plate|409|15|plate=100;piece=20|0
chicken quesadilla|282|20|piece=45;whole=180|1
chicken wings|265|20|wing=35;plate (6 wings)=210|0
chocolate cake|345|15|slice=115|0
chocolate mousse|356|20|small bowl=100|1
churros|419|15|piece=45|0
clam chowder|93|20|bowl=250|0
club sandwich|222|20|sandwich=230;half=115|0
crab cakes|214|20|piece=85|0
creme brulee|264|20|small bowl=120|1
croque madame|254|20|sandwich=230|1
cup cakes|352|15|cup cake=70|0
deviled eggs|198|15|half egg=30|0
donuts|426|15|donut=65|0
dumplings|195|25|piece=25;plate (6 pieces)=150|1
edamame|140|15|small bowl=100|0
eggs benedict|246|20|1 egg=130;2 eggs=260|1
escargots|315|25|plate (6 pieces)=70|1
falafel|276|20|piece=25;plate (5 pieces)=125|1
filet mignon|196|15|steak=160|0
fish and chips|240|25|plate=400;small plate=250|1
foie gras|353|20|slice=50|1
french fries|225|15|small=80;medium=120;large=160|0
french onion soup|79|25|bowl=300|1
french toast|273|15|slice=65|0
fried calamari|213|25|plate=150|1
fried rice|174|20|plate=300;small bowl=170|0
frozen yogurt|127|15|cup=160;scoop=70|0
garlic bread|349|15|slice=40|0
gnocchi|145|25|plate=250|1
greek salad|132|25|bowl=250;small bowl=150|1
grilled cheese sandwich|343|15|sandwich=120;half=60|0
grilled salmon|274|20|fillet=140|0
guacamole|155|20|tablespoon=15;small bowl=70|0
gyoza|192|20|piece=25;plate (6 pieces)=150|0
hot and sour soup|39|30|bowl=250|0
hot dog|215|15|hot dog=110|1
huevos rancheros|121|25|plate=250|0
hummus|243|15|tablespoon=15;small bowl=70|0
ice cream|207|15|scoop=65;cup=130|0
lasagna|139|20|piece=230|0
lobster bisque|79|25|bowl=250|1
lobster roll sandwich|210|20|roll=170|1
macaroni and cheese|199|20|bowl=230;small bowl=140|1
macarons|460|15|piece=18|0
miso soup|24|25|bowl=240|0
mussels|86|25|bowl=300|1
nachos|265|20|plate=250;small plate=130|0
omelette|167|15|2 eggs=120;1 egg=60;3 eggs=180|1
onion rings|352|20|plate=120;ring=10|0
oysters|51|20|oyster=15;plate (6)=90|0
pad thai|154|20|plate=320;small plate=200|0
paella|143|20|plate=300|0
pancakes|282|20|pancake=50;plate (3 pancakes)=170|0
panna cotta|236|20|small bowl=120|1
peking duck|336|20|plate=150|0
pho|77|25|bowl=600;small bowl=350|0
pizza|268|15|slice=110;large slice=150;small pizza=350|0
pork chop|171|20|chop=130|0
poutine|219|20|plate=350;small plate=200|1
prime rib|206|20|slice=220|1
pulled pork sandwich|197|20|sandwich=200|1
ramen|79|25|bowl=600;small bowl=350|1
ravioli|173|20|plate=250|1
red velvet cake|345|15|slice=115|0
risotto|149|20|plate=280|1
samosa|310|20|samosa=80;small samosa=35|0
sashimi|152|15|piece=18;plate (6 pieces)=110|1
scallops|108|20|piece=20;plate (5)=100|0
seaweed salad|95|30|small bowl=90|1
shrimp and grits|113|25|bowl=350|1
spaghetti bolognese|168|20|plate=330;small plate=200|1
spaghetti carbonara|212|20|plate=300;small plate=180|1
spring rolls|245|25|roll=65;small roll=25|1
steak|216|15|steak=200;small steak=130|1
strawberry shortcake|214|20|piece=170|0
sushi|127|15|piece=30;plate (8 pieces)=240|1
tacos|246|20|taco=100|0
takoyaki|229|20|piece=25;plate (6 pieces)=150|1
tiramisu|254|20|piece=140|1
tuna tartare|133|20|portion=130|1
waffles|309|15|waffle=75|0
parotta|326|20|parotta=90|0
kothu parotta|255|25|plate=300;small plate=180|1
aloo paratha|255|20|paratha=130|1
thepla|297|20|piece=45|1
idli sambar|94|25|plate (2 idlis)=220;plate (3 idlis)=330|1
dahi vada|165|25|piece=80;plate (2 pieces)=160|1
misal pav|176|25|plate (2 pav)=330|1
sabudana khichdi|240|20|plate=200;small bowl=130|1
bisi bele bath|121|25|plate=280;small bowl=160|1
tomato rice|153|20|plate=250;small bowl=150|1
egg bhurji|176|20|2 eggs=135;1 egg=70|1
bread omelette|235|20|plate (2 slices, 2 eggs)=170;half=85|1
veg puff|310|20|puff=90|1
cutlet|193|25|cutlet=70|1
kachori|342|20|kachori=60|1
bonda|227|25|bonda=60|1
murukku|532|15|piece=15;handful=30|1
mixture|544|10|handful=30;small bowl=50|1
papad|428|25|papad=12|1
banana chips|531|10|handful=20;small pack=35|0
mysore pak|528|15|piece=35|1
gajar halwa|240|25|small bowl=120;bowl=200|1
sprouts salad|101|25|small bowl=120;bowl=200|1
kadhi|87|30|small bowl=150;bowl=250|1
keema|166|25|small bowl=150;bowl=230|1
prawn curry|124|25|small bowl=150;bowl=250|1
prawn fry|198|25|small plate=100;plate=160|1
roast chicken|203|20|piece=100;quarter chicken=170;half chicken=330|0
ragi mudda|102|15|ball=200|1
plain cake|352|15|slice=70;large slice=110|0
birthday cake|345|15|slice=100;small slice=60|0
brownie|405|15|piece=50|0
croissant|406|15|croissant=57;large croissant=75|0
muffin|375|15|muffin=110;small muffin=60|0
bagel|264|15|bagel=105|0
bun|267|15|bun=52;large bun=80|0
popcorn|518|20|small tub=35;large tub=90|0
cereal bar|471|15|bar=40|0
granola with yogurt|159|25|bowl=230;small bowl=140|1
dates|282|10|date=8;handful=40|0
cashews|574|10|handful=30;nut=1.5|0
raisins|299|10|handful=30|0
guava|68|15|guava=120|0
pineapple|60|10|small bowl=150;slice=56|0
pear|59|15|pear=170|0
strawberries|36|10|small bowl=130;strawberry=18|0
kiwi|64|10|kiwi=75|0
avocado|160|15|avocado=150;half=75|0
pomegranate|83|10|small bowl=120;fruit=200|0
pomelo or grapefruit|42|15|half=140;small bowl=150|0
lychee or longan|64|15|small bowl=120|1
jackfruit|92|15|small bowl=130;piece=25|1
sweet corn|88|20|cup=120;ear=110|0
sweet potato|115|15|sweet potato=150|0
baked potato|93|20|potato=200|0
mashed potato|114|20|small bowl=150;bowl=220|0
coconut water|18|15|coconut=300;glass=220|0
lemonade|28|30|glass=220|1
sugarcane juice|48|20|glass=250|1
milkshake|117|25|glass=280;large glass=400|1
cold coffee|100|25|glass=250|1
hot chocolate|72|20|mug=240|0
protein shake|61|20|shaker=300|0
energy drink|43|10|can=250;large can=480|0
wine|85|10|glass=150|0
whisky|231|10|small peg (30 ml)=28;large peg (60 ml)=56|0
scrambled eggs|185|20|2 eggs=110;3 eggs=165|0
sausages|325|15|sausage=45;small sausage=20|0
meatballs|225|20|meatball=40;plate (5)=200|0
burrito|219|20|burrito=250|0
wrap|232|20|wrap=200;half=100|0
stir fried vegetables|71|25|plate=200;small bowl=120|0
tofu dish|153|25|plate=200;small bowl=120|1
chicken salad|120|25|bowl=280;small bowl=170|1
avocado toast|210|20|slice=90|1
peanut butter toast|373|15|slice=45|1
tomato soup|52|30|bowl=250;small bowl=150|1
chicken soup|53|30|bowl=250;small bowl=150|0
baked beans|105|15|small bowl=130|0
kimchi|15|25|small bowl=70|0`;
