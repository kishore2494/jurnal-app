# Photo to calories, first step (AG-740): can a small free model name the dish, without any training, out of a long list of dishes?
# Three public picture sets, only for measuring. The list is the same for all of them, as it would be in the app.
import subprocess, sys, time, json, io, os
import numpy as np, pandas as pd, torch
from PIL import Image
from huggingface_hub import hf_hub_download
torch.set_grad_enabled(False); T0 = time.time()
def say(*a): print('%5.0fs' % (time.time() - T0), *a, flush=True)

F101 = 'apple_pie baby_back_ribs baklava beef_carpaccio beef_tartare beet_salad beignets bibimbap bread_pudding breakfast_burrito bruschetta caesar_salad cannoli caprese_salad carrot_cake ceviche cheesecake cheese_plate chicken_curry chicken_quesadilla chicken_wings chocolate_cake chocolate_mousse churros clam_chowder club_sandwich crab_cakes creme_brulee croque_madame cup_cakes deviled_eggs donuts dumplings edamame eggs_benedict escargots falafel filet_mignon fish_and_chips foie_gras french_fries french_onion_soup french_toast fried_calamari fried_rice frozen_yogurt garlic_bread gnocchi greek_salad grilled_cheese_sandwich grilled_salmon guacamole gyoza hamburger hot_and_sour_soup hot_dog huevos_rancheros hummus ice_cream lasagna lobster_bisque lobster_roll_sandwich macaroni_and_cheese macarons miso_soup mussels nachos omelette onion_rings oysters pad_thai paella pancakes panna_cotta peking_duck pho pizza pork_chop poutine prime_rib pulled_pork_sandwich ramen ravioli red_velvet_cake risotto samosa sashimi scallops seaweed_salad shrimp_and_grits spaghetti_bolognese spaghetti_carbonara spring_rolls steak strawberry_shortcake sushi tacos takoyaki tiramisu tuna_tartare waffles'.split()
IND = {  # name: how to say it to the model
 'biryani':'biryani, spiced rice with meat or vegetables','chole bhature':'chole bhature, puffed fried bread with chickpea curry','dabeli':'dabeli, a bun filled with spiced potato, pomegranate and peanuts','dal':'dal, yellow lentil curry in a bowl','dal makhani':'dal makhani, creamy black lentil curry','dhokla':'dhokla, steamed yellow gram flour cake squares','masala dosa':'masala dosa, a crisp folded rice crepe with potato filling','plain dosa':'plain dosa, a thin crisp golden rice crepe','jalebi':'jalebi, orange syrupy fried spirals','kathi roll':'kathi roll, a flatbread wrap filled with paneer or chicken','malai kofta':'kofta curry, fried balls in creamy gravy','naan':'naan, Indian oven baked flatbread','butter naan':'butter naan, soft flatbread with butter','chapati':'chapati, thin round wheat flatbread roti','paratha':'paratha, layered pan fried flatbread','poori':'poori, puffed deep fried bread','pakora':'pakora, crispy gram flour fritters','bajji':'chilli bajji, batter fried long chillies','paneer butter masala':'paneer butter masala, paneer cubes in orange gravy','shahi paneer':'shahi paneer, paneer cubes in creamy gravy','kadai paneer':'kadai paneer, paneer with peppers in spicy gravy','palak paneer':'palak paneer, paneer cubes in green spinach gravy','paneer tikka':'paneer tikka, grilled paneer cubes on skewers','pani puri':'pani puri, small hollow crisp puris with spiced water','bhel puri':'bhel puri, puffed rice snack with chutneys','sev puri':'sev puri, flat crisp puris topped with sev','pav bhaji':'pav bhaji, mashed vegetable curry with buttered buns','vada pav':'vada pav, a potato fritter in a bun','samosa chaat':'samosa chaat, broken samosa with curd and chutney','aloo gobi':'aloo gobi, dry potato and cauliflower curry','aloo masala':'aloo masala, spiced potato pieces','dum aloo':'dum aloo, baby potatoes in red gravy','bhindi masala':'bhindi masala, fried okra curry','baingan bharta':'baingan bharta, mashed roasted eggplant','mixed vegetable curry':'mixed vegetable curry','chai':'chai, milk tea in a cup or glass','filter coffee':'filter coffee, milk coffee in a steel tumbler','black coffee':'black coffee in a cup','buttermilk':'buttermilk, thin salted yogurt drink','lassi':'lassi, thick yogurt drink in a glass','chole':'chole, chickpea curry','rajma':'rajma, red kidney bean curry','coconut chutney':'coconut chutney, white chutney in a small bowl','green chutney':'green chutney, mint and coriander sauce','sambar':'sambar, lentil and vegetable stew','rasam':'rasam, thin spicy tamarind soup','fish curry':'fish curry, pieces of fish in gravy','fish fry':'fish fry, spicy fried fish','mutton curry':'mutton curry, lamb pieces in dark gravy','butter chicken':'butter chicken, chicken in creamy orange gravy','tandoori chicken':'tandoori chicken, red grilled chicken legs','chicken 65':'chicken 65, spicy red fried chicken pieces','egg curry':'egg curry, boiled eggs in gravy','boiled eggs':'boiled eggs','fried egg':'fried egg, sunny side up','ghevar':'ghevar, a round honeycomb Rajasthani sweet','gulab jamun':'gulab jamun, brown fried milk balls in syrup','kheer':'kheer, rice pudding with nuts','payasam':'payasam, vermicelli milk dessert','kulfi':'kulfi, Indian ice cream on a stick','rasmalai':'ras malai, soft paneer discs in saffron milk','rasgulla':'rasgulla, white spongy balls in syrup','modak':'modak, steamed sweet dumplings with pleats','laddu':'laddu, round sweet balls','barfi':'barfi, milk fudge squares','halwa':'halwa, semolina or carrot pudding','idli':'idli, white steamed rice cakes','medu vada':'medu vada, savoury fried lentil doughnuts','upma':'upma, semolina porridge with vegetables','pongal':'pongal, soft rice and lentil porridge','uttapam':'uttapam, thick rice pancake with onions and tomato','appam':'appam, bowl shaped lacy rice pancake','puttu':'puttu, steamed rice flour cylinder with coconut','poha':'poha, yellow flattened rice with onions','momos':'momos, steamed dumplings with red chutney','kebab':'kebab, grilled minced meat on skewers','white rice':'plain steamed white rice','curd rice':'curd rice, rice mixed with yogurt','lemon rice':'lemon rice, yellow rice with peanuts','khichdi':'khichdi, soft rice and lentils','vegetable pulao':'vegetable pulao, rice with vegetables','curd':'plain yogurt in a bowl','thali':'thali, an Indian meal platter with several small bowls','hakka noodles':'hakka noodles, stir fried noodles','instant noodles':'instant noodles','gobi manchurian':'gobi manchurian, fried cauliflower in dark sauce','bread toast':'toast with butter or jam','sandwich':'vegetable sandwich','oats porridge':'oat porridge in a bowl','corn flakes':'breakfast cereal with milk','fruit salad':'fruit salad','banana':'bananas','apple':'apples','mango':'mango','orange':'oranges','grapes':'grapes','watermelon':'watermelon slices','papaya':'papaya','green salad':'green salad with cucumber and tomato','biscuits':'biscuits or cookies','potato chips':'potato chips','chocolate bar':'chocolate bar','peanuts':'roasted peanuts','almonds':'almonds and nuts','juice':'glass of fruit juice','soft drink':'glass of cola soft drink','milk':'glass of milk','beer':'glass of beer','smoothie':'smoothie or milkshake','soup':'bowl of vegetable soup','pasta':'pasta with tomato sauce','fried chicken':'fried chicken','grilled chicken breast':'grilled chicken breast','shawarma':'shawarma wrap','burger':'burger'}
