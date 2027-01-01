/* DATOS DE LA MAQUETA
   Nombres y precios de venta: los reales de la tienda (catalogo.js).
   Cantidades, mínimos, costos, ventas y gastos: DE EJEMPLO, hasta tener los del negocio. */
const HOY = '2026-12-30';
const PIEZAS = {}, RECETAS = {};

// Los accesorios (estuche, discos, brocas, dados) NO se cuentan: siempre van con su cabezal.
// id, nombre corto, tipo, stock, mínimo, costo de ejemplo
[
 ['cabezal-taladro-percutor-66nm','Taladro 66Nm','cabezal',11,4,75],
 ['cabezal-taladro-percutor-86nm-20v','Taladro 86Nm','cabezal',2,3,100],
 ['cabezal-taladro-percutor-96nm-20v','Taladro 96Nm','cabezal',6,3,110],
 ['cabezal-taladro-percutor-96nm-con-mango-20v','Taladro 96Nm con mango','cabezal',4,2,128],
 ['cabezal-taladro-percutor-166nm-20v','Taladro 166Nm','cabezal',3,2,219],
 ['cabezal-amoladora-1000-20v','Amoladora 1000','cabezal',5,3,94],
 ['cabezal-amoladora-1200-20v','Amoladora 1200','cabezal',7,4,114],
 ['cabezal-miniamoladora-20v','Miniamoladora','cabezal',6,2,72],
 ['cabezal-llave-de-impacto-405nm-20v','Llave de impacto 405Nm','cabezal',8,3,84],
 ['cabezal-llave-de-impacto-550nm-20v','Llave de impacto 550Nm','cabezal',4,2,118],
 ['cabezal-rotomartillo-2-5j-26mm-20v','Rotomartillo 2.5J','cabezal',3,2,162],
 ['cabezal-rotomartillo-4-5j-20v','Rotomartillo 4.5J','cabezal',0,2,182],
 ['cabezal-atornillador-de-impacto-285nm-20v','Atornillador 285Nm','cabezal',5,2,98],
 ['cabezal-sierra-circular-7-1-4','Sierra circular 7¼"','cabezal',4,2,116],
 ['cabezal-linterna-2500-lumenes-20v','Linterna 2500','cabezal',9,3,60],
 ['bateria-2ah-20v','Batería 2Ah','bateria',24,10,28],
 ['bateria-4ah-20v','Batería 4Ah','bateria',9,12,52],
 ['bateria-5ah-20v','Batería 5Ah','bateria',13,8,66],
 ['bateria-8ah-20v','Batería 8Ah','bateria',4,2,136],
 ['bateria-10ah-20v','Batería 10Ah','bateria',2,2,172],
 ['cargador-2a','Cargador 2A','cargador',14,6,20],
 ['cargador-105w-4a-20v','Cargador 4A','cargador',12,8,33],
].forEach(([id,c,tipo,stock,min,costo]) => {
  const r = CAT[id];
  PIEZAS[id] = { id, c, n: r ? r.n : c, tipo, stock, min, costo, precio: r ? r.p : null, foto: r ? `fotos/${id}.webp` : null };
});

const A = { t66:'cabezal-taladro-percutor-66nm', t86:'cabezal-taladro-percutor-86nm-20v', t96:'cabezal-taladro-percutor-96nm-20v', t96m:'cabezal-taladro-percutor-96nm-con-mango-20v', t166:'cabezal-taladro-percutor-166nm-20v',
 a10:'cabezal-amoladora-1000-20v', a12:'cabezal-amoladora-1200-20v', mini:'cabezal-miniamoladora-20v', l405:'cabezal-llave-de-impacto-405nm-20v', l550:'cabezal-llave-de-impacto-550nm-20v', r25:'cabezal-rotomartillo-2-5j-26mm-20v', r45:'cabezal-rotomartillo-4-5j-20v',
 at:'cabezal-atornillador-de-impacto-285nm-20v', sc:'cabezal-sierra-circular-7-1-4', li:'cabezal-linterna-2500-lumenes-20v',
 b2:'bateria-2ah-20v', b4:'bateria-4ah-20v', b5:'bateria-5ah-20v', c2:'cargador-2a', c4:'cargador-105w-4a-20v' };

