// Lee el catálogo y las campañas de la tienda actual (web/data.js y web/banners.js).
// Así hay una sola fuente: si cambias un precio o una oferta allí, cambia en las dos tiendas.
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { indexar, buscar } from './buscar';

export type Producto = {
  id: string; nombre: string; marca: string; cat: string; precio: number;
  potencia?: string; incluye?: string; uso?: string; texto?: string; foto?: string;
  antes?: number; // precio normal tachado cuando el producto está en oferta (web/ofertas.js)
};
export type Categoria = { id: string; nombre: string; corto: string; total: number };
export type Banner = {
  tema?: string; etiqueta?: string; titulo: string; texto?: string;
  boton?: { texto: string; ir: string }; productos?: string[];
  ofertas?: Record<string, number>; desde?: string; hasta?: string; lugar?: string;
  heroe?: { foto: string; dado: string; bateria: string; cifra?: number; unidad?: string };
};

function leer(archivo: string) {
  const window: Record<string, unknown> = {};
  const ruta = resolve(process.cwd(), '../web', archivo);
  if (!existsSync(ruta)) return window;
  runInNewContext(readFileSync(ruta, 'utf8'), { window });
  return window;
}
const w = { ...leer('data.js'), ...leer('banners.js'), ...leer('agotados.js'), ...leer('ofertas.js'), ...leer('diccionario.js'), ...leer('fotos-extra.js') } as any;

export const tienda = w.FS as { tienda: string; whatsapp: string; categorias: Categoria[]; productos: Producto[] };
export const productos = tienda.productos;
export const categorias = tienda.categorias;
export const whatsapp = tienda.whatsapp;
export const porId = Object.fromEntries(productos.map((p) => [p.id, p]));
export const catPorId = Object.fromEntries(categorias.map((c) => [c.id, c]));
// Ofertas (web/ofertas.js): el precio pasa a ser el de oferta y el normal queda en "antes" (sale tachado).
// Así el pedido, el buscador, el orden por precio y Google usan el precio de oferta sin tocar nada más.
for (const [id, valor] of Object.entries((w.FS_OFERTAS ?? {}) as Record<string, unknown>)) {
  const p = porId[id]; const oferta = Number(valor);
  if (!p) { console.warn(`[ofertas.js] No existe ningún producto con el código "${id}". Revisa que esté bien escrito.`); continue; }
  if (!(oferta > 0 && oferta < p.precio)) { console.warn(`[ofertas.js] "${id}": la oferta (${valor}) debe ser menor que el precio normal (${p.precio}). No se aplicó.`); continue; }
  p.antes = p.precio; p.precio = oferta;
}
export const banners: Banner[] = w.FS_BANNERS ?? [];

// Productos sin stock (web/agotados.js). Si un código no existe, se avisa al compilar.
const listaAgotados: string[] = Array.isArray(w.FS_AGOTADOS) ? w.FS_AGOTADOS.map((s: unknown) => String(s).trim()).filter(Boolean) : [];
for (const id of listaAgotados) {
  if (!porId[id]) console.warn(`[agotados.js] No existe ningún producto con el código "${id}". Revisa que esté bien escrito.`);
}
const setAgotados = new Set(listaAgotados);
export const agotado = (id: string) => setAgotados.has(id);

// Diccionario del buscador (web/diccionario.js). Al armar la tienda se avisa si una palabra no encuentra nada.
export const diccionario: string[] = Array.isArray(w.FS_DICCIONARIO) ? w.FS_DICCIONARIO.map((s: unknown) => String(s).trim()).filter((s: string) => s.includes('=')) : [];
export const textoBusqueda = (p: Producto) => [catPorId[p.cat]?.nombre, p.marca, p.potencia, p.incluye, p.uso].filter(Boolean).join(' ');
{
  const ix = indexar(productos, (p) => p.nombre, textoBusqueda, []);
  for (const linea of diccionario) {
    const [k, v = ''] = linea.split('=');
    for (const op of v.split(',').map((x) => x.trim()).filter(Boolean)) {
      if (!buscar(ix, op).lista.length) console.warn(`[diccionario.js] "${k.trim()} = ${op}": ningún producto tiene "${op}". Revisa cómo está escrito.`);
    }
  }
}

