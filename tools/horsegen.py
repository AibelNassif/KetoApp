# Generador de sprites propios de caballo y potrillo para KetoDuo (estilo top-down tipo CraftPix).
# Hoja: cuadros de 48x48. Filas: 0-3 caminar (S,N,W,E) x6 · 4-7 quieto (S,N,W,E) x4 · 8-9 comer (W,E) x4.
import math, sys
from PIL import Image
F = 48; GROUND = 44

COATS = {
  'castano':  dict(B='#8b4c2c', M='#2a1a14', N='#b07a5c'),
  'alazan':   dict(B='#b9682f', M='#e7bf7e', N='#d79a6c'),
  'bayo':     dict(B='#c9a062', M='#2c1d16', N='#e2c494'),
  'tordillo': dict(B='#b9bdc7', M='#4b4f5e', N='#dcdfe6'),
  'moro':     dict(B='#3e3946', M='#1b1920', N='#5f5869'),
  'blanco':   dict(B='#e8e4dc', M='#b8b1a6', N='#f6f3ee'),
}
def hx(c): return tuple(int(c[i:i+2],16) for i in (1,3,5))
def mix(a,b,t): return tuple(round(a[i]*(1-t)+b[i]*t) for i in range(3))
def pal(coat):
  c = {k: hx(v) for k,v in COATS[coat].items()}; B = c['B']
  return {'B':B, 'L':mix(B,(255,240,220),.28), 'S':mix(B,(20,10,30),.28), 'F':mix(B,(20,10,30),.45), 'M':c['M'], 'm':mix(c['M'],(255,255,255),.18),
          'H':(52,38,32), 'N':c['N'], 'E':(24,16,14), 'O':mix(B,(10,5,10),.72)}

class G:
  def __init__(s): s.g = [[None]*F for _ in range(F)]
  def put(s,x,y,r):
    x,y = int(round(x)), int(round(y))
    if 0<=x<F and 0<=y<F: s.g[y][x] = r
  def ell(s,cx,cy,rx,ry,r):
    for y in range(F):
      for x in range(F):
        if ((x+.5-cx)/rx)**2 + ((y+.5-cy)/ry)**2 <= 1: s.g[y][x] = r
  def poly(s,pts,r):
    for y in range(F):
      for x in range(F):
        px,py = x+.5,y+.5; ins = False
        for i in range(len(pts)):
          (x1,y1),(x2,y2) = pts[i], pts[i-1]
          if (y1>py) != (y2>py) and px < (x2-x1)*(py-y1)/(y2-y1)+x1: ins = not ins
        if ins: s.g[y][x] = r
  def line(s,x0,y0,x1,y1,w,r):
    n = int(max(abs(x1-x0),abs(y1-y0))*2)+1
    for i in range(n+1):
      t = i/n; x = x0+(x1-x0)*t; y = y0+(y1-y0)*t
      for k in range(w): s.put(x+k-(w-1)/2, y, r)

def leg(g, hipx, hipy, footx, w, r, hoof=True, knee=0):
  # pata con rodilla: muslo hasta la mitad, caña recta hasta el casco
  ky = (hipy+GROUND)/2
  g.line(hipx, hipy, (hipx+footx)/2 + knee, ky, w+1, r)
  g.line((hipx+footx)/2 + knee, ky, footx, GROUND-1, w, r)
  if hoof:
    for k in range(w): g.put(footx+k-(w-1)/2, GROUND-1, 'H'); g.put(footx+k-(w-1)/2, GROUND-2, 'H')

