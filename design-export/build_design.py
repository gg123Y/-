from pathlib import Path
from html import escape
import base64, math, re, sys, json, zipfile
import xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'tooling'))
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

OUT=ROOT/'HappyFit-SVG'
for name in ['01-mockups','02-wireframes']: (OUT/name).mkdir(parents=True,exist_ok=True)
BG='#F5EFE6';INK='#141414';LIME='#C6FF3D';VIOLET='#7B5EFF';PINK='#FF5C8A';SKY='#8ED5FF';ORANGE='#FF8A3D';CARD='#FFFDF7';MUTED='#655F53'
SAGE='#85967F';PALE='#B7EDA9';FOREST='#1D2A14'
fonts={}
base=TTFont(ROOT/'assets/Manrope.ttf')
for weight in [400,600,700,800]: fonts[('Manrope',weight)]=instantiateVariableFont(base,{'wght':weight},inplace=False)
fonts[('Georgia',400)]=TTFont('C:/Windows/Fonts/georgiai.ttf')
def font(family='Manrope',weight=400): return fonts.get((family,weight),fonts[('Manrope',400)])
def measure(value,size=14,weight=400,family='Manrope',spacing=0):
 f=font(family,weight);cmap=f.getBestCmap();units=f['head'].unitsPerEm
 return sum(f['hmtx'][cmap.get(ord(c),'space')][0]/units*size+spacing for c in value)-spacing

ICONS={
 'arrow':'M4 12h16m-6-6 6 6-6 6','back':'M20 12H4m6-6-6 6 6 6','plus':'M12 4v16M4 12h16','close':'m6 6 12 12M18 6 6 18',
 'heart':'M20 6Q16 1 12 7Q8 1 3 6Q0 10 5 15L12 22 20 14Q25 9 20 6Z','play':'m9 5 11 7-11 7Z',
 'diary':'M5 3h14v19H5zM9 1v4M15 1v4M8 10h8M8 14h8M8 18h5','chart':'M3 3v18h18M7 16l5-7 4 3 5-8',
 'user':'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 8 0 0 1 16 0v2','smile':'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M7 14q5 8 10 0M8 8h.1M16 8h.1',
 'dumbbell':'M2 8v8M6 5v14M18 5v14M22 8v8M6 12h12','medal':'m7 2 5 8 5-8M4 2l5 9m11-9-5 9M18 16a6 6 0 1 1-12 0 6 6 0 0 1 12 0m-6-3v6m-3-3h6',
 'check':'m4 12 5 5L20 6','trash':'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7','copy':'M8 8h13v13H8zM16 8V3H3v13h5',
 'clock':'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2','spark':'m12 1 2 8 8 3-8 2-2 9-3-9-8-2 8-3 3-8Z','filter':'M3 5h18M6 12h12M9 19h6M7 3v4m10 3v4m-5 3v4',
 'bolt':'m13 2-9 12h7l-1 8 10-13h-7l1-7Z','edit':'m15 3 6 6-12 12H3v-6L15 3Zm-3 3 6 6'
}
photos={p.stem:base64.b64encode(p.read_bytes()).decode() for p in (ROOT/'assets').glob('*.jpg')}