// Datos del negocio (pie de página, mensajes y, más adelante, Google)
export const negocio = {
  ciudad: 'Arequipa',
  //   = espacio que no se corta (para que "p. m." no quede partido en dos líneas)
  horario: 'lunes a sábado, 8:30 a. m. a 10:30 p. m.',
  recojo: 'Recojo en almacén en Arequipa, coordinando por WhatsApp',
  // Datos legales: salen en el pie, en el Libro de Reclamaciones y en el aviso de privacidad
  // RUC 10 = persona natural: la razón social legal es el nombre del dueño; FranzShopp es el nombre comercial
  razonSocial: 'Franz Brandon Patrick Ponce Boza',
  nombreComercial: 'FranzShopp',
  ruc: '10731008812',
  // Domicilio fiscal: sale en la hoja de reclamación y en el aviso de privacidad
  domicilio: 'Calle Lima 109 A, Urb. Vallecito, Arequipa, Perú',
  // Correo para reclamos: la hoja de reclamación también se envía aquí (con copia al cliente)
  correo: 'franzshoppe@hotmail.com',
  garantia: '1 año de garantía del fabricante',
  // Redes sociales
  tiktok: 'https://www.tiktok.com/@franzshopp',
  tiktokUsuario: '@franzshopp',
  tiktokSeguidores: '67 mil',
  // Página de Facebook nueva (creada 2026-12-17 para Meta Ads; la vieja quedó en un perfil baneado)
  facebook: 'https://www.facebook.com/profile.php?id=61597658733255',
  // Píxel de Meta (conjunto de datos "Franzshopp web" del portafolio FranzShopp)
  pixelMeta: '2249372442669418',
  // Envíos y pagos (página /envios-pagos-garantia/)
  agencia: 'Shalom',
  pagos: ['Yape', 'Plin', 'Transferencia bancaria', 'Tarjeta de crédito o débito'],
};

export const soles = (n: number) =>
  'S/ ' + Number(n).toLocaleString('es-PE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
// Dirección completa de la tienda (para links que se mandan por WhatsApp)
export const sitio = (process.env.SITE ?? 'https://franzshopp.com') + base;
export const avisameTexto = (p: Producto) =>
  `Hola Franzshopp, ¿me avisan cuando tengan stock de: ${p.nombre}? ${sitio}/producto/${p.id}/`;
// En franzshopp.com las fotos van dentro de la propia tienda (/fotos).
// En la copia de GitHub Pages se toman de la tienda actual (/franzshop/fotos) para no subirlas dos veces.
export const fotosBase = process.env.FOTOS ?? base;
// "?v=..." = huella de la foto: si cambias una foto (aunque tenga el mismo nombre), cambia la huella
// y los navegadores la vuelven a descargar en vez de mostrar la vieja que tenían guardada.
const huellas = new Map<string, string>();
const conVersion = (f: string) => {
  if (!huellas.has(f)) {
    const ruta = resolve(process.cwd(), '../web', f);
    huellas.set(f, existsSync(ruta) ? createHash('md5').update(readFileSync(ruta)).digest('hex').slice(0, 8) : '');
  }
  const v = huellas.get(f);
  return `${fotosBase}/${f}${v ? `?v=${v}` : ''}`;
};
export const foto = (p?: Producto) => (p?.foto ? conVersion(p.foto) : '');
// Todas las fotos de un producto: la de data.js primero y luego las de web/fotos-extra.js
const fotosExtra: Record<string, string[]> = w.FS_FOTOS_EXTRA ?? {};
for (const id of Object.keys(fotosExtra)) {
  if (!porId[id]) console.warn(`[fotos-extra.js] No existe ningún producto con el código "${id}". Revisa que esté bien escrito.`);
}
export const fotosDe = (p: Producto) =>
  [p.foto, ...(fotosExtra[p.id] ?? [])].filter(Boolean).map((f) => conVersion(f as string));
export const waLink = (texto: string) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}`;
export const minimoDe = (cat: string) => Math.min(...productos.filter((p) => p.cat === cat).map((p) => p.precio));

// Foto de portada de cada categoría (las mismas que la tienda actual)
const portadas: Record<string, string> = {
  combos: 'combo-constructor-5-en-1-20v', inalambricas: 'taladro-percutor-66nm-20v', cabezales: 'cabezal-sierra-ingleteadora-20v',
  '42v-16v': 'amoladora-2600w-9-42v', electricas: 'sierra-circular-1600w', baterias: 'bateria-10ah-20v',
  medicion: 'nivel-laser-12-lineas-20v', accesorios: 'set-de-dados-de-alto-impacto-10-piezas', wadfow: 'mesa-de-trabajo',
};
export const portada = (cid: string) => {
  const p = porId[portadas[cid]];
  return p?.foto ? p : productos.find((x) => x.cat === cid && x.foto);
};