FJ = json.load(open('foods.json')); NAMES = [o['n'] for o in FJ['food']]; TEXT = [o['say'] for o in FJ['food']]; NO = FJ['no']
S = lambda *a: set(a)
OK = {  # labels of the picture sets -> names that are right
 'cholebhature':S('chole bhature'),'dosa':S('masala dosa','plain dosa'),'kathiroll':S('kathi roll'),'kofta':S('malai kofta'),'naan':S('naan','butter naan'),'pakora':S('pakora'),'paneer':S('paneer butter masala','shahi paneer','kadai paneer','palak paneer','paneer tikka'),'panipuri':S('pani puri'),'pavbhaji':S('pav bhaji'),'vadapav':S('vada pav'),'dal':S('dal','dal makhani'),
 'butter naan':S('naan','butter naan'),'chicken curry':S('chicken curry','butter chicken'),'kaathi rolls':S('kathi roll'),'paani puri':S('pani puri'),'pakode':S('pakora'),'rajma curry':S('rajma'),'ras malai':S('rasmalai'),'shahi paneer':S('shahi paneer','paneer butter masala'),'masala dosa':S('masala dosa','plain dosa'),'aloo masala':S('aloo masala'),'hamburger':S('burger'),'gyoza':S('gyoza','dumplings','momos'),'dumplings':S('gyoza','dumplings','momos'),'dal makhani':S('dal makhani','dal')}