# ---------- vista lateral (mirando a la derecha) ----------
def side(age, frame, mode):
  g = G(); a = age  # a=1 adulto, a=0 potrillo
  if a: body = dict(cx=22, cy=27, rx=11.5, ry=6.2); hip=(13,25); sh=(30,25); legtop=29; lw=2
  else: body = dict(cx=22, cy=29, rx=7.5, ry=4.3); hip=(16,28); sh=(27,28); legtop=31; lw=1
  # ciclo de paso: desplazamiento de cada pata (casco) por cuadro
  ph = frame/6*2*math.pi
  st = (lambda o: 3.2*math.sin(ph+o)) if mode=='walk' else (lambda o: 0)
  fx_far, fx_near = sh[0]+1+st(math.pi), sh[0]-1+st(0)
  bx_far, bx_near = hip[0]+1+st(0), hip[0]-1+st(math.pi)
  # patas lejanas (más oscuras)
  leg(g, sh[0]+1, legtop, fx_far, lw, 'F'); leg(g, hip[0]+1, legtop, bx_far, lw, 'F', knee=1)
  # cola
  sway = math.sin(ph if mode=='walk' else frame/4*2*math.pi)*1.2
  if a: g.line(9,22,6+sway,30,3,'M'); g.line(6+sway,30,7+sway,36,2,'M'); g.put(7+sway,37,'M')
  else: g.line(12,26,10+sway,31,2,'M')
  # cuerpo: barril + anca + pecho (musculatura del adulto)
  g.ell(body['cx'],body['cy'],body['rx'],body['ry'],'B')
  if a: g.ell(hip[0]+1,hip[1],6.5,6.6,'B'); g.ell(sh[0],sh[1]+.5,5.2,6.4,'B')
  else: g.ell(hip[0]+1,hip[1]+.5,4.2,4.3,'B'); g.ell(sh[0],sh[1]+.5,3.6,4.4,'B')
  if a: g.ell(hip[0]+1,hip[1]-2.5,3.2,1.6,'L'); g.ell(sh[0]-.5,sh[1]-1.5,2,2.2,'L'); g.line(body['cx']-6,body['cy']+4.6,body['cx']+5,body['cy']+4.6,1,'S')
  # cuello y cabeza
  if mode == 'eat':
    chew = frame % 2
    if a:
      g.poly([(28,21),(33,21),(38,33),(35,36),(31,30)], 'B')
      g.poly([(34,32),(39,31),(41,38+chew),(40,42+chew),(36,42+chew),(34,38)], 'B'); g.put(37,35,'E')
      for y in range(39,43): g.put(38,y+chew,'N'); g.put(39,y+chew,'N')
      g.line(29,20,34,29,2,'M')
    else:
      g.poly([(25,25),(29,25),(33,34),(31,37),(28,33)], 'B')
      g.poly([(30,33),(34,32),(36,39+chew),(35,42+chew),(31,42+chew),(30,38)], 'B'); g.put(33,35,'E')
      for y in range(39,42): g.put(34,y+chew,'N')
      g.line(26,25,30,30,1,'M')
  else:
    bob = (1 if mode=='walk' and frame%3==1 else 0)
    ear = 1 if mode=='idle' and frame==2 else 0
    if a:
      g.poly([(27,24),(33,23),(36,12+bob),(31,10+bob)], 'B')
      g.poly([(31,8+bob),(35,7+bob),(41,11+bob),(42,15+bob),(38,16+bob),(33,13+bob),(31,12+bob)], 'B')
      g.put(33,5+bob+ear,'B'); g.put(33,6+bob,'B'); g.put(34,6+bob,'B')
      g.put(37,10+bob,'E')
      for (x,y) in [(39,12),(40,12),(40,13),(41,13),(41,14),(40,14),(39,15),(40,15)]: g.put(x,y+bob,'N')
      g.put(41,14+bob,'E')
      for i in range(13): g.line(30-i*.12, 9+bob+i*1.05, 29-i*.2, 9+bob+i*1.05, 1, 'M')  # crin
      g.put(32,8+bob,'M'); g.put(33,8+bob,'M'); g.put(31,9+bob,'M')
    else:
      g.poly([(25,27),(29,27),(31,19+bob),(27,18+bob)], 'B')
      g.poly([(27,15+bob),(31,14+bob),(36,18+bob),(36,21+bob),(32,21+bob),(27,19+bob)], 'B')
      g.put(28,12+bob+ear,'B'); g.put(28,13+bob,'B'); g.put(29,13+bob,'B'); g.put(30,13+bob,'B')
      g.put(32,17+bob,'E')
      for (x,y) in [(34,19),(35,19),(35,20),(34,20)]: g.put(x,y+bob,'N')
      for i in range(7): g.put(26-i*.1, 17+bob+i*1.2, 'M')  # crin cortita
  # patas cercanas
  leg(g, sh[0]-1, legtop-1, fx_near, lw, 'B'); leg(g, hip[0]-1, legtop-1, bx_near, lw, 'B', knee=1)
  return g

