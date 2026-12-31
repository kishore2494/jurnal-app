import json,glob,re,sys
L=json.load(open(glob.glob('s/*.json')[0]))['SurveyFoods']
def kc(x): return next((n['amount'] for n in x['foodNutrients'] if n['nutrient']['name']=='Energy' and n['nutrient']['unitName']=='kcal'),None)
def por(x): return '; '.join(f"{p['portionDescription']}={p['gramWeight']:g}" for p in sorted(x['foodPortions'],key=lambda p:p['sequenceNumber']) if p['portionDescription']!='Quantity not specified')[:150]
T=[(set(re.findall(r'[a-z]+',x['description'].lower())),x) for x in L]
if __name__=='__main__':
    for q in sys.argv[1:]:
        w=q.lower().split(); r=[x for t,x in T if all(any(a.startswith(b) for a in t) for b in w)]; r.sort(key=lambda x:len(x['description'])); print('#',q,len(r)); 
        for x in r[:6]: print('  ',x['foodCode'],x['description'][:80],kc(x),'|',por(x))