def right(l): l = l.replace('_', ' '); return OK.get(l, S(l))

def img(b):
    im = Image.open(io.BytesIO(b['bytes'] if isinstance(b, dict) else b)); return im.convert('RGB')
def rows(repo, files, names, per):
    d = pd.concat([pd.read_parquet(hf_hub_download(repo, f, repo_type='dataset')) for f in files]); c = 'label' if 'label' in d else 'labels' if 'labels' in d else d.columns[-1]
    if names is None:
        import pyarrow.parquet as pq
        m = json.loads(pq.read_schema(hf_hub_download(repo, files[0], repo_type='dataset')).metadata.get(b'huggingface', b'{}')); names = m.get('info', {}).get('features', {}).get(c, {}).get('names')
    say(repo, len(d), list(d.columns), 'classes', d[c].nunique())
    d = pd.concat([g.sample(min(per, len(g)), random_state=1) for _, g in d.groupby(c)])
    return [(img(b), names[l] if names and not isinstance(l, str) else str(l)) for b, l in zip(d['image'], d[c])]
SETS = {}
for k, a in {'india15': ('bharat-raghunathan/indian-foods-dataset', ['data/test-00000-of-00001-75236f054535aed8.parquet'], None, 40), 'india43': ('SohlHealth/enhanced-indian-food-classification', ['data/test-00000-of-00001.parquet'], None, 20), 'food101': ('ethz/food101', ['data/validation-0000%d-of-00003.parquet' % i for i in range(3)], None, 8)}.items():
    try: SETS[k] = rows(*a); miss = {l for _, l in SETS[k] if not (right(l) & set(NAMES))}; say(k, len(SETS[k]), 'pictures; labels without a name in the list:', miss)
    except Exception as e: say(k, 'FAILED', repr(e)[:300])
try: SETS['nofood'] = rows('frgfm/imagenette', ['320px/validation-00000-of-00001.parquet'], None, 30)   # fish held up, dogs, churches, trucks...
except Exception as e: say('nofood FAILED', repr(e)[:300])
say('names in the list', len(NAMES))
TPL = ['a photo of {}.', 'a close-up photo of {} on a plate.', '{}']
def score(tag, I, Tx, y):
    s = I @ Tx.T; o = np.argsort(-s, 1); r = [next((i for i, j in enumerate(row) if NAMES[j] in right(l)), 999) for row, l in zip(o, y)]; r = np.array(r)
    say('RESULT', tag, 'first %.1f%%' % (100 * (r < 1).mean()), 'of 3 %.1f%%' % (100 * (r < 3).mean()), 'of 5 %.1f%%' % (100 * (r < 5).mean()), 'n', len(y)); return r, o
