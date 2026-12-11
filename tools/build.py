import json,re
O='out/'
F={'carn':{1:'4070ec54-MENU_ETAPA_1-1',2:'0255ce81-ETAPA_2-1',3:'e9505851-ETAPA_3-1',4:'84b2a23d-ETAPA_4-1',6:'840fcf16-ETAPA_6-1'},
   'veg':{1:'3ebb2735-ETAPA_1___VEGETARIANO-1',2:'6013c448-ETAPA_2_VEGETARIANO',3:'337d52c5-ETAPA_3_VEGETARIANO_1',4:'2126dd59-ETAPA_4_VEGETARIANO',5:'6dce49b8-ETAPA_5_VEGETARIANO',6:'c7da107c-ETAPA_6_VEGETARIANO-1'}}
SH={'carn':{1:'7ce3a347-LISTA_DE_COMPRAS_ETAPA_1-1',4:'b223ad09-LISTA_DE_COMPRAS_ETAPA_4-1'},'veg':{2:'91703db4-LISTA_DE_COMPRAS_etapa_2_veg',4:'e51f8ad0-LISTA_DE_COMPRAS_etapa_4_veg',5:'e3e4fffb-LISTA_DE_COMPRAS_etapa_5_veg'}}
def cap(s):
  s=re.sub(r'\s+',' ',s).strip()
  return s[:1].upper()+s[1:].lower() if s.isupper() or sum(c.isupper() for c in s)>len(s)*.5 else s
def clean(p):
  p=re.sub(r'SALUDABLE\s*/\s*ANTIINFLAMATORIO','',p)
  ls=[l.strip() for l in p.split('\n') if l.strip() and not re.search(r'L I C|LIC\.? ?EN|^• ?$',l)]
  return ls
menus={'carn':{},'veg':{}};recipes={};guide={}
for diet in F:
  for st,f in F[diet].items():
    r=json.load(open(O+f+'.json'))
    days={}
    for d,v in r['days'].items():
      m=v.get('meals',{})
      days[int(d)]={'m':{k:cap(x) for k,x in m.items()},'i':cap(v.get('info','')) if v.get('info') else '','e':cap(v.get('ej','')) if v.get('ej') else ''}
    menus[diet][st]=days
    mode='g'
    for p in r['other']:
      ls=clean(p)
      if not ls: continue
      j=' '.join(ls).upper()
      if re.match(r'^MEN[ÚU]S? Y EJERCICIOS?$',j) : mode='x';continue
      if j.strip()=='RECETAS': mode='r';continue
      if mode=='x' and len(ls)<2: continue
      t=cap(ls[0]); body='\n'.join(ls[1:])
      if len(body)<20: continue
      if mode=='r' or mode=='x':
        k=t.upper()
        if k in recipes: recipes[k]['d'].add(diet); recipes[k]['s'].add(st)
        else: recipes[k]={'t':t,'b':body,'d':{diet},'s':{st}}
      elif mode=='g':
        k=t.upper()
        if k not in guide and not re.search(r'DESAF|BIENVENID',k): guide[k]={'t':t,'b':body}
r=json.load(open(O+'d43b5545-ETAPA_6_RECETAS-1.json'))
for p in r['other']:
  ls=clean(p)
  if len(ls)<2: continue
  t=cap(ls[0]);k=t.upper()
  if k not in recipes: recipes[k]={'t':t,'b':'\n'.join(ls[1:]),'d':{'carn','veg'},'s':{6}}
  else: recipes[k]['s'].add(6)
shop={'carn':{},'veg':{}}
for diet in SH:
  for st,f in SH[diet].items():
    r=json.load(open(O+f+'.json')); secs=[]
    for p in r['other']:
      ls=clean(p)
      if len(ls)<2 or re.search(r'Meal Prep|INICIO|Lista de alimentos|DESAF',' '.join(ls[:3]),re.I): continue
      items=[x for x in ls[1:] if len(x)<80]
      n=cap(ls[0])
      if secs and not any(k in n.upper() for k in ['VERDUL','CARNIC','SUPERM','DIET','LACT','ALMAC','FIAMB','PESCAD','GRANJA']):
        secs[-1]['it']+= [n]+items
      else: secs.append({'n':n,'it':items})
    shop[diet][st]=secs
ay=json.load(open(O+'da1d437d-AYUNO-1.json'))['other']
pas=json.load(open(O+'b51a367e-Recetario_Pascuas_-_Links-1.json'))['other']
out={'menus':menus,'recipes':[{'t':v['t'],'b':v['b'],'d':sorted(v['d']),'s':sorted(v['s'])} for v in recipes.values()],
 'guide':list(guide.values()),'shop':shop,'ayuno':'\n'.join('\n'.join(clean(p)) for p in ay if p.strip()),
 'pascuas':[ '\n'.join(clean(p)) for p in pas if len(p)>80]}
open('ketoapp/data.js','w').write('window.KETO_DATA='+json.dumps(out,ensure_ascii=False)+';')
print(len(out['recipes']),'recipes',len(out['guide']),'guide')
print([g['t'] for g in out['guide']])
print([x['t'] for x in out['recipes']])
for d in shop:
  for s in shop[d]: print(d,s,[(x['n'],len(x['it'])) for x in shop[d][s]])
