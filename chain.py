# The finished file with the finished engine (the one the app loads), on the same pictures as before, cut and shrunk as the app does it.
src = open('eye3.py').read().split("TPL = [")[0].replace(', torch\n', '\n').replace('torch.set_grad_enabled(False); ', ''); exec(src)
import subprocess
def small(im):
    w, h = im.size; q = min(w, h); im = im.crop(((w - q) // 2, (h - q) // 2, (w - q) // 2 + q, (h - q) // 2 + q)); return np.asarray(im.resize((256, 256), Image.BILINEAR), dtype=np.uint8)
ALL = [(k, im, l) for k, d in SETS.items() for im, l in d]; P = 4; say('pictures', len(ALL)); ps = []
for p in range(P):
    np.stack([small(im) for _, im, _ in ALL[p::P]]).tofile('p%d.u8' % p); ps.append(subprocess.Popen(['node', 'chain.js', 'p%d.u8' % p, 'o%d.json' % p]))
assert not any(p.wait() for p in ps); O = [None] * len(ALL)
for p in range(P): O[p::P] = json.load(open('o%d.json' % p))
say('done looking')
for k in SETS:
    R = [(o, l) for o, (s, _, l) in zip(O, ALL) if s == k]; none = 100 * np.mean([o['none'] for o, _ in R])
    if k == 'nofood': say('RESULT', k, 'says: I do not see a dish %.1f%%' % none, 'n', len(R)); continue
    r = np.array([next((i for i, n in enumerate(o['top']) if n in right(l)), 999) for o, l in R])
    say('RESULT', k, 'first %.1f%%' % (100 * (r < 1).mean()), 'of 5 %.1f%%' % (100 * (r < 5).mean()), 'wrongly no dish %.1f%%' % none, 'n', len(R))
say('END')