class Canvas:
 def __init__(self,height,wire=False,title='HappyFit'):
  self.height=height;self.wire=wire;self.parts=[];self.counter=0;self.title=title
  self.r(0,0,1440,height,BG,stroke=None,role='background')
 def color(self,c,role=''):
  if not self.wire:return c
  if c in ['none','transparent',None]:return c
  if c in [SAGE,PALE,FOREST]:return c
  if role=='background':return '#FFFFFF'
  if role=='dark':return FOREST
  if role=='header':return SAGE
  if c in [INK,MUTED,VIOLET]:return SAGE
  if c in [LIME,PINK,SKY,ORANGE]:return PALE
  return '#FFFFFF'
 def r(self,x,y,w,h,fill=CARD,stroke=INK,sw=2,rx=0,role='',shadow=False):
  if shadow and not self.wire:self.parts.append(f'<rect x="{x+4}" y="{y+4}" width="{w}" height="{h}" fill="{INK}"/>')
  self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{self.color(fill,role)}" stroke="{self.color(stroke) if stroke else "none"}" stroke-width="{sw}"/>')
 def line(self,x1,y1,x2,y2,color=INK,width=2):self.parts.append(f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{self.color(color)}" stroke-width="{width}" fill="none"/>')
 def circle(self,x,y,r,fill=LIME,stroke=INK,sw=2):self.parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{self.color(fill)}" stroke="{self.color(stroke) if stroke else "none"}" stroke-width="{sw}"/>')
 def text(self,x,y,value,size=14,weight=400,fill=INK,family='Manrope',spacing=0,anchor='start'):
  value=str(value);width=measure(value,size,weight,family,spacing)
  if self.wire:
   start=x-width/2 if anchor=='middle' else x-width if anchor=='end' else x
   self.r(start,y-size*.72,max(8,width),max(4,size*.43),'#FFFFFF' if fill=='#FFFFFF' else PALE if fill==LIME else FOREST if weight>=700 else SAGE,stroke=None)
  else:self.parts.append(f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" font-weight="{weight}" letter-spacing="{spacing}" text-anchor="{anchor}" fill="{fill}">{escape(value)}</text>')
  return width
 def lines(self,x,y,lines,size=14,gap=24,**kwargs):
  for i,line in enumerate(lines):self.text(x,y+i*gap,line,size,**kwargs)
 def icon(self,name,x,y,size=24,color=INK):
  if self.wire:self.r(x,y,size,size,SAGE,stroke=None);return
  self.parts.append(f'<g transform="translate({x} {y}) scale({size/24})"><path d="{ICONS.get(name,ICONS["smile"])}" fill="none" stroke="{color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>')
 def group(self,name,rotate=0,cx=0,cy=0):self.parts.append(f'<g id="{name}"'+(f' transform="rotate({rotate} {cx} {cy})"' if rotate and not self.wire else '')+'>')
 def end(self):self.parts.append('</g>')
 def image(self,name,x,y,w,h):
  if self.wire:
   self.r(x,y,w,h,PALE,stroke=None);self.line(x,y,x+w,y+h,'#FFFFFF',1.5);self.line(x+w,y,x,y+h,'#FFFFFF',1.5)
  else:
   self.counter+=1;clip='photo-'+str(self.counter)
   self.parts.append(f'<defs><clipPath id="{clip}"><rect x="{x}" y="{y}" width="{w}" height="{h}"/></clipPath></defs><image x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#{clip})" xlink:href="data:image/jpeg;base64,{photos[name]}"/>')
 def button(self,x,y,label,kind='ghost',width=None,icon='arrow',height=48):
  width=width or measure(label,13,800)+58
  fill=INK if kind=='primary' else LIME if kind=='sticker' else PINK if kind=='pink' else 'none'
  self.r(x,y,width,height,fill,shadow=kind in ['sticker','pink'],role='dark' if kind=='primary' else '')
  self.text(x+18,y+height/2+4,label,13,800,LIME if kind=='primary' else INK)
  if icon:self.icon(icon,x+width-34,y+height/2-9,18,LIME if kind=='primary' else INK)
  return width
 def chip(self,x,y,label,fill=BG,selected=False):
  width=measure(label,11,700)+24+(14 if selected else 0)
  self.r(x,y,width,28,LIME if selected else fill,sw=1,rx=14)
  if selected:self.icon('check',x+8,y+7,13)
  self.text(x+12+(14 if selected else 0),y+18,label,11,700)
  return width
 def field(self,x,y,w,label,value='',height=50,textarea=False):
  self.text(x,y,label,12,800);self.r(x,y+12,w,height,CARD,sw=1.5)
  if value:self.text(x+14,y+42,value,12 if w<240 else 14,400,MUTED)
 def eyebrow(self,x,y,value):
  self.circle(x+4,y-4,4,INK,stroke=None);self.text(x+20,y,value,11,800,spacing=1.2)
 def logo(self,x,y):
  if self.wire:self.r(x,y,155,34,'#DDDDDD',stroke=None);return
  self.r(x,y,42,42,LIME,stroke=None,rx=10);self.icon('dumbbell',x+5,y+5,32);self.text(x+52,y+32,'happyfit.',31,800,spacing=-1.6)
 def header(self,active='',signed=False):
  self.r(0,0,1440,94,BG,stroke=None,role='header' if self.wire else '');self.line(0,94,1440,94)
  self.logo(60,25)
  for label,x,key in [('Упражнения',564,'catalog'),('Дневник',719,'diary'),('Прогресс',840,'progress')]:
   if active==key and not self.wire:self.r(x-5,53,measure(label,12,700)+10,7,LIME,stroke=None)
   self.text(x,53,label,12,700,fill='#FFFFFF' if self.wire else INK)
  if signed:self.icon('user',1090,35,20);self.text(1118,51,'Алексей',12,700);self.button(1210,24,'Мой дневник','sticker',170)
  else:self.text(1088,52,'Войти',12,700);self.button(1172,24,'Присоединиться','sticker',208)
 def footer(self,y):
  self.r(0,y,1440,self.height-y,BG,stroke=None,role='dark' if self.wire else '');self.line(0,y,1440,y)
  self.logo(60,y+38)
  for label,x in [('Упражнения',840),('Дневник',1005),('Прогресс',1120),('Профиль',1255)]:self.text(x,y+62,label,12,700,'#FFFFFF' if self.wire else INK)
  self.line(60,y+113,1380,y+113,'#CFC8BC',1)
  self.text(60,y+145,'© 2026 HappyFit. Движение в удовольствие.',11,400,MUTED)
  self.text(825,y+145,'Слушайте своё тело. Техника важнее веса.',11,400,MUTED)
 def heading(self,kicker,title,y=155):self.eyebrow(60,y,kicker);self.text(60,y+90,title,80,800,spacing=-4)
 def card(self,x,y,w,title,muscle,equipment,level='Начальный',photo='training',secondary=''):
  self.group('exercise-'+re.sub('[^a-z0-9]','',str(self.counter)));self.r(x,y,w,330,CARD)
  self.image(photo,x+2,y+2,w-4,192);self.line(x,y+194,x+w,y+194)
  self.r(x+16,y+16,105 if level!='Продвинутый' else 130,26,LIME if level=='Начальный' else SKY if level=='Средний' else PINK,sw=1)
  self.text(x+25,y+33,level.upper(),9,800)
  self.circle(x+w-33,y+160,19,CARD);self.icon('play',x+w-43,y+150,20)
  self.text(x+20,y+230,title,19,800,spacing=-.5)
  chip=self.chip(x+20,y+248,muscle)
  if secondary:self.chip(x+28+chip,y+248,secondary)
  self.line(x+20,y+291,x+w-20,y+291,'#D8D1C5',1);self.text(x+20,y+314,equipment,11,400,MUTED);self.icon('clock',x+w-74,y+301,15);self.text(x+w-52,y+313,'2 мин',10,400,MUTED);self.end()
 def save(self,name):
  raw=f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1440" height="{self.height}" viewBox="0 0 1440 {self.height}"><title>{escape(self.title)}</title>'+''.join(self.parts)+'</svg>'
  if not self.wire:raw=outline(raw)
  target=OUT/('02-wireframes' if self.wire else '01-mockups')/name
  target.write_text(raw,encoding='utf-8');return target

def outline(source):
 ns='http://www.w3.org/2000/svg';ET.register_namespace('',ns);ET.register_namespace('xlink','http://www.w3.org/1999/xlink')
 root=ET.fromstring(source)
 for parent in root.iter():
  for node in list(parent):
   if node.tag!=f'{{{ns}}}text':continue
   value=node.text or '';a=node.attrib;size=float(a.get('font-size',14));weight=int(a.get('font-weight',400));family=a.get('font-family','Manrope');space=float(a.get('letter-spacing',0));f=font(family,weight);gs=f.getGlyphSet();cmap=f.getBestCmap();scale=size/f['head'].unitsPerEm
   x=float(a.get('x',0));y=float(a.get('y',0));w=measure(value,size,weight,family,space)
   if a.get('text-anchor')=='middle':x-=w/2
   elif a.get('text-anchor')=='end':x-=w
   pen=SVGPathPen(gs)
   for char in value:
    glyph=cmap.get(ord(char),'space');gs[glyph].draw(TransformPen(pen,(scale,0,0,-scale,x,y)));x+=f['hmtx'][glyph][0]*scale+space
   g=ET.Element(f'{{{ns}}}g',{'aria-label':value});title=ET.SubElement(g,f'{{{ns}}}title');title.text=value
   ET.SubElement(g,f'{{{ns}}}path',{'d':pen.getCommands(),'fill':a.get('fill',INK)})
   index=list(parent).index(node);parent.remove(node);parent.insert(index,g)
 return ET.tostring(root,encoding='unicode')

def home(wire=False):
 c=Canvas(2770,wire,'HappyFit — главная' if not wire else 'HappyFit — прототип главной');c.header()
 c.eyebrow(60,151,'ТВОЁ ТЕЛО. ТВОЙ ТЕМП. ТВОИ ПРАВИЛА.')
 c.text(60,269,'ПОТЕЙ',104,800,spacing=-7);c.text(60,374,'С',104,800,spacing=-7);c.text(142,374,'улыбкой',124,400,VIOLET,'Georgia',-5)
 c.text(60,479,'КАЖДЫЙ ДЕНЬ',98,800,spacing=-6.9);c.icon('smile',614,193,62)
 c.lines(60,540,['Меньше «надо», больше «хочу». Находи упражнения,','собирай тренировки и замечай, как становишься','сильнее. В своём ритме.'],13,24)
 c.button(60,620,'Смотреть упражнения','primary',230);c.button(308,620,'Начать дневник','ghost',193,'plus')
 for i,col in enumerate([SKY,PINK,LIME,SKY]):c.circle(77+i*22,717,14,col);c.icon('smile',68+i*22,708,18)
 c.text(179,715,'Сильнее вместе.',11,800);c.text(179,733,'Для новичков, любителей и тебя.',10,400,MUTED)
 c.group('hero-photo-main',7,1140,330);c.r(980,170,380,402,CARD,shadow=True);c.image('hero',992,182,356,340);c.text(994,550,'ДВИЖЕНИЕ — ЭТО ЖИЗНЬ',10,800);c.text(1263,550,'HF / 01',10,800);c.end()
 c.group('hero-photo-secondary',-8,935,500);c.r(805,415,312,246,CARD,shadow=True);c.image('gym',815,425,292,190);c.text(819,642,'ТВОЙ ЛИЧНЫЙ РЕКОРД',10,800);c.end()
 if not wire:
  pts=[]
  for i in range(24):
   a=i*math.pi/12-math.pi/2;r=76 if i%2==0 else 59;pts.append(f'{867+math.cos(a)*r},{230+math.sin(a)*r}')
  c.parts.append(f'<polygon points="{" ".join(pts)}" fill="{LIME}"/>')
 else:c.r(794,155,140,140,PALE,stroke=None)
 c.text(867,220,'100%',31,800,anchor='middle');c.text(867,243,'твоего',12,800,anchor='middle');c.text(867,260,'настроения',12,800,anchor='middle')
 c.group('hero-sticker',7,1300,587);c.r(1218,562,165,67,VIOLET,shadow=True);c.lines(1233,585,['НЕ ИДЕАЛЬНО.','ЗАТО В КАЙФ.'],11,17,weight=800,fill='#FFFFFF');c.end()
 c.text(1194,693,'просто начни.',24,400,INK,'Georgia');c.text(1194,718,'остальное придёт',24,400,INK,'Georgia');c.icon('back',1220,731,42)
 c.r(0,795,1440,66,LIME)
 c.text(30,838,'ТЯНИ  ✳  ПРИСЕДАЙ  ✳  ЖМИ  ✳  БЕГИ  ✳  НЕ СДАВАЙСЯ  ✳  ДЫШИ  ✳  ТЯНИ  ✳  ПРИСЕДАЙ',25,800,spacing=-.7)
 c.eyebrow(60,936,'БЕЗ ЛИШНЕГО. ВСЁ ПО ДЕЛУ.');c.text(60,994,'ТВОЙ ФИТНЕС.',49,800,spacing=-2);c.text(60,1049,'ТВОЁ',49,800,spacing=-2);c.text(217,1049,'счастливое место.',58,400,INK,'Georgia',-1.8);c.text(1135,1035,'здесь всё для тебя',24,400,VIOLET,'Georgia')
 cards=[(60,1090,648,VIOLET,'dumbbell',['28 движений.','Бесконечно возможностей.'],'От первого приседа до нового рекорда.'),(726,1090,318,LIME,'play',['Сначала техника.'],'Видео и понятные шаги.'),(1062,1090,318,PINK,'diary',['Твой умный','дневник'],'Подходы и маленькие победы.'),(60,1326,318,SKY,'chart',['Прогресс на виду'],'Усилия, которые видно.'),(396,1326,312,ORANGE,'medal',['Рекорды — твои'],'Только ты и твой вчера.'),(726,1326,654,CARD,'smile',['Хорошие привычки.','Бесплатно навсегда.'],'Просто ты и движение.')]
 for x,y,w,col,ico,lines,caption in cards:
  c.r(x,y,w,218,col);c.icon(ico,x+24,y+22,35,LIME if col==VIOLET else INK);c.lines(x+24,y+113,lines,27,31,weight=800,fill='#FFFFFF' if col==VIOLET else INK,spacing=-.8);c.text(x+24,y+190,caption,11,400,'#FFFFFF' if col==VIOLET else INK)
 c.eyebrow(60,1630,'НАЙДИ СВОЁ ДВИЖЕНИЕ');c.text(60,1695,'НАЧНЁМ С БАЗЫ',53,800,spacing=-2);c.text(1232,1683,'Весь каталог',13,800);c.icon('arrow',1354,1667,24)
 for x,t,m,e,p,l in [(60,'Приседания со штангой','Ноги','Штанга','training','Средний'),(508,'Жим штанги лёжа','Грудь','Штанга','equipment','Средний'),(956,'Становая тяга','Спина','Штанга','gym','Продвинутый')]:c.card(x,1735,424,t,m,e,l,p)
 c.eyebrow(60,2160,'БОЛЬШИЕ ПЕРЕМЕНЫ С МАЛЕНЬКОГО ШАГА');c.text(60,2220,'ПРОСТО. КАК',49,800,spacing=-2);c.text(421,2220,'раз, два, три.',59,400,INK,'Georgia',-1)
 for i,(x,title,lines) in enumerate([(60,'Найди своё упражнение',['Выбирай по мышцам и уровню.','Посмотри технику — и вперёд.']),(508,'Собери тренировку',['Запиши подходы, вес и повторы.','Всё важное — в твоём дневнике.']),(956,'Замечай свой прогресс',['Личные рекорды и графики покажут:','твои усилия не проходят зря.'])]):
  c.line(x,2260,x+424,2260);c.text(x,2340,f'0{i+1}',70,800,VIOLET,spacing=-4);c.text(x,2388,title,22,800,spacing=-.6);c.lines(x,2420,lines,12,22,fill=MUTED)
 c.r(60,2490,1320,110,LIME);c.text(90,2558,'НУ ЧТО, ПОГНАЛИ?',44,800,spacing=-2);c.button(1080,2521,'Зарегистрироваться','primary',270)
 c.footer(2620);return c

def catalog(wire=False):
 c=Canvas(1800,wire,'HappyFit — каталог упражнений');c.header('catalog');c.heading('БИБЛИОТЕКА ДВИЖЕНИЯ','УПРАЖНЕНИЯ');c.text(1196,234,'найди своё',25,400,VIOLET,'Georgia')
 c.r(60,304,235,1005,CARD);c.text(82,345,'Твой выбор',25,800,spacing=-.7);c.field(82,381,191,'Найти упражнение','Название упражнения…')
 y=494
 for heading,items in [('Группа мышц',['Грудь','Спина','Плечи','Бицепс','Трицепс','Ноги','Пресс','Ягодицы']),('Оборудование',['Штанга','Гантели','Турник','Брусья','Тренажёр','Гири','Резинки','Вес тела']),('Твой уровень',['Начальный','Средний','Продвинутый'])]:
  c.line(82,y-24,273,y-24,'#D8D1C5',1);c.text(82,y,heading,12,800);cx=82;cy=y+20
  for item in items:
   wid=measure(item,11,700)+24
   if cx+wid>275:cx=82;cy+=37
   cx+=c.chip(cx,cy,item,CARD)+7
  y=cy+88
 c.chip(82,y,'Избранное');c.text(329,329,'Найдено: 28 упражнений',13,400,MUTED);c.r(1192,304,188,38,'none',sw=1);c.text(1206,329,'Сначала новые',12,700);c.icon('filter',1345,315,17)
 data=[('Болгарские приседания','Ноги','Гантели','Продвинутый','gym'),('Жим на наклонной','Грудь','Гантели','Средний','training'),('Шаги с резинкой','Ягодицы','Резинки','Начальный','hero'),('Подъём ног в висе','Пресс','Турник','Продвинутый','gym'),('Подъёмы на носки','Ноги','Вес тела','Начальный','training'),('Тяга каната к лицу','Плечи','Тренажёр','Средний','equipment'),('Тяга верхнего блока','Спина','Тренажёр','Начальный','equipment'),('Молотковые сгибания','Бицепс','Гантели','Начальный','gym'),('Гоблет-присед','Ноги','Гири','Начальный','training')]
 for i,(t,m,e,l,p) in enumerate(data):c.card(329+(i%3)*358,371+(i//3)*357,335,t,m,e,l,p)
 c.button(711,1475,'Назад','ghost',130,'back');c.text(877,1506,'1 / 3',14,700);c.button(949,1475,'Далее','sticker',140)
 c.footer(1630);return c

def exercise(wire=False):
 c=Canvas(1760,wire,'HappyFit — страница упражнения');c.header('catalog',True);c.button(60,139,'Назад в каталог','ghost',205,'back',38);c.chip(285,144,'Каталог / Жим штанги лёжа')
 c.text(60,272,'Жим штанги',67,800,spacing=-3.4);c.text(60,344,'лёжа',67,800,spacing=-3.4);c.r(60,369,112,30,SKY,sw=1);c.text(74,390,'СРЕДНИЙ',11,800)
 c.image('equipment',60,430,812,457);c.r(60,430,812,457,'none')
 c.circle(466,632,34,LIME);c.icon('play',451,617,30);c.text(466,706,'Техника в движении',24,800,'#FFFFFF',anchor='middle');c.text(466,736,'Видеоинструкция · VK Video',13,600,'#FFFFFF',anchor='middle')
 c.text(60,925,'Плеер не открылся? Посмотреть на VK',12,700,MUTED)
 c.lines(60,980,['Базовый жим для грудных мышц с участием трицепса.','Используйте страховку или ограничители.'],15,28)
 c.text(60,1090,'Техника выполнения',35,800,spacing=-1)
 for i,lines in enumerate([['Лягте на скамью, сведите лопатки и поставьте стопы на пол.'],['Снимите гриф и опустите к нижней части груди без отбива.'],['Выжмите вверх, удерживая запястья над локтями.']]):
  c.text(60,1153+i*70,f'0{i+1}',29,800,VIOLET);c.lines(121,1150+i*70,lines,14,24)
 c.r(915,220,465,580,LIME,shadow=True);c.eyebrow(947,261,'ПАСПОРТ ДВИЖЕНИЯ');c.text(947,314,'Что работает',28,800,spacing=-.8);c.text(947,353,'Основные мышцы',13,400,MUTED);c.chip(947,368,'Грудь',CARD);c.text(947,430,'Также участвуют',13,400,MUTED);c.chip(947,446,'Трицепс',CARD);c.text(947,518,'Оборудование',25,800);c.chip(947,535,'Штанга',CARD);c.text(947,598,'Инструкция · 2 мин',13,600);c.button(947,629,'В избранном','ghost',401,'heart');c.button(947,695,'Добавить в тренировку','primary',401,'plus')
 c.r(60,1380,812,167,CARD);c.eyebrow(85,1415,'ТВОЙ ЛИЧНЫЙ РЕКОРД');c.text(85,1476,'55 кг',47,800,spacing=-2);c.text(85,1516,'Расчётный 1RM: 73,3 кг · 12 ноября 2026',13,400,MUTED)
 c.footer(1590);return c

def diary(wire=False):
 c=Canvas(1440,wire,'HappyFit — дневник тренировок');c.header('diary',True);c.heading('КАЖДАЯ ТРЕНИРОВКА ИМЕЕТ ЗНАЧЕНИЕ','ДНЕВНИК');c.button(1120,197,'Новая тренировка','sticker',260,'plus')
 c.button(60,302,'','ghost',42,'back',40);c.text(127,329,'ноябрь 2026',16,800);c.button(286,302,'','ghost',42,'arrow',40);c.chip(348,308,'Выбрать месяц');c.text(1171,330,'твоя история силы',25,400,VIOLET,'Georgia')
 rows=[('17','Верх тела','55 мин','4 657,5 кг',['Жим гантелей сидя','Выпады с гантелями','Сгибания на бицепс']),('12','Ноги + корпус','50 мин','4 455 кг',['Приседания со штангой','Жим штанги лёжа','Становая тяга']),('07','Сильнее с каждым днём','45 мин','4 252,5 кг',['Жим гантелей сидя','Выпады с гантелями','Сгибания на бицепс']),('02','Верх тела','40 мин','4 050 кг',['Приседания со штангой','Жим штанги лёжа','Становая тяга'])]
 for i,(day,title,dur,vol,tags) in enumerate(rows):
  y=386+i*194;c.r(60,y,1320,168,CARD,shadow=True);c.r(86,y+26,70,85,LIME);c.text(121,y+66,day,31,800,anchor='middle');c.text(121,y+91,'нояб.',11,700,anchor='middle');c.text(181,y+51,title,27,800,spacing=-.8);c.text(181,y+82,dur+'     3 упражнения     '+vol,12,400,MUTED)
  x=181
  for label in tags:x+=c.chip(x,y+107,label)+8
  c.button(1116,y+30,'Открыть','ghost',116,None,38);c.button(1243,y+30,'','ghost',42,'copy',38);c.button(1297,y+30,'','ghost',42,'trash',38)
 c.r(60,1213,1320,50,LIME);c.text(82,1245,'Техника важнее веса. Сегодня — ещё один шаг к себе.',14,700)
 c.footer(1280);return c

def progress(wire=False):
 c=Canvas(1940,wire,'HappyFit — прогресс');c.header('progress',True);c.heading('ВЧЕРА, СЕГОДНЯ, СИЛЬНЕЕ','ТВОЙ ПРОГРЕСС');c.text(1104,237,'маленькие шаги',25,400,VIOLET,'Georgia')
 for i,(label,value,col) in enumerate([('ВСЕГО ТРЕНИРОВОК','12',LIME),('ДНЕЙ ПОДРЯД','1',VIOLET),('ОБЪЁМ ЗА МЕСЯЦ, КГ','10 733,3',SKY),('ЛИЧНЫХ РЕКОРДОВ','6',PINK)]):
  x=60+i*335;c.r(x,302,315,152,col);c.text(x+24,340,label,10,800,'#FFFFFF' if col==VIOLET else INK,spacing=.4);c.text(x+24,416,value,45,800,'#FFFFFF' if col==VIOLET else INK,spacing=-2)
 c.r(60,491,1320,358,CARD);c.text(87,539,'Больше, чем вчера',29,800,spacing=-.8);c.chip(1154,510,'Тоннаж · 12 недель')
 for j in range(5):
  yy=575+j*53;c.line(145,yy,1340,yy,'#D8D1C5',1);c.text(124,yy+4,str(8000-j*2000),10,400,MUTED,anchor='end')
 values=[0,0,2100,2850,3200,3450,3920,2850,4300,4550,3100,4657]
 for i,v in enumerate(values):
  x=165+i*95;h=max(2,v/8000*200);c.r(x,787-h,56,h,LIME,sw=1.5);c.text(x+28,816,['1 сент.','8 сент.','15 сент.','22 сент.','29 сент.','6 окт.','13 окт.','20 окт.','27 окт.','3 нояб.','10 нояб.','17 нояб.'][i],9,400,MUTED,anchor='middle')
 c.text(60,949,'ТВОИ РЕКОРДЫ',48,800,spacing=-2);c.chip(1130,915,'Формула Эпли · без разминки')
 for i,(title,weight,one) in enumerate([('Становая тяга','65','86,7'),('Жим штанги лёжа','55','73,3'),('Приседания со штангой','45','60')]):
  x=60+i*448;c.r(x,985,424,225,CARD);c.eyebrow(x+24,1022,'ЛИЧНЫЙ РЕКОРД');c.icon('medal',x+345,1006,40,VIOLET);c.text(x+24,1072,title,23,800,spacing=-.6);c.text(x+24,1127,weight+' кг',39,800,spacing=-1);c.text(x+24,1163,'Расчётный 1RM · '+one+' кг',13,400,MUTED);c.text(x+24,1188,'12 ноября 2026',11,400,MUTED)
 c.r(60,1246,1320,277,CARD);c.text(87,1292,'Каждый килограмм — победа',28,800,spacing=-.8);c.chip(1120,1264,'Жим штанги лёжа')
 pts=[(160,1460),(350,1440),(540,1420),(730,1430),(920,1380),(1110,1355),(1300,1335)]
 if not wire:c.parts.append('<path d="'+' '.join(('M' if i==0 else 'L')+f'{x} {y}' for i,(x,y) in enumerate(pts))+f'" fill="none" stroke="{VIOLET}" stroke-width="3"/>')
 else:c.line(160,1460,1300,1335,SAGE,3)
 for i,(x,y) in enumerate(pts):c.circle(x,y,5,LIME);c.text(x,y-16,str(30+i*4),12,700,anchor='middle');c.text(x,1493,['23 сент.','3 окт.','13 окт.','23 окт.','2 нояб.','12 нояб.','17 нояб.'][i],10,400,MUTED,anchor='middle')
 c.r(60,1557,1320,190,CARD);c.text(87,1602,'Ритм твоего движения',28,800,spacing=-.8);c.chip(1253,1575,'90 дней')
 for i in range(90):c.r(90+(i//7)*94,1630+(i%7)*12,83,9,LIME if i%8==0 or i%13==0 else '#EDE7DD',stroke='#CCC5B9',sw=.5)
 c.footer(1780);return c

def profile(wire=False):
 c=Canvas(1420,wire,'HappyFit — профиль');c.header('',True);c.heading('ТВОЙ ЛИЧНЫЙ УГОЛОК','ПРОФИЛЬ')
 c.r(60,303,748,885,CARD);c.text(90,351,'Познакомимся поближе',28,800,spacing=-.8)
 c.circle(141,439,49,PINK);c.text(141,456,'А',45,700,anchor='middle');c.button(218,403,'Обновить фото','ghost',175,None,38);c.text(218,468,'JPG, PNG или WebP · до 2 МБ',11,400,MUTED)
 c.field(90,553,330,'Как тебя зовут?','Алексей');c.field(448,553,330,'Email','demo@happyfit.local');c.text(90,652,'Для смены email напишите администратору.',11,400,MUTED)
 c.text(90,714,'Твоя цель',12,800);x=90
 for label in ['Набрать массу','Снизить вес','Выносливость','Сила']:x+=c.chip(x,734,label,selected=label=='Сила')+10
 c.field(90,831,330,'Вес, кг','75');c.field(448,831,330,'Рост, см','180');c.field(90,953,330,'Год рождения','2000');c.button(90,1090,'Сохранить профиль','primary',250)
 c.r(842,303,538,624,CARD);c.text(872,351,'Новый пароль',28,800,spacing=-.8)
 c.field(872,407,478,'Текущий пароль','••••••••');c.field(872,527,478,'Новый пароль','••••••••••••')
 for i in range(3):c.r(872+i*162,612,152,5,VIOLET if i<2 else '#D9D2C6',stroke=None)
 c.field(872,671,478,'Повтори новый пароль','••••••••••••');c.button(872,809,'Сменить пароль','ghost',220,None)
 c.r(842,961,538,227,CARD);c.text(872,1008,'До следующей тренировки',27,800,spacing=-.9);c.text(872,1045,'Все результаты останутся в твоём аккаунте.',13,400,MUTED);c.button(872,1090,'Выйти из аккаунта','pink',255,'back')
 c.footer(1250);return c

def auth(register=False,wire=False):
 c=Canvas(1120 if register else 980,wire,'HappyFit — регистрация' if register else 'HappyFit — вход');c.header()
 c.group('auth-editorial',-5,330,390);c.lines(60,365,['НАЧНЁМ','ИСТОРИЮ?'] if register else ['СНОВА','В ДЕЛЕ.'],91,99,weight=800,fill=VIOLET,spacing=-5);c.end()
 c.lines(74,630,['Пусть движение станет любимой','частью твоего дня.'],16,28);c.icon('smile',76,698,90)
 h=770 if register else 520;c.r(858,165,492,h,CARD,shadow=True);c.eyebrow(895,213,'КЛУБ ХОРОШЕГО НАСТРОЕНИЯ');c.text(895,270,'Твой первый шаг' if register else 'С возвращением!',34,800,spacing=-1);c.text(895,307,'Создай аккаунт и двигайся в своём ритме.' if register else 'Твои тренировки уже ждут тебя.',13,400,MUTED)
 y=357
 if register:c.field(895,y,416,'Как тебя зовут?','Твоё имя');y+=110
 c.field(895,y,416,'Email','you@example.com');y+=110;c.field(895,y,416,'Пароль','••••••••');y+=110
 if register:
  for i in range(3):c.r(895+i*141,y-31,133,5,VIOLET if i<2 else '#D9D2C6',stroke=None)
  c.field(895,y+9,416,'Повтори пароль','••••••••');y+=119
 c.button(895,y, 'Создать аккаунт' if register else 'Войти в HappyFit','primary',416)
 c.text(895,y+91,'Уже с нами?  Войти' if register else 'Ещё нет аккаунта?  Присоединиться',12,700)
 c.footer(c.height-170);return c

pages=[('01-home.svg',home),('02-exercises.svg',catalog),('03-exercise.svg',exercise),('04-diary.svg',diary),('05-progress.svg',progress),('06-profile.svg',profile),('07-login.svg',lambda wire=False:auth(False,wire)),('08-register.svg',lambda wire=False:auth(True,wire))]
manifest=[]
for name,builder in pages:
 for wire in [False,True]:
  canvas=builder(wire);target=canvas.save(name);manifest.append({'file':str(target.relative_to(OUT)).replace('\\','/'),'width':1440,'height':canvas.height,'type':'wireframe' if wire else 'mockup'});print(target.name,'wireframe' if wire else 'mockup',flush=True)
(OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
(OUT/'README.txt').write_text('''HAPPYFIT — МАКЕТЫ И БЛОЧНЫЕ ПРОТОТИПЫ

16 автономных SVG: 8 основных пользовательских страниц и 8 соответствующих эскизов.
Основа — созданный в этом проекте сайт HappyFit. Эскизы повторяют стиль примера
из документа «Эскизы (1).docx»: прямоугольные блоки, текстовые линии, изображения с крестом.

01-mockups — цветные макеты:
01 Главная, 02 Каталог, 03 Упражнение, 04 Дневник,
05 Прогресс, 06 Профиль, 07 Вход, 08 Регистрация.
02-wireframes — прототипы тех же страниц с такими же именами и размерами.
Ширина каждого макета 1440 px, высота соответствует содержимому.

КАК ДОБАВИТЬ В FIGMA
1. Распакуйте ZIP.
2. Откройте нужный файл Figma и перетащите SVG из 01-mockups на холст.
3. Перетащите SVG из 02-wireframes на отдельную страницу или рядом с макетами.
4. При необходимости разгруппируйте импортированные элементы.

Текст переведён в векторные контуры, чтобы сохранить шрифт и кириллицу:
буквы редактируются как векторные фигуры, а не как текстовые поля.
Фотографии встроены внутрь SVG; внешние ссылки, шрифты и плагины для просмотра не нужны.
Макеты не являются скриншотами: блоки, интерфейс, иконки и буквы — векторы;
фотографии — встроенные растровые изображения.

«Прототипы» здесь — статические блочные эскизы по предоставленному образцу.
Интерактивные переходы вкладки Prototype в Figma автоматически из SVG не создаются.
Основной путь: Главная → Каталог → Упражнение → Дневник → Прогресс.
Вход и Регистрация открывают личные страницы; из шапки доступен Профиль.

Административные страницы, служебные ошибки и дополнительные модальные состояния
не включены: архив содержит только основные страницы, как запрошено.
Целевой Figma-файл: https://www.figma.com/design/Wv5gN9IOi3OIq3ikAvIjmj/Untitled
Файл Figma не изменялся; экспорт создан локально без расходования его генеративного лимита.
''',encoding='utf-8-sig')
print('Export ready',len(manifest),'SVG files',flush=True)
