import sys,re,json; sys.argv=['x']; exec(open('find.py').read())
B={x['foodCode']:x for x in L}; K=lambda c: float(kc(B[c]))
def f(*w): # shortest name holding every word
    r=[x for t,x in T if all(any(a.startswith(b) for a in t) for b in w)]; r.sort(key=lambda x:len(x['description'])); return r[0]['foodCode'] if r else None
C=dict(bean='41302020',chk='41302020',oni='99997510',bun='51154100',pot='99997100',pnut='42111000',sev='71200010',oil='82101000',sug='91101010',lent='41305000',tom='99997410',crm='12130100',but='81100500',coc='42106000',chk2='24102020',pan='14110050',spi='99997210',yog='11411100',caul='99997535',milk='11111000',kid='41105990',goat='23150100',fish='99992600',eggb='31103010',egg2='31103010',ghee='81204000',cond='11220000',cmilk='42401010',car='99997310',rice='56205008',cabb='99997530',ban='63107010',app='63101000',pap='63133010',grp='63123000',ora='61119010',ice='13110100',tend='21103180',dark='91705300',lob='26311110',mus='26313110',ric='14201500',oct='26205110',fries='71400990',bac='22600200',okra='75220011',may='83107000',chz='14104100',liv='25112200',oat='56202960',corn='57134000',peas='75224030',w=None,ham='22311000',meat='21500100',snail='26321110')
X=dict(tapi=358,tofu=144,besan=387,flour=364,semo=360,rflour=366,puff=402,verm=371,mdry=496,jag=380,chkd=387)  # USDA SR Legacy, dry: chickpea flour, wheat flour, semolina, rice flour, puffed rice, vermicelli (as dry pasta), whole milk powder, brown sugar for jaggery
F=dict(egg=('eggplant','cooked','no','fat'),chil=('peppers','raw'),cuc=('cucumber','raw'),bread=('bread','white'),jam=('jam',),noo=('pasta','cooked'),beet=('beets','cooked'),moz=('mozzarella',),tort=('tortilla','flour'),frank=('frankfurter',),shr=('shrimp','steamed'),pork=('pork','roast'),stk=('beef','steak','lean'),rib=('beef','roast'))
for k,w in F.items():
    c=f(*w); C[k]=c
print({k:(v,B[v]['description'][:44],K(v)) for k,v in C.items() if v and v in B and k in list(F)+['bac','liv','kid','peas']}); print('missing codes',[k for k,v in C.items() if v and v not in B],[k for k in F if not C[k]])
SP={'mix':['27213010','27243100','58160000']}
O=[];bad=[]
SAY={}
for l in list(open('dishes.txt'))+list(open('more.txt')):
    if l[0]=='#' or not l.strip(): continue
    p=[a.strip() for a in l.split('|')]; n,s,sp,am=p[:4]
    if len(p)>4: SAY[n]=p[4]
    try:
        toks=[t for t in s.split() if not t.endswith('x')]; src='recipe'
        if s in SP: k=sum(map(K,SP[s]))/len(SP[s]); src='USDA'
        elif toks and '*' in toks[0]:
            tot=0;kk=0
            for t in toks:
                a,g=t.split('*'); g=float(g); tot+=g
                kk+=g*(0 if a=='w' else X[a] if a in X else K(C.get(a,a)))/100
            k=kk/tot*100
            if abs(tot-100)>6: bad.append((n,'adds up to',tot))
        else: k=K(toks[0]); src='USDA'
    except Exception as e: bad.append((n,repr(e),s)); continue
    A=[[a.rsplit('=',1)[0].strip(),float(a.rsplit('=',1)[1])] for a in am.split(';')]
    O.append(dict(n=n,k=round(k),s=int(sp),a=A,src=src))
print('dishes',len(O),'bad',bad)
src=open('../eye.py').read(); i=src.index('IND = {'); exec(src[i:src.index('\n}',i)+2] if '\n}' in src[i:i+20000] and src[i:].index('\n}')<src[i:].index('\nNAMES') else src[i:src.index('\nNAMES',i)])
for o in O: o['say']=SAY.get(o['n']) or IND.get(o['n']) or o['n']
no=[x.strip() for x in open('notfood.txt') if x.strip()]
json.dump(dict(food=O,no=no),open('foods.json','w'),ensure_ascii=False); print('own words',sum(o['say']!=o['n'] for o in O),'not food',len(no))
d=[o['n'] for o in O]; print('twice',{x for x in d if d.count(x)>1})
for o in O: print('%-24s %4d  %s'%(o['n'],o['k'],'; '.join('%s %d'%(a,round(g*o['k']/100)) for a,g in o['a'][:2])))
# the table as the app reads it: name | kcal in 100 g | how far off, % | amounts | 1 = from a plain recipe, 0 = straight from the USDA table
fmt=lambda g: ('%g'%g)
rows=['|'.join([o['n'],str(o['k']),str(o['s']),';'.join(f'{a}={fmt(g)}' for a,g in o['a']),'1' if o['src']=='recipe' else '0']) for o in O]
open('food-table.js','w').write('''/* What a dish has in it, for Photo to calories (food.js): name | kcal in 100 g | how far off it can be, % | the usual amounts in grams | 1 = a plain recipe.
   Worked out from the USDA's public table of foods as eaten (FNDDS 2021-2023, public domain): straight from it, or, for a dish it does not
   have, from a plain recipe of foods it does have (1). Averages: a cook's hand with the oil changes them. Made by ai-lab/food/table/make.py. */
var FOOD_TABLE = `'''+'\n'.join(rows)+'`;\n')