norm = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
TXT = {}; OUT = {}
def run(tag, enc_i, enc_t):
    names = lambda a: norm(sum(norm(enc_t([t.format(x) for x in a])) for t in TPL)); Tx = names(TEXT); Nx = names(NO); TXT[tag] = Tx
    for k, d in SETS.items():
        t = time.time(); I = norm(np.concatenate([enc_i([im for im, _ in d[i:i + 16]]) for i in range(0, len(d), 16)])); r, o = score(tag + ' ' + k, I, Tx, [l for _, l in d]); say('  %.0f ms a picture, all cores' % (1000 * (time.time() - t) / len(d)))
        OUT[tag + ' ' + k] = {}
        for (_, l), x, row in zip(d, r, o): OUT[tag + ' ' + k].setdefault(l, []).append((int(x), NAMES[row[0]]))

# ---------- second step (AG-742): the same model as our own small engine will run it: weights in 4 bits, the numbers in between in 8
from transformers import AutoModel, AutoProcessor
import struct, torch.nn.functional as FN
REPO = 'google/siglip2-base-patch32-256'
m = AutoModel.from_pretrained(REPO).eval(); proc = AutoProcessor.from_pretrained(REPO); g = lambda x: (x if torch.is_tensor(x) else x.pooler_output).float().numpy()
def enc_t(a): return np.concatenate([g(m.get_text_features(**{k: v for k, v in proc(text=[s.lower() for s in a[i:i + 32]], return_tensors='pt', padding='max_length', max_length=64, truncation=True).items() if k in ('input_ids', 'attention_mask')})) for i in range(0, len(a), 32)])
names = lambda a, P=TPL: norm(sum(norm(enc_t([t.format(x) for x in a])) for t in P)); Tx = names(TEXT); Nx = names(NO, ['a photo of {}.', '{}']); say('names done', Tx.shape)
vc = m.config.vision_config; P, SZ, D, H, L, F = vc.patch_size, vc.image_size, vc.hidden_size, vc.num_attention_heads, vc.num_hidden_layers, vc.intermediate_size; N = (SZ // P) ** 2
say('patch', P, 'size', SZ, 'dim', D, 'heads', H, 'layers', L, 'ff', F, 'places', N, 'act', vc.hidden_act, 'eps', vc.layer_norm_eps)
sd = {k.replace('vision_model.', ''): v.float() for k, v in m.state_dict().items() if k.startswith('vision_model.')}
def patches(ims):   # as the phone does it: squeeze to a square, cut into tiles, numbers from -1 to 1
    x = torch.stack([torch.from_numpy(np.asarray(im.resize((SZ, SZ), Image.BILINEAR), np.float32).copy()) for im in ims]).permute(0, 3, 1, 2) / 127.5 - 1; b, c, h, w = x.shape; k = SZ // P
    return x.reshape(b, c, k, P, k, P).permute(0, 2, 4, 1, 3, 5).reshape(b, k * k, c * P * P)
LIN = {'pe': sd['embeddings.patch_embedding.weight'].reshape(D, -1)}; BIA = {'pe': sd['embeddings.patch_embedding.bias']}
for i in range(L):
    p = f'encoder.layers.{i}.'
    LIN[f'{i}.qkv'] = torch.cat([sd[p + f'self_attn.{a}_proj.weight'] for a in 'qkv']); BIA[f'{i}.qkv'] = torch.cat([sd[p + f'self_attn.{a}_proj.bias'] for a in 'qkv'])
    for a, b in (('wo', 'self_attn.out_proj'), ('f1', 'mlp.fc1'), ('f2', 'mlp.fc2')): LIN[f'{i}.{a}'] = sd[p + b + '.weight']; BIA[f'{i}.{a}'] = sd[p + b + '.bias']
hw, hb = sd['head.attention.in_proj_weight'], sd['head.attention.in_proj_bias']; probe = sd['head.probe'].reshape(D); QP = hw[:D] @ probe + hb[:D]
LIN['h.kv'], BIA['h.kv'] = hw[D:], hb[D:]
for a, b in (('wo', 'attention.out_proj'), ('f1', 'mlp.fc1'), ('f2', 'mlp.fc2')): LIN['h.' + a] = sd[f'head.{b}.weight']; BIA['h.' + a] = sd[f'head.{b}.bias']
LN = {f'{i}.n{j}': (sd[f'encoder.layers.{i}.layer_norm{j}.weight'], sd[f'encoder.layers.{i}.layer_norm{j}.bias']) for i in range(L) for j in (1, 2)}
LN['pn'] = (sd['post_layernorm.weight'], sd['post_layernorm.bias']); LN['h.n'] = (sd['head.layernorm.weight'], sd['head.layernorm.bias']); POS = sd['embeddings.position_embedding.weight']
def q4(w, blk):   # blocks of blk numbers, each with the scale that loses least; a block's scale is one byte of its row's scale
    o, n = w.shape; b = w.reshape(o, n // blk, blk); mx = b.abs().amax(2).clamp_min(1e-9) / 7; best = torch.full_like(mx, 9e9); s = mx.clone()
    for f in np.arange(.5, 1.16, .05): t = mx * f; e = (((b / t[..., None]).round().clamp(-7, 7) * t[..., None] - b) ** 2).sum(2); u = e < best; best[u] = e[u]; s[u] = t[u]
    row = s.amax(1); u8 = (s / row[:, None] * 255).round().clamp(1, 255); s = u8 / 255 * row[:, None]; c = (b / s[..., None]).round().clamp(-7, 7); return c.to(torch.int8), u8.to(torch.uint8), row, (c * s[..., None]).reshape(o, n)
def w8(w): s = w.abs().amax(1, keepdim=True).clamp_min(1e-9) / 127; return (w / s).round() * s
def a8(x): s = x.abs().amax(-1, keepdim=True).clamp_min(1e-9) / 127; return (x / s).round() * s
def forward(x, W, act):
    f = a8 if act else (lambda z: z); lin = lambda k, z: f(z) @ W[k].T + BIA[k]; ln = lambda k, z: FN.layer_norm(z, (D,), *LN[k], eps=vc.layer_norm_eps); hd = D // H; b = x.shape[0]
    x = lin('pe', x) + POS
    for i in range(L):
        q, k, v = lin(f'{i}.qkv', ln(f'{i}.n1', x)).reshape(b, N, 3, H, hd).permute(2, 0, 3, 1, 4); x = x + lin(f'{i}.wo', (torch.softmax(q @ k.transpose(2, 3) / hd ** .5, -1) @ v).transpose(1, 2).reshape(b, N, D))
        x = x + lin(f'{i}.f2', FN.gelu(lin(f'{i}.f1', ln(f'{i}.n2', x)), approximate='tanh'))
    x = ln('pn', x); k, v = lin('h.kv', x).reshape(b, N, 2, H, hd).permute(2, 0, 3, 1, 4); q = QP.reshape(1, H, 1, hd)
    y = lin('h.wo', (torch.softmax(q @ k.transpose(2, 3) / hd ** .5, -1) @ v).transpose(1, 2).reshape(b, D)); return y + lin('h.f2', FN.gelu(lin('h.f1', ln('h.n', y)), approximate='tanh'))
def square(im): w, h = im.size; q = min(w, h); return im.crop(((w - q) // 2, (h - q) // 2, (w + q) // 2, (h + q) // 2))
VEC = {}
X = {k: torch.cat([patches([im for im, _ in d[i:i + 64]]) for i in range(0, len(d), 64)]) for k, d in list(SETS.items())[:1]}; Y = {k: [l for _, l in d] for k, d in SETS.items()}
k0 = list(X)[0]; mine = forward(X[k0][:4], LIN, False).numpy(); it = [np.asarray(im.resize((SZ, SZ), Image.BILINEAR), np.float32) / 127.5 - 1 for im, _ in SETS[k0][:4]]
theirs = g(m.get_image_features(pixel_values=torch.from_numpy(np.stack(it)).permute(0, 3, 1, 2))); say('same as the original:', float((norm(mine) * norm(theirs)).sum(1).min())); assert (norm(mine) * norm(theirs)).sum(1).min() > .9999
def see(ims, W, act): return norm(np.concatenate([forward(patches(ims[i:i + 64]), W, act).numpy() for i in range(0, len(ims), 64)]))
BLKS = 64; Q = {BLKS: {k: q4(w, BLKS) for k, w in LIN.items() if k != 'pe'}}; PH = {k: w8(v[3]) for k, v in Q[BLKS].items()}; PH['pe'] = w8(LIN['pe'])
for k, d in SETS.items():
    ims = [im for im, _ in d]; y = [l for _, l in d]
    for tag, v in (('original', see(ims, LIN, False)), ('phone', see(ims, PH, True)), ('phone, middle square', see([square(im) for im in ims], PH, True))):
        VEC[k + '|' + tag] = v.astype('f2'); f, n = (v @ Tx.T).max(1), (v @ Nx.T).max(1)
        if k != 'nofood': score('%-22s %s' % (tag, k), v, Tx, y)
        say('   RESULT called "not food": %.1f%%' % (100 * (n > f).mean()), ' best dish closeness, lowest tenth / middle / highest tenth', np.quantile(f, [.1, .5, .9]).round(3).tolist())
    VEC[k + '|y'] = np.array(y)
np.savez_compressed('vecs.npz', Tx=Tx, Nx=Nx, names=np.array(NAMES), **VEC)
# ---------- the file: "DFM1", header length, header, parts
BLK = 64; parts, blob = {}, bytearray()
def put(n, a):
    while len(blob) % 8: blob.append(0)
    a = np.ascontiguousarray(a); parts[n] = [len(blob), int(a.size)]; blob.extend(a.tobytes())
f4 = lambda t: t.numpy().astype('<f4')
s = LIN['pe'].abs().amax(1) / 127; put('pe', (LIN['pe'] / s[:, None]).round().to(torch.int8).numpy()); put('pe.s', f4(s)); put('pe.b', f4(BIA['pe'])); put('pos', f4(POS)); put('probe', f4(QP))
for k, (c, u, row, _) in Q[BLK].items(): c = c.reshape(c.shape[0], -1).numpy(); put(k, ((c[:, 0::2] & 15) | ((c[:, 1::2] & 15) << 4)).astype('u1')); put(k + '.u', u.numpy()); put(k + '.s', f4(row / 255)); put(k + '.b', f4(BIA[k]))
for k, (a, b) in LN.items(): put(k, f4(a)); put(k + '.b', f4(b))
NV = np.concatenate([Tx, Nx]); put('nv', (NV / np.abs(NV).max(1, keepdims=True) * 127).round().astype('i1'))
hd = json.dumps({'id': 'eye-1', 'names': NAMES, 'no': len(NO), 'from': REPO, 'patch': P, 'size': SZ, 'dim': D, 'heads': H, 'layers': L, 'ff': F, 'eps': vc.layer_norm_eps, 'blk': BLK, 'parts': parts}, separators=(',', ':')).encode()
with open('eye.bin', 'wb') as f: f.write(b'DFM1' + struct.pack('<I', len(hd)) + hd); f.write(b'\0' * ((8 - (8 + len(hd)) % 8) % 8)); f.write(blob)
say('FILE', round(os.path.getsize('eye.bin') / 1e6, 1), 'MB')
# for the tests of the engine: six made-up pictures of plain shapes (no photo of anybody), with the answer of this program
W = {k: w8(v[3]) for k, v in Q[BLK].items()}; W['pe'] = w8(LIN['pe']); rng = np.random.default_rng(7); T = []
for n in range(6):
    a = np.zeros((SZ, SZ, 3), np.float32); yy, xx = np.mgrid[0:SZ, 0:SZ]
    a += rng.integers(20, 235, 3); r = rng.integers(40, 110); c = rng.integers(80, 170, 2); a[(yy - c[0]) ** 2 + (xx - c[1]) ** 2 < r * r] = rng.integers(20, 235, 3); a += 25 * np.sin(xx / rng.integers(3, 20) + yy / rng.integers(3, 20))[..., None]; T.append(a.clip(0, 255).round().astype(np.uint8))
ref = forward(patches([Image.fromarray(a) for a in T]), W, True).numpy(); np.concatenate([a.reshape(-1) for a in T]).tofile('ref-in.u8'); norm(ref).astype('<f4').tofile('ref-out.f32')
say('END')
