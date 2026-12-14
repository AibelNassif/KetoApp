/* ===== KetoDuo · registro de lo que comiste =====
   Base de alimentos con valores por 100 g (aprox. de las tablas USDA FoodData Central; los quesos y fiambres argentinos,
   de equivalentes cercanos). c = carbohidratos netos (totales menos fibra). Porción típica para elegir rápido.
   Columnas: nombre, kcal, proteína, grasa, carbos netos, porción, gramos de la porción, marcas (v = vegetariano), otros nombres */
const FOODS_RAW = [
// huevos y lácteos
['Huevo',143,12.6,9.5,0.7,'unidad',50,'v','huevos,huevo duro,huevo frito,revuelto,omelette'],
['Clara de huevo',52,10.9,0.2,0.7,'clara',33,'v','claras'],
['Yema de huevo',322,15.9,26.5,3.6,'yema',17,'v','yemas'],
['Queso cremoso',300,20,24,1,'porción',30,'v','queso,cremoso,port salut'],
['Queso tybo / barra',356,25,27,2,'feta',20,'v','queso de maquina,tybo,gouda,dambo,queso en barra'],
['Mozzarella',300,22,22,2,'porción',30,'v','muzzarella,muzarela'],
['Queso rallado (reggianito / parmesano)',392,35.8,25.8,3.2,'cucharada',10,'v','parmesano,reggianito,sardo,queso duro'],
['Queso crema',342,6,34,4,'cucharada',20,'v','casancrem,finlandia,mendicrim,philadelphia'],
['Queso cottage',98,11,4.3,3.4,'cucharada',30,'v','cottage'],
['Ricota',174,11,13,3,'cucharada',30,'v','ricotta'],
['Queso azul',353,21,29,2.3,'porción',30,'v','roquefort,gorgonzola'],
['Queso de cabra',364,21.6,29.8,2.5,'porción',30,'v','cabra'],
['Queso brie / camembert',334,21,28,0.5,'porción',30,'v','brie,camembert'],
['Manteca',717,0.9,81,0.1,'cucharada',14,'v','mantequilla'],
['Ghee',900,0,100,0,'cucharada',13,'v','manteca clarificada'],
['Crema de leche',340,2.8,36,2.8,'cucharada',15,'v','crema,nata'],
['Leche entera',61,3.2,3.3,4.8,'taza',240,'v','leche'],
['Leche descremada',34,3.4,0.1,5,'taza',240,'v',''],
['Yogur natural entero',61,3.5,3.3,4.7,'pote',190,'v','yogurt'],
['Yogur griego entero',97,9,5,4,'pote',170,'v','griego'],
['Leche de almendras sin azúcar',15,0.6,1.2,0.3,'vaso',240,'v','bebida de almendras'],
['Leche de coco (lata)',230,2.3,24,3.3,'cucharada',15,'v','crema de coco'],
['Leche de coco (bebida)',20,0.2,2,0.6,'vaso',240,'v',''],
['Leche de soja sin azúcar',33,2.9,1.6,1.3,'vaso',240,'v','bebida de soja'],
// carnes
['Carne picada (cocida)',270,26,18,0,'porción',150,'','hamburguesa casera,picada,carne molida'],
['Ojo de bife / bife de chorizo (cocido)',290,24,21,0,'porción',200,'','bife,bife de chorizo,ojo de bife,entrecot'],
['Lomo (cocido)',215,29,10,0,'porción',150,'','lomo,filet'],
['Nalga / cuadril (cocido)',190,30,7,0,'porción',150,'','nalga,cuadril,peceto,bola de lomo,carne magra'],
['Asado de tira (cocido)',400,24,34,0,'porción',200,'','asado,costilla'],
['Vacío / matambre (cocido)',260,26,17,0,'porción',200,'','vacio,matambre,entraña'],
['Hígado (cocido)',191,29,5.3,5.1,'porción',100,'','higado'],
['Cordero (cocido)',294,25,21,0,'porción',150,'','cordero'],
['Pechuga de pollo (cocida)',165,31,3.6,0,'porción',150,'','pollo,pechuga'],
['Muslo de pollo con piel (cocido)',229,23,15,0,'muslo',100,'','pollo,muslo,pata muslo'],
['Pollo asado con piel',239,27,14,0,'porción',200,'','pollo al horno,pollo'],
['Bondiola de cerdo (cocida)',270,23,19,0,'porción',150,'','bondiola,cerdo,pernil'],
['Lomo de cerdo (cocido)',196,27,9,0,'porción',150,'','cerdo,carré'],
['Panceta / bacon (cocida)',541,37,42,1.4,'feta',8,'','panceta,bacon,tocino'],
['Jamón cocido',145,18,7,2,'feta',20,'','jamon'],
['Jamón crudo',240,26,15,0,'feta',15,'','jamon crudo,prosciutto'],
['Salame',380,22,31,1.5,'feta',10,'','salame,salamín,longaniza'],
['Chorizo (cocido)',300,17,25,2,'unidad',100,'','chorizo'],
['Morcilla',379,14.6,34.5,1.3,'unidad',100,'','morcilla'],
['Salchicha',290,11,25,3,'unidad',45,'','pancho,salchicha'],
['Milanesa de carne (frita, con pan rallado)',250,18,14,13,'unidad',150,'','milanesa,milanesa de pollo'],
// pescados
['Salmón (cocido)',206,22,12,0,'porción',150,'','salmon'],
['Atún al natural',116,26,0.8,0,'lata',120,'','atun'],
['Atún en aceite',198,29,8,0,'lata',120,'','atun'],
['Merluza (cocida)',90,19,1.3,0,'filete',150,'','merluza,pescado blanco,abadejo'],
['Sardinas en aceite',208,25,11.5,0,'lata',90,'','sardina'],
['Langostinos / camarones',99,24,0.3,0.2,'porción',100,'','langostinos,camarones,mariscos'],
// verduras
['Espinaca',23,2.9,0.4,1.4,'taza cruda',30,'v','espinaca'],
['Acelga (cocida)',20,1.9,0.1,2.1,'porción',150,'v','acelga'],
['Lechuga',15,1.4,0.2,1.6,'plato',50,'v','ensalada,lechuga'],
['Rúcula',25,2.6,0.7,2.1,'puñado',20,'v','rucula'],
['Tomate',18,0.9,0.2,2.7,'unidad',120,'v','tomates'],
['Tomate cherry',18,0.9,0.2,2.7,'10 unidades',100,'v','cherry'],
['Pepino',15,0.7,0.1,3.1,'unidad',200,'v','pepino'],
['Zapallito / zucchini',17,1.2,0.3,2.1,'unidad',200,'v','zapallito,zucchini,calabacin'],
['Berenjena',25,1,0.2,2.9,'unidad',250,'v','berenjena'],
['Brócoli',34,2.8,0.4,4,'porción',100,'v','brocoli'],
['Coliflor',25,1.9,0.3,3,'porción',100,'v','coliflor'],
['Repollo',25,1.3,0.1,3.3,'porción',100,'v','repollo,col'],
['Repollitos de Bruselas',43,3.4,0.3,5.2,'porción',100,'v','bruselas'],
['Champiñones',22,3.1,0.3,2.3,'porción',100,'v','hongos,champignon'],
['Morrón rojo',31,1,0.3,3.9,'unidad',150,'v','morron,pimiento'],
['Morrón verde',20,0.9,0.2,2.9,'unidad',150,'v','morron,pimiento'],
['Cebolla',40,1.1,0.1,7.6,'unidad',110,'v','cebolla'],
['Cebolla de verdeo',32,1.8,0.2,4.7,'porción',30,'v','verdeo'],
['Ajo',149,6.4,0.5,31,'diente',3,'v','ajo'],
['Zanahoria',41,0.9,0.2,6.8,'unidad',70,'v','zanahoria'],
['Zapallo anco / calabaza',45,1,0.1,9.7,'porción',150,'v','zapallo,calabaza,anco'],
['Papa',77,2,0.1,15.4,'unidad',170,'v','papa,pure'],
['Batata',86,1.6,0.1,17.1,'unidad',150,'v','batata,boniato'],
['Choclo',86,3.3,1.4,16.3,'taza',150,'v','choclo,maiz'],
['Espárragos',20,2.2,0.1,1.8,'porción',100,'v','esparragos'],
['Chauchas',31,1.8,0.2,4.3,'porción',100,'v','chauchas,judias'],
['Apio',16,0.7,0.2,1.4,'tallo',40,'v','apio'],
['Kale',35,2.9,1.5,0.5,'taza',30,'v','kale'],
['Remolacha',43,1.6,0.2,6.8,'unidad',80,'v','remolacha'],
['Puerro',61,1.5,0.3,12.4,'unidad',90,'v','puerro'],
['Rabanito',16,0.7,0.1,1.8,'unidad',10,'v','rabanitos'],
['Palta',160,2,14.7,1.8,'media palta',75,'v','aguacate,palta'],
['Aceitunas verdes',145,1,15,0.5,'10 unidades',40,'v','aceitunas'],
['Aceitunas negras',115,0.8,10.7,3.1,'10 unidades',40,'v','aceitunas'],
// frutas
['Frutillas',32,0.7,0.3,5.7,'taza',150,'v','fresas,frutilla'],
['Arándanos',57,0.7,0.3,12.1,'taza',150,'v','arandanos'],
['Frambuesas',52,1.2,0.7,5.4,'taza',120,'v','frambuesa'],
['Moras',43,1.4,0.5,4.3,'taza',140,'v','mora'],
['Limón (jugo)',22,0.4,0.2,6.6,'cucharada',15,'v','limon'],
['Manzana',52,0.3,0.2,11.4,'unidad',180,'v','manzana'],
['Banana',89,1.1,0.3,20.2,'unidad',120,'v','banana,platano'],
['Naranja',47,0.9,0.1,9.4,'unidad',150,'v','naranja'],
['Mandarina',53,0.8,0.3,11.5,'unidad',90,'v','mandarina'],
['Pera',57,0.4,0.1,12.1,'unidad',180,'v','pera'],
['Durazno',39,0.9,0.3,8,'unidad',150,'v','durazno'],
['Uvas',69,0.7,0.2,17.2,'taza',150,'v','uva'],
['Kiwi',61,1.1,0.5,11.7,'unidad',75,'v','kiwi'],
['Coco rallado sin azúcar',660,6.9,64,7.4,'cucharada',7,'v','coco'],
// frutos secos, semillas y harinas
['Almendras',579,21,50,9.5,'20 unidades',20,'v','almendra'],
['Nueces',654,15,65,7,'porción',30,'v','nuez'],
['Avellanas',628,15,61,7,'porción',30,'v','avellana'],
['Castañas de cajú',553,18,44,27.3,'porción',30,'v','caju,castañas'],
['Maní',567,26,49,7.6,'porción',30,'v','mani,cacahuate'],
['Pasta de maní sin azúcar',588,24,50,14,'cucharada',16,'v','mantequilla de mani,pasta de mani'],
['Pistachos',560,20,45,17.7,'porción',30,'v','pistacho'],
['Nuez pecán',691,9,72,4.3,'porción',30,'v','pecan'],
['Macadamia',718,7.9,76,5.2,'porción',30,'v','macadamia'],
['Semillas de chía',486,17,31,7.7,'cucharada',12,'v','chia,licuado de chia'],
['Semillas de lino',534,18,42,1.6,'cucharada',10,'v','lino,linaza'],
['Semillas de girasol',584,21,51,11.4,'cucharada',10,'v','girasol'],
['Semillas de zapallo',559,30,49,4.7,'cucharada',10,'v','pepitas'],
['Sésamo',573,18,50,11.7,'cucharada',9,'v','sesamo'],
['Harina de almendras',571,21,50,10,'porción',30,'v','harina de almendra'],
['Harina de coco',400,18,13,21,'cucharada',8,'v',''],
['Psyllium',200,2,0.5,2,'cucharada',5,'v','psyllium'],
// grasas y condimentos
['Aceite de oliva',884,0,100,0,'cucharada',13,'v','oliva,aceite'],
['Aceite de coco',862,0,100,0,'cucharada',13,'v','coco,aceite'],
['Aceite de girasol',884,0,100,0,'cucharada',13,'v','aceite'],
['Mayonesa',680,1,75,0.6,'cucharada',14,'v','mayo'],
['Mostaza',60,3.7,3.3,3.4,'cucharadita',5,'v',''],
['Ketchup',101,1,0.1,27,'cucharada',15,'v','salsa ketchup'],
['Salsa de tomate sin azúcar',24,1.2,0.3,3.8,'porción',60,'v','tuco,salsa'],
['Salsa de soja',53,8,0.6,4.9,'cucharada',16,'v','soja'],
['Vinagre',21,0,0,0.9,'cucharada',15,'v','aceto'],
['Edulcorante (stevia / eritritol)',0,0,0,0,'porción',2,'v','stevia,eritritol,sucralosa'],
['Azúcar',387,0,0,100,'cucharadita',4,'v','azucar'],
['Miel',304,0.3,0,82,'cucharada',21,'v','miel'],
['Dulce de leche',315,7,7.5,55,'cucharada',20,'v','ddl'],
// bebidas
['Café',2,0.3,0,0,'taza',240,'v','cafe,cafe negro'],
['Té / infusión',1,0,0,0.3,'taza',240,'v','te,infusion'],
['Mate (sin azúcar)',2,0,0,0.3,'termo',500,'v','mate,yerba'],
['Agua / soda',0,0,0,0,'vaso',250,'v','agua,soda'],
['Gaseosa común',42,0,0,10.6,'vaso',250,'v','coca,gaseosa'],
['Gaseosa zero / light',0.4,0,0,0,'vaso',250,'v','coca zero,light'],
['Jugo de naranja',45,0.7,0.2,10.2,'vaso',250,'v','jugo'],
['Cerveza',43,0.5,0,3.6,'lata',354,'v','birra'],
['Vino tinto',85,0.1,0,2.6,'copa',150,'v','vino'],
['Vino blanco seco',82,0.1,0,2.6,'copa',150,'v','vino'],
['Whisky / destilados',250,0,0,0,'medida',45,'v','fernet,vodka,ron,gin'],
['Proteína whey',400,80,6,8,'scoop',30,'v','whey,proteina'],
// legumbres y proteínas vegetales
['Tofu firme',144,17,8.7,1.2,'porción',100,'v','tofu'],
['Tempeh',192,20.3,10.8,6,'porción',100,'v','tempeh'],
['Seitán',370,75,1.9,14,'porción',100,'v','seitan'],
['Levadura nutricional',325,50,4,16,'cucharada',5,'v','levadura'],
['Hummus',166,7.9,9.6,8.3,'cucharada',15,'v','humus,garbanzos'],
['Lentejas (cocidas)',116,9,0.4,12,'taza',200,'v','lentejas'],
['Garbanzos (cocidos)',164,8.9,2.6,19.8,'taza',160,'v','garbanzos'],
['Porotos (cocidos)',132,8.9,0.5,15,'taza',170,'v','porotos,frijoles'],
// harinas, panificados y dulces
['Pan blanco',265,9,3.2,46.3,'rebanada',30,'v','pan,pan frances,miga'],
['Pan integral',247,13,3.4,34.1,'rebanada',30,'v','pan'],
['Galletitas de agua',420,9,11,69,'unidad',6,'v','galletitas,crackers'],
['Galletitas dulces',480,6,20,68,'unidad',10,'v','galletitas'],
['Medialuna',406,8.2,21,43.2,'unidad',45,'v','facturas,croissant'],
['Arroz blanco (cocido)',130,2.7,0.3,27.9,'taza',160,'v','arroz'],
['Arroz integral (cocido)',123,2.7,1,24,'taza',160,'v','arroz'],
['Fideos (cocidos)',158,5.8,0.9,29,'plato',200,'v','pasta,fideos,tallarines'],
['Pizza de muzzarella',266,11,10,31,'porción',120,'v','pizza'],
['Empanada de carne',300,11,16,27,'unidad',90,'','empanadas'],
['Avena',389,17,7,56,'3 cucharadas',30,'v','avena'],
['Polenta (cocida)',70,1.6,0.3,14.5,'plato',200,'v','polenta'],
['Chocolate amargo 70–85%',598,7.8,43,34,'cuadradito',10,'v','chocolate'],
['Chocolate con leche',535,7.7,30,56,'cuadradito',10,'v','chocolate'],
['Helado de crema',207,3.5,11,24,'bocha',70,'v','helado'],
// comidas y productos típicos de Argentina (estimados por 100 g)
['Milanesa de soja',230,13,11,17,'unidad',100,'v','milanesa de soja,milanesa vegetal'],
['Milanesa de pollo (al horno)',220,22,9,12,'unidad',150,'','milanesa de pollo,suprema'],
['Milanesa napolitana',250,20,14,10,'unidad',200,'','napolitana'],
['Tarta de verdura (con masa)',230,7,13,20,'porción',150,'v','tarta,tarta de acelga,tarta de espinaca'],
['Tarta de jamón y queso (con masa)',270,11,17,18,'porción',150,'','tarta'],
['Tortilla de papa',160,6,9,13,'porción',150,'v','tortilla española'],
['Tortilla de verdura (sin papa)',150,9,11,4,'porción',150,'v','tortilla de acelga,tortilla de zapallito'],
['Revuelto gramajo',240,9,17,12,'porción',200,'','gramajo'],
['Pastel de papa',150,9,7,12,'porción',250,'','pastel de papa'],
['Ñoquis con salsa',150,4,3,27,'plato',250,'v','ñoquis,noquis'],
['Ravioles con salsa',180,8,6,23,'plato',250,'v','ravioles,sorrentinos,canelones'],
['Locro',110,6,5,10,'plato',350,'','locro'],
['Guiso de lentejas',110,7,3,12,'plato',300,'','guiso'],
['Sandwich de miga (jamón y queso)',250,10,12,25,'unidad',40,'','miga,sanguchito'],
['Tostado de jamón y queso',270,13,12,26,'unidad',150,'','tostado,carlitos'],
['Choripán',290,12,16,23,'unidad',220,'','choripan,chori'],
['Hamburguesa con pan',250,13,11,24,'unidad',200,'','hamburguesa completa,burger'],
['Pancho con pan',270,9,14,26,'unidad',120,'','pancho,hot dog'],
['Sushi (roll)',150,6,4,22,'pieza',30,'','sushi,roll'],
['Ensalada César',190,8,15,5,'plato',200,'','cesar'],
['Ensalada rusa',150,2,10,12,'porción',150,'v','rusa'],
['Ensalada mixta (lechuga, tomate, cebolla)',20,1,0.2,3,'plato',200,'v','mixta'],
['Provoleta',350,25,27,2,'porción',100,'v','provoleta,provolone'],
['Huevo frito',196,13.6,15,0.8,'unidad',46,'v','frito'],
['Huevo revuelto con manteca',170,11,13,1.5,'porción de 2 huevos',120,'v','revuelto'],
['Omelette de queso',230,15,18,1.5,'unidad',150,'v','omelet'],
['Queso port salut',300,21,24,0.5,'porción',30,'v','port salut'],
['Queso fresco',270,19,21,2,'porción',30,'v','fresco'],
['Queso untable descremado',150,10,10,5,'cucharada',20,'v','untable,casancrem light'],
['Pan de lino / pan keto casero',280,14,22,3,'rebanada',50,'v','pan keto,pan de lino,pan de almendras,pan nube'],
['Budín keto de limón',330,10,28,4,'porción',70,'v','budin keto,budin de limon'],
['Galletitas de arroz',387,8,3,79,'unidad',9,'v','galletas de arroz'],
['Bizcochitos de grasa',500,8,25,58,'unidad',8,'v','bizcochitos,criollitos'],
['Alfajor',440,5,18,62,'unidad',50,'v','alfajor'],
['Dulce de batata',260,0.5,0.1,64,'porción',50,'v','batata'],
['Queso y dulce',330,10,15,38,'porción',80,'v','postre vigilante,vigilante'],
['Flan',130,4,4,20,'porción',120,'v','flan'],
['Mermelada',250,0.4,0.1,62,'cucharada',20,'v','mermelada'],
['Mermelada sin azúcar',70,0.3,0.1,15,'cucharada',20,'v','mermelada light'],
['Gelatina light',8,1.5,0,0.2,'taza',200,'v','gelatina'],
['Yogur bebible entero',85,3,3,12,'vaso',200,'v','yogur bebible'],
['Leche chocolatada',80,3.3,3,10,'vaso',200,'v','chocolatada,cindor'],
['Café con leche',35,2,1.8,2.6,'taza',250,'v','cafe con leche,cortado,lagrima'],
['Capuchino (sin azúcar)',40,2.2,2,3,'taza',250,'v','capuchino,cappuccino'],
['Fernet con coca',85,0,0,10,'vaso',300,'v','fernet'],
['Agua saborizada',20,0,0,5,'vaso',250,'v','saborizada,levite'],
['Agua saborizada sin azúcar',1,0,0,0.2,'vaso',250,'v','saborizada light'],
['Caldo de verduras',8,0.5,0.2,1,'taza',250,'v','caldo,sopa'],
['Sopa crema de zapallo',60,1,3,7,'plato',300,'v','crema de zapallo,sopa'],
['Pizza de muzzarella (porción de pizzería)',270,11,11,31,'porción',130,'v','pizza'],
['Fugazzeta',290,12,15,27,'porción',150,'v','fugazza,fugazzeta'],
['Empanada de pollo',260,11,12,26,'unidad',90,'','empanada'],
['Empanada de jamón y queso',290,11,16,25,'unidad',90,'','empanada'],
['Empanada de verdura',240,7,12,26,'unidad',90,'v','empanada'],
['Pollo al horno con papas',190,15,9,12,'plato',350,'','pollo con papas'],
['Carne al horno con verduras',170,20,9,4,'plato',300,'','carne al horno'],
['Matambre a la pizza',260,24,17,3,'porción',200,'','matambre'],
['Salchichas de pollo',220,13,17,3,'unidad',45,'','salchicha'],
['Paleta / fiambre de cerdo',140,17,6,3,'feta',20,'','paleta'],
['Mortadela',311,15,26,3,'feta',15,'','mortadela'],
['Bondiola curada',260,25,17,0.5,'feta',10,'','bondiola'],
['Queso crema light',190,8,15,6,'cucharada',20,'v','light'],
['Manteca de maní (con azúcar)',600,22,50,20,'cucharada',16,'v','mani king'],
['Granola',450,10,17,60,'taza',50,'v','granola'],
['Banana con dulce de leche',150,2,2,30,'porción',150,'v','banana'],
['Ensalada de frutas',55,0.6,0.2,13,'taza',200,'v','ensalada de frutas'],
['Mandioca',160,1.4,0.3,36,'porción',150,'v','mandioca'],
['Aceitunas rellenas',150,1,15,1,'10 unidades',40,'v','aceitunas'],
['Palitos de queso',420,15,22,40,'porción',30,'v','palitos'],
['Papas fritas',312,3.4,15,38,'porción',120,'v','papas fritas'],
['Papas fritas de paquete',536,7,35,48,'paquete chico',40,'v','papas lays'],
['Maní salado',600,25,51,10,'puñado',30,'v','mani'],
['Chicle sin azúcar',0,0,0,0,'unidad',2,'v','chicle'],
];
const FOODS = FOODS_RAW.map(([n,k,p,f,c,u,g,fl,al], i) => ({id:i, n, k, p, f, c, u, g, veg: fl.includes('v'), al: al ? al.split(',') : []}));
const fnorm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
FOODS.forEach(x => x.key = fnorm([x.n, ...x.al].join(' ')));
function foodSearch(q, veg){
  const t = fnorm(q); if (!t) return [];
  const words = t.split(' ');
  return FOODS.map(x => { const nn = fnorm(x.n); let s = 0;
      if (nn.startsWith(t)) s = 3; else if (x.key.includes(t)) s = 2; else if (words.every(w => x.key.includes(w))) s = 1;
      return [x, s - (veg && !x.veg ? 0.5 : 0)]; })
    .filter(([,s]) => s > 0).sort((a,b) => b[1] - a[1] || a[0].n.localeCompare(b[0].n)).slice(0, 25).map(([x]) => x);
}
const r1 = n => Math.round(n * 10) / 10;
function foodItem(x, g){ const m = g / 100; return {n: x.n, g: Math.round(g), k: Math.round(x.k*m), p: r1(x.p*m), f: r1(x.f*m), c: r1(x.c*m)}; }
function sumItems(items){ return items.reduce((a,i) => (i.k == null ? a.unknown++ : (a.k += i.k, a.p += i.p, a.f += i.f, a.c += i.c), a), {k:0,p:0,f:0,c:0,unknown:0}); }
const fmtG = n => String(r1(n)).replace('.', ',');