# ---------- vista de frente (S) y de atrás (N) ----------
def front(age, frame, mode, back=False):
  g = G(); a = age; ph = frame/6*2*math.pi
  lift = (lambda o: max(0, 2*math.sin(ph+o))) if mode=='walk' else (lambda o: 0)
  cx = 24
  if a: legx = [18,21,27,30]; legtop = 30; lw = 2
  else: legx = [20,23,25,28]; legtop = 32; lw = 1
  # patas traseras (lejanas en vista frontal) más oscuras
  far = [1,2] if not back else [0,3]
  for i,x in enumerate(legx):
    r = 'F' if (i in (1,2)) else 'B'
    up = lift(0 if i in (0,2) else math.pi)
    g.line(x, legtop, x, GROUND-1-up, lw if r=='B' else 1, r)
    for k in range(lw): g.put(x+k-(lw-1)/2, GROUND-1-up, 'H'); g.put(x+k-(lw-1)/2, GROUND-2-up, 'H')
  if a: g.ell(cx, 27, 8.6, 7, 'B'); (not back) and g.ell(cx, 24, 4, 2, 'L')
  else: g.ell(cx, 29, 5, 4.5, 'B')
  if not back:
    bob = 1 if mode=='walk' and frame%3==1 else 0
    if a:
      g.poly([(18.5,26),(29.5,26),(28,14+bob),(20,14+bob)], 'B')          # cuello/pecho
      g.poly([(19.5,7+bob),(28.5,7+bob),(28,16+bob),(26.5,21+bob),(21.5,21+bob),(20,16+bob)], 'B')  # cabeza
      g.put(20,4+bob,'B'); g.put(20,5+bob,'B'); g.put(28,4+bob,'B'); g.put(28,5+bob,'B')
      g.put(21,10+bob,'E'); g.put(27,10+bob,'E')
      for y in range(16,21):
        for x in range(22,27): g.put(x,y+bob,'N')
      g.put(23,19+bob,'E'); g.put(25,19+bob,'E')
      for x in range(22,27): g.put(x,6+bob,'M')
      g.put(23,7+bob,'M'); g.put(24,8+bob,'M'); g.put(25,7+bob,'M')
    else:
      g.poly([(22,29),(26,29),(26,20+bob),(22,20+bob)], 'B')
      g.poly([(20.5,12+bob),(27.5,12+bob),(27,20+bob),(25.5,23+bob),(22.5,23+bob),(21,20+bob)], 'B')
      g.put(21,10+bob,'B'); g.put(21,11+bob,'B'); g.put(27,10+bob,'B'); g.put(27,11+bob,'B')
      g.put(22,16+bob,'E'); g.put(26,16+bob,'E')
      for y in range(20,23):
        for x in range(23,26): g.put(x,y+bob,'N')
      g.put(23,12+bob,'M'); g.put(24,13+bob,'M'); g.put(25,12+bob,'M')
  else:
    sway = math.sin(ph if mode=='walk' else frame/4*2*math.pi)
    if a:
      g.poly([(21,22),(27,22),(26.5,10),(21.5,10)], 'B'); g.put(21,8,'B'); g.put(27,8,'B'); g.put(21,9,'B'); g.put(27,9,'B')
      for y in range(9,22): g.put(24,y,'M'); g.put(23,y,'M')
      g.ell(cx, 27, 9.2, 7.2, 'B'); g.ell(cx-4, 23, 2.5, 1.5, 'L'); g.ell(cx+4, 23, 2.5, 1.5, 'L')
      g.line(24,24,24+sway,37,3,'M'); g.line(24+sway,37,24+sway,39,2,'M')
    else:
      g.poly([(22,25),(26,25),(26,15),(22,15)], 'B'); g.put(22,13,'B'); g.put(26,13,'B'); g.put(22,14,'B'); g.put(26,14,'B')
      for y in range(15,25): g.put(24,y,'M')
      g.ell(cx, 29, 5.5, 4.8, 'B')
      g.line(24,28,24+sway*.6,34,2,'M')
  return g

# ---------- sombreado + contorno + sombra ----------
def render(g, P):
  im = Image.new('RGBA', (F,F), (0,0,0,0)); px = im.load(); a = g.g
  # sombra en el piso
  for y in range(F):
    for x in range(F):
      if ((x+.5-24)/13)**2 + ((y+.5-GROUND)/2.6)**2 <= 1: px[x,y] = (0,0,0,55)
  body = lambda r: r in ('B','L','S','F','N')
  out = [[r for r in row] for row in a]
  for y in range(F):
    for x in range(F):
      r = a[y][x]
      if r == 'B':
        up = a[y-1][x] if y>0 else None; dn = a[y+1][x] if y<F-1 else None; dn2 = a[y+2][x] if y<F-2 else None
        if up is None or up in ('M',): out[y][x] = 'L'
        elif dn is None or dn == 'H' or (dn2 is None and y > 24): out[y][x] = 'S'
      if r == 'M':
        up = a[y-1][x] if y>0 else None
        if up is None: out[y][x] = 'm'
  for y in range(F):
    for x in range(F):
      r = out[y][x]
      if r is None:
        if any(0<=x+dx<F and 0<=y+dy<F and out[y+dy][x+dx] is not None for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))):
          px[x,y] = P['O'] + (255,)
      else:
        px[x,y] = P[r] + (255,)
  return im

def sheet(coat, age):
  P = pal(coat); sh = Image.new('RGBA', (6*F, 10*F), (0,0,0,0))
  def place(im, col, row): sh.alpha_composite(im, (col*F, row*F))
  for f in range(6):
    place(render(front(age,f,'walk'),P), f, 0); place(render(front(age,f,'walk',True),P), f, 1)
    e = render(side(age,f,'walk'),P); place(e.transpose(Image.FLIP_LEFT_RIGHT), f, 2); place(e, f, 3)
  for f in range(4):
    place(render(front(age,f,'idle'),P), f, 4); place(render(front(age,f,'idle',True),P), f, 5)
    e = render(side(age,f,'idle'),P); place(e.transpose(Image.FLIP_LEFT_RIGHT), f, 6); place(e, f, 7)
    e = render(side(age,f,'eat'),P); place(e.transpose(Image.FLIP_LEFT_RIGHT), f, 8); place(e, f, 9)
  return sh

if __name__ == '__main__':
  out = sys.argv[1]
  for coat in COATS:
    sheet(coat, 1).save(f'{out}/Horse_{coat}.png'); sheet(coat, 0).save(f'{out}/Foal_{coat}.png')