// Recetas sacadas del "incluye" de cada producto de la tienda. "b4*2" = 2 baterías 4Ah.
[
 ['combo-corta-perfora-y-ajusta-pro-3-en-1-20v','combo','a12 t66 l405 b4*2 c4'],
 ['combo-rompe-perfora-y-corta-3-en-1-pro-20v','combo','r45 a12 t86 b5*2 c4'],
 ['combo-rotomartillo-2-5j-taladro-66-amoladora-1200-20v','combo','r25 t66 a12 b4*2 c4'],
 ['combo-corta-perfora-y-ajusta-4-en-1-20v','combo','a10 t96 l550 li b4*2 c4'],
 ['combo-carpintero-pro-4-en-1-20v','combo','sc t96m at li b4*2 c4'],
 ['combo-taladro-percutor-166nm-amoladora-1200-20v','combo','t166 a12 b5*2 c4'],
 ['combo-amoladora-1200-taladro-percutor-96nm-20v','combo','a12 t96 b5*2 c4'],
 ['combo-llave-de-impacto-405nm-taladro-percutor-66nm-20v','combo','l405 t66 b4*2 c4'],
 ['combo-atornillador-de-impacto-285nm-taladro-percutor-96nm-20v','combo','at t96 b4*2 c4'],
 ['combo-sierra-circular-7-taladro-percutor-96nm-20v','combo','sc t96 b4*2 c4'],
 ['combo-taladro-percutor-66nm-miniamoladora-20v','combo','t66 mini b2*2 c2'],
 ['taladro-percutor-66nm-20v','kit','t66 b2*2 c2'],
 ['taladro-percutor-86nm-20v','kit','t86 b2*2 c2'],
 ['taladro-percutor-166nm-20v','kit','t166 b5*2 c4'],
 ['amoladora-1000-20v','kit','a10 b4*2 c4'],
 ['amoladora-1200-20v','kit','a12 b5*2 c4'],
 ['miniamoladora-20v','kit','mini b2 c2'],
 ['llave-de-impacto-405nm-20v','kit','l405 b2*2 c2'],
 ['llave-de-impacto-550nm-20v','kit','l550 b4*2 c4'],
 ['rotomartillo-2-5j-20v','kit','r25 b4*2 c4'],
 ['rotomartillo-4-5j-20v','kit','r45 b5*2 c4'],
 ['atornillador-de-impacto-285nm-20v','kit','at b2*2 c2'],
 ['sierra-circular-7-20v','kit','sc b4*2 c4'],
 ['linterna-2500-lumenes-20v','kit','li b2 c2'],
 ['set-de-2-baterias-2ah-cargador-2a-20v','kit','b2*2 c2'],
 ['set-de-2-baterias-4ah-cargador-4a-20v','kit','b4*2 c4'],
 ['set-de-2-baterias-5ah-cargador-4a-20v','kit','b5*2 c4'],
].forEach(([id,tipo,txt]) => {
  RECETAS[id] = { id, n: CAT[id].n, tipo, precio: CAT[id].p, foto: `fotos/${id}.webp`,
    items: txt.split(' ').map(x => { const [k,q] = x.split('*'); return [A[k], +(q||1)]; }) };
});

const costoReceta = id => RECETAS[id].items.reduce((s,[p,q]) => s + PIEZAS[p].costo*q, 0);

// Ventas de ejemplo (siempre las mismas): noviembre y diciembre 2026
const VENTAS = [];
(() => {
  let s = 41; const r = () => (s = (s*1103515245 + 12345) % 2147483648) / 2147483648;
  const peso = ['taladro-percutor-66nm-20v','taladro-percutor-66nm-20v','taladro-percutor-66nm-20v','combo-llave-de-impacto-405nm-taladro-percutor-66nm-20v','combo-llave-de-impacto-405nm-taladro-percutor-66nm-20v','combo-corta-perfora-y-ajusta-pro-3-en-1-20v','combo-corta-perfora-y-ajusta-pro-3-en-1-20v','combo-rompe-perfora-y-corta-3-en-1-pro-20v','combo-taladro-percutor-66nm-miniamoladora-20v','combo-carpintero-pro-4-en-1-20v','amoladora-1200-20v','combo-atornillador-de-impacto-285nm-taladro-percutor-96nm-20v','bateria-4ah-20v','bateria-4ah-20v','cabezal-amoladora-1200-20v','set-de-2-baterias-4ah-cargador-4a-20v','llave-de-impacto-405nm-20v','cabezal-linterna-2500-lumenes-20v'];
  for (const [mes, dias] of [['2026-11',30],['2026-12',30]]) for (let d=1; d<=dias; d++) {
    const f = `${mes}-${String(d).padStart(2,'0')}`, dom = new Date(f+'T12:00').getDay()===0;
    const n = dom ? (r()<.12?1:0) : Math.floor(r()*(mes==='2026-12'&&d<25?3.9:3)) ;
    for (let i=0;i<n;i++) {
      const id = peso[Math.floor(r()*peso.length)], x = r(), canal = x<.62?'WhatsApp':x<.82?'Web':'Mercado Libre';
      const p = RECETAS[id] || PIEZAS[id], q = PIEZAS[id] && r()<.3 ? 2 : 1;
      const costo = RECETAS[id] ? costoReceta(id) : p.costo;
      VENTAS.push({ fecha:f, id, n:p.n, q, precio:p.precio, costo, canal, com: canal==='Mercado Libre' ? Math.round(p.precio*q*.13) : 0 });
    }
  }
  VENTAS.reverse();
})();

const GASTOS = {
  '2026-11': [['Publicidad en Meta',0],['Cajas y embalaje',95],['Movilidad a la agencia',120]],
  '2026-12': [['Publicidad en Meta',250],['Cajas y embalaje',140],['Movilidad a la agencia',160]],
};

const MOVS = [
  { fecha:'2026-12-29', p:'bateria-4ah-20v', q:-2, por:'Venta: Combo corta perfora y ajusta pro' },
  { fecha:'2026-12-28', p:'bateria-4ah-20v', q:-1, por:'Venta suelta' },
  { fecha:'2026-12-22', p:'bateria-4ah-20v', q:10, por:'Entrada desde Excel' },
];

// Excel de ejemplo: así podría llegar escrita la guía del proveedor
const EXCEL = [
  { txt:'TALADRO PERCUTOR 66NM 20V KIT 2 BAT', q:6, costo:148, id:'taladro-percutor-66nm-20v' },
  { txt:'COMBO AMOLADORA + TALADRO 66 + LLAVE 405', q:3, costo:415, id:'combo-corta-perfora-y-ajusta-pro-3-en-1-20v' },
  { txt:'BATERIA LITIO 20V 4AH', q:10, costo:51, id:'bateria-4ah-20v' },
  { txt:'AMOLADORA 1200 20V SIN BATERIA', q:4, costo:103, id:'cabezal-amoladora-1200-20v' },
  { txt:'ATORN. IMPACTO 285NM 20V', q:2, costo:98, id:'', duda:['cabezal-atornillador-de-impacto-285nm-20v','atornillador-de-impacto-285nm-20v'] },
  { txt:'CARGADOR RAPIDO 4A', q:5, costo:33, id:'cargador-105w-4a-20v' },
];
