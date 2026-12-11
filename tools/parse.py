import pdfplumber,re,json,sys
LAB={'MERIENDA/CENA','DESAYUNO','ALMUERZO','MERIENDA','CENA','COLACIÓN','COLACION','MEDIA'}
HDR=re.compile(r'PROGRAMA DE|^ALIMENTACIÓN|KETO/ANTI|Salazar|Agustina|LIC\.?\s*EN NUTRI|L I C|MENÚ \+ EJERCICIO|^ALIMENTACIÓN Salazar',re.I)
def lines_of(words):
  words=sorted(words,key=lambda w:(round(w['top']/6),w['x0']))
  out=[]
  for w in words:
    if out and abs(out[-1]['top']-w['top'])<6: out[-1]['t']+=' '+w['text']
    else: out.append({'top':w['top'],'t':w['text']})
  return out
def parse(path):
  pdf=pdfplumber.open(path); days={}; pages=[]
  for i,p in enumerate(pdf.pages):
    ws=p.extract_words()
    txt=p.extract_text() or ''
    m=re.search(r'D[ÍI]A\s*(\d+)',txt)
    labs=[w for w in ws if w['text'].upper().strip(':') in LAB and w['x0']<160]
    body=[l for l in lines_of(ws) if not HDR.search(l['t'])]
    if m and labs:
      d=int(m.group(1))
      dw=[w for w in ws if re.match(r'D[ÍI]A$',w['text'])]
      dt=dw[0]['top'] if dw else -99
      cont=[w for w in ws if w not in labs and w['top']>120 and abs(w['top']-dt)>6 and w['x0']>=100]
      cl=lines_of(cont)
      blocks=[]
      for l in cl:
        if blocks and l['top']-blocks[-1]['end']<32: blocks[-1]['ls'].append(l['t']); blocks[-1]['end']=l['top']
        else: blocks.append({'start':l['top'],'end':l['top'],'ls':[l['t']]})
      meals={}
      for lb in sorted(labs,key=lambda w:w['top']):
        y=lb['top']
        bi=min(range(len(blocks)),key=lambda i:0 if blocks[i]['start']-25<=y<=blocks[i]['end']+25 else min(abs(y-blocks[i]['start']),abs(y-blocks[i]['end']))) if blocks else None
        if bi is None: continue
        name=lb['text'].upper().strip(':')
        meals[name]=' '.join(blocks[bi]['ls'])
      days.setdefault(d,{}).setdefault('meals',{}).update(meals)
    elif m and re.search(r'EJERCICIO',txt) and not re.search(r'INFORMACI',txt):
      d=int(m.group(1)); t=' '.join(l['t'] for l in body if not re.match(r'D[ÍI]A \d+$|EJERCICIO$',l['t']))
      days.setdefault(d,{})['ej']=t
    elif m and re.search(r'INFORMACI',txt):
      d=int(m.group(1)); t=' '.join(l['t'] for l in body if not re.match(r'.*D[ÍI]A \d+|INFORMACI|IMPORTANTE$',l['t']))
      days.setdefault(d,{})['info']=t
    else:
      pages.append(' \n'.join(l['t'] for l in body))
  return {'days':days,'other':pages}
if __name__=='__main__':
  r=parse(sys.argv[1]); json.dump(r,open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
  for d in sorted(r['days']): print(d, json.dumps(r['days'][d].get('meals'),ensure_ascii=False)[:400])
  print('other pages',len(r['other']))