/* ---------- interfaz: “Comí otra cosa” ---------- */
// bloque debajo de cada comida del plan: lo que anotaste y el botón para anotar
function ateBlock(ml, l){
  const items = l.ate?.[ml] || [];
  if (!items.length) return `<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm ghost" onclick="openAte('${ml}')">🍴 Comí otra cosa</button>${navigator.mediaDevices?.getUserMedia && window.MediaRecorder ? `<button class="btn sm ghost" aria-label="Contar con la voz lo que comí" onclick="openAte('${ml}');vozStart()">🎤</button>` : ''}</div>`;
  const t = sumItems(items);
  return `<div class="ate"><div class="lbl" style="margin-bottom:4px">LO QUE COMISTE</div>
    ${items.map(i => `<div class="small">• ${esc(i.n)} <span class="muted">· ${i.g ? i.g + ' g' : 'sin cantidad'}${i.k != null ? ` · ${fmtG(i.c)} g netos` : ''}</span></div>`).join('')}
    <div class="row small" style="margin-top:6px"><span class="grow muted">${t.k} kcal · ${fmtG(t.c)} g carbos netos${t.unknown ? ` · ${t.unknown} sin datos` : ''}</span>
    <button class="btn sm ghost" onclick="openAte('${ml}')">Editar</button></div></div>`;
}
// resumen del día con lo anotado
function ateDayCard(l, meals = {}){
  const plan = Object.keys(meals).filter(m => l.meals[m]).map(m => mealMacro(meals[m])).filter(Boolean);
  const all = [...plan, ...Object.values(l.ate || {}).flat()]; if (!all.length) return '';
  const t = sumItems(all), lim = t.c <= 20 ? 'veg' : t.c <= 30 ? 'gold' : 'carn';
  return `<div class="card"><h3>📊 Tu día en números</h3>
    <div class="two" style="grid-template-columns:repeat(4,1fr)">${[['kcal',t.k],['Proteína',fmtG(t.p)+' g'],['Grasa',fmtG(t.f)+' g'],['Carbos netos',fmtG(t.c)+' g']].map(([a,b]) => `<div class="mini" style="text-align:center"><div class="lbl">${a.toUpperCase()}</div><b style="font-variant-numeric:tabular-nums">${b}</b></div>`).join('')}</div>
    <div class="small muted" style="margin-top:8px"><span class="pill ${lim}">${t.c <= 20 ? 'Carbos en rango keto' : t.c <= 30 ? 'Carbos al límite' : 'Carbos altos para keto'}</span> Suma lo que tildaste del plan (estimado) y lo que anotaste. Referencia general: hasta 20–30 g netos por día.${t.unknown ? ` ${t.unknown} cosas sin datos.` : ''}</div></div>`;
}
let ateMl = null, atePick = null, ateQ = '';
function openAte(ml){ if (ateMl !== ml) window.vozReset?.(); ateMl = ml; atePick = null; ateQ = ''; drawAte(); $('#sheet').classList.add('show'); setTimeout(() => $('#ateQ')?.focus(), 60); }
function ateList(){ const l = L(S.me, viewDate); l.ate ||= {}; return l.ate[ateMl] ||= []; }
function drawAte(){
  const items = ateList(), veg = P(S.me).diet === 'veg', res = foodSearch(ateQ, veg), t = sumItems(items);
  let h = `<div class="row"><h2 class="grow" style="font-size:20px">¿Qué comiste en ${ateMl.toLowerCase().includes('/') ? 'la merienda/cena' : ateMl === 'DESAYUNO' ? 'el desayuno' : ateMl === 'ALMUERZO' ? 'el almuerzo' : 'la ' + ateMl.toLowerCase()}?</h2><button class="x" aria-label="Cerrar" onclick="ateDone()">✕</button></div>`;
  h += (window.vozButtons ? vozButtons() : '') + (window.vozReview ? vozReview() : '');
  if (items.length) h += `<div class="card" style="margin:10px 0"><div class="small muted" style="margin-bottom:4px">Tocá un alimento para cambiar la cantidad.</div><div class="list">${items.map((i,ix) => `<div class="it"><div class="grow" role="button" tabindex="0" onclick="ateEdit(${ix})" style="cursor:pointer"><b>${esc(i.n)}</b>${i.ai ? ' <span class="pill" style="font-size:11px">IA</span>' : ''}<div class="small muted">${i.g ? i.g + ' g' : 'sin cantidad'}${i.k != null ? ` · ${i.k} kcal · ${fmtG(i.c)} g netos` : ''}</div></div><button class="x" aria-label="Quitar ${esc(i.n)}" onclick="ateDel(${ix})">×</button></div>`).join('')}</div>
    <div class="small" style="margin-top:6px"><b>${t.k} kcal · ${fmtG(t.c)} g carbos netos</b></div></div>`;
  if (atePick){ const x = FOODS[atePick.id], g = atePick.n * x.g, it = foodItem(x, g);
    h += `<div class="card" style="margin:10px 0"><b>${esc(x.n)}</b>${veg && !x.veg ? ' <span class="pill carn">no vegetariano</span>' : ''}
      <div class="row" style="margin:10px 0;gap:8px"><button class="btn" aria-label="Menos" onclick="ateQty(-0.5)">−</button>
        <div class="grow" style="text-align:center"><b style="font-size:18px">${fmtG(atePick.n)}</b> ${esc(x.u)}<div class="small muted">${Math.round(g)} g</div></div>
        <button class="btn" aria-label="Más" onclick="ateQty(0.5)">+</button></div>
      <div class="small muted">${it.k} kcal · ${fmtG(it.p)} g proteína · ${fmtG(it.f)} g grasa · <b>${fmtG(it.c)} g carbos netos</b>${it.c > 10 ? ' <span class="pill carn">mucho carbo</span>' : ''}</div>
      <div class="row" style="margin-top:10px"><span class="grow"></span><button class="btn" onclick="atePick=null;drawAte()">Cancelar</button><button class="btn pri" onclick="ateAdd()">Agregar</button></div></div>`;
  } else {
    h += `<input id="ateQ" type="search" placeholder="Buscá: huevo, palta, queso…" value="${esc(ateQ)}" oninput="ateQ=this.value;drawAteResults()" style="margin-top:8px">
      <div id="ateRes">${ateResults(res, veg)}</div>`;
  }
  h += `<button class="btn sm ghost" style="margin-top:10px" onclick="ateDone();moreTab='chat';go('mas')">💬 ¿Dudás si se puede? Preguntá</button>`;
  h += `<div class="row" style="margin-top:14px"><button class="btn ghost" onclick="ateFree()">No está en la lista</button><span class="grow"></span><button class="btn pri" onclick="ateDone()">Listo</button></div>`;
  $('#sheetPan').innerHTML = h;
}
function ateResults(res, veg){
  if (!ateQ.trim()) return `<div class="small muted" style="padding:10px 2px">Escribí lo que comiste. Si comiste exactamente lo del plan, tildalo en vez de esto: suma más puntos.</div>`;
  if (!res.length) return `<div class="small muted" style="padding:10px 2px">No lo encuentro. Probá con otra palabra o tocá “No está en la lista”.</div>`;
  return `<div class="list">${res.map(x => `<button class="it" style="width:100%;border-left:0;border-right:0;border-bottom:0;background:none;text-align:left" onclick="atePick={id:${x.id},n:1};drawAte()">
    <div class="grow"><b>${esc(x.n)}</b>${veg && !x.veg ? ' <span class="pill carn">no vegetariano</span>' : ''}<div class="small muted">1 ${esc(x.u)} (${x.g} g) · ${Math.round(x.k*x.g/100)} kcal · ${fmtG(x.c*x.g/100)} g netos</div></div></button>`).join('')}</div>`;
}
function drawAteResults(){ const el = $('#ateRes'); if (el) el.innerHTML = ateResults(foodSearch(ateQ, P(S.me).diet === 'veg'), P(S.me).diet === 'veg'); }
function ateQty(d){ atePick.n = Math.max(0.5, atePick.n + d); drawAte(); }
function ateAdd(){ const x = FOODS[atePick.id], items = ateList(), first = !items.length;
  items.push(foodItem(x, atePick.n * x.g)); L(S.me, viewDate).meals[ateMl] = false; save();
  if (first) toast(`+${Math.round(10/PTS)} 🪙 · anotado`); atePick = null; ateQ = ''; drawAte(); }
function ateDel(ix){ ateList().splice(ix, 1); save(); drawAte(); }
function ateFree(){ const ml = ateMl;
  askSheet({title:'¿Qué comiste?', note:'Escribilo como quieras. Si sabés los gramos, ponelos al final (ej.: “tarta de verdura 200”). No va a sumar calorías ni carbos.', type:'text', ok:'Agregar',
    onOk: v => { v = v.trim(); if (!v) return openAte(ml); const m = v.match(/^(.*?)[\s,]+(\d{1,4})\s*g?$/); const l = L(S.me, viewDate); (l.ate ||= {})[ml] ||= [];
      l.ate[ml].push({n: (m ? m[1] : v).slice(0, 60), g: m ? +m[2] : 0}); l.meals[ml] = false; save(); openAte(ml); }});
}
function ateDone(){ window.vozReset?.(); closeSheet(); if (ateMl){ const l = L(S.me, viewDate); if (l.ate?.[ateMl] && !l.ate[ateMl].length) delete l.ate[ateMl]; save(); } ateMl = null; afterLog(); }
