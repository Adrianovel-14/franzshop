/* Franzshopp (tienda nueva): buscador, catálogo con filtros, pedido por WhatsApp. */
import { indexar, buscar, parecidos } from '../lib/buscar';

type P = { id: string; n: string; c: string; p: number; o?: number; f: string; k: string; a?: number };
type C = { id: string; n: string; s: string; t: number };

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
const soles = (n: number) => 'S/ ' + Number(n).toLocaleString('es-PE', { maximumFractionDigits: 2 });
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Umami: cuenta una acción. Si Umami todavía no cargó, espera a que termine de cargar la página;
// si está bloqueado (bloqueador de anuncios), no pasa nada.
const medir = (nombre: string, datos?: Record<string, string | number>) => {
  const enviar = () => { try { (window as any).umami?.track(nombre, datos); } catch {} };
  if ((window as any).umami || document.readyState === 'complete') enviar();
  else addEventListener('load', enviar, { once: true });
};
// Píxel de Meta: le avisa a Facebook/Instagram una acción (solo existe en franzshopp.com; si no, no pasa nada)
const meta = (evento: string, datos?: Record<string, unknown>) => {
  try { (window as any).fbq?.('track', evento, { currency: 'PEN', ...datos }); } catch {}
};
// ¿Vino de un anuncio pagado de Meta? Los enlaces de los anuncios traen utm_source=meta y utm_medium=paid.
// Se recuerda 7 días en este navegador, para que siga valiendo si pasa a otros productos o vuelve después.
const ANUNCIO = 'franzshopp-anuncio';
const vieneDeAnuncio = () => {
  const u = new URLSearchParams(location.search);
  const ahora = u.get('utm_source') === 'meta' && u.get('utm_medium') === 'paid';
  try {
    if (ahora) localStorage.setItem(ANUNCIO, String(Date.now()));
    return ahora || Date.now() - Number(localStorage.getItem(ANUNCIO) || 0) < 7 * 864e5;
  } catch { return ahora; }
};
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, txt?: string) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (txt != null) n.textContent = txt;
  return n;
}

export function iniciarTienda() {
  const D = JSON.parse($('#fs-datos')!.textContent!) as { wa: string; base: string; sitio: string; p: P[]; c: C[]; d?: string[] };
  const P = D.p, base = D.base;
  const cats = Object.fromEntries(D.c.map((c) => [c.id, c]));
  const byId = Object.fromEntries(P.map((p) => [p.id, p]));
  const ix = indexar(P, (p) => p.n, (p) => p.k, D.d || []);
  const link = (id: string) => `${base}/producto/${id}/`;
  const wa = (t: string) => `https://wa.me/${D.wa}?text=${encodeURIComponent(t)}`;
  const avisame = (p: P) => wa(`Hola Franzshopp, ¿me avisan cuando tengan stock de: ${p.n}? ${D.sitio}/producto/${p.id}/`);
  const deAnuncio = vieneDeAnuncio();
  // "Hola Franzshopp, quiero…" pasa a "Hola Franzshopp, vi su anuncio y quiero…" (solo si vino de un anuncio)
  const conAnuncio = (t: string) => !deAnuncio || t.includes('vi su anuncio') ? t
    : t.replace(/^Hola Franzshopp, (¿?)(.)/, (_, p, c) => 'Hola Franzshopp, vi su anuncio' + (p ? '. ¿' + c.toUpperCase() : ' y ' + c));
  const hay = (id: string) => Object.hasOwn(byId, id);
  // en "Recomendados" y en búsquedas, lo que no tiene stock va al final
  const stockPrimero = (a: P, b: P) => (a.a ? 1 : 0) - (b.a ? 1 : 0);
  // buscador: entiende plurales, tildes, 1 letra de error y el diccionario (web/diccionario.js)
  const busca = (q: string) => {
    const r = buscar(ix, q);
    const pts = (p: P) => r.puntaje.get(p) || 0;
    return { conTexto: !r.vacia, list: r.lista, orden: (a: P, b: P) => stockPrimero(a, b) || pts(b) - pts(a) };
  };

  /* ---------- foto ---------- */
  function pic(p: P, cls: string, alt = '') {
    const box = el('span', cls);
    if (p.f) {
      const img = new Image(600, 600);
      img.src = p.f; img.alt = alt; img.loading = 'lazy'; img.decoding = 'async';
      img.addEventListener('error', () => { img.remove(); box.append(el('span', 'nopic', p.n)); }, { once: true });
      box.append(img);
    } else box.append(el('span', 'nopic', p.n));
    return box;
  }

  /* ---------- pedido ---------- */
  const KEY = 'franzshopp-pedido-nuevo';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch { /* sin almacenamiento */ } };
  // Se lee el pedido guardado y se limpia: solo productos que existen, con stock y cantidades enteras de 1 a 999.
  let cart: Record<string, number> = {};
  const quitados: string[] = [];
  try {
    const crudo = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (crudo && typeof crudo === 'object' && !Array.isArray(crudo)) {
      for (const [id, v] of Object.entries(crudo)) {
        const n = Math.floor(Number(v));
        if (!hay(id) || !Number.isFinite(n) || n < 1) continue;
        if (byId[id].a) { quitados.push(byId[id].n); continue; }
        cart[id] = Math.min(n, 999);
      }
    }
  } catch { cart = {}; }
  save();
  const lines = () => Object.entries(cart).filter(([id, n]) => hay(id) && !byId[id].a && n > 0).map(([id, n]) => ({ p: byId[id], n }));
  const total = () => lines().reduce((s, l) => s + l.p.p * l.n, 0);
  function mensaje() {
    const ls = lines();
    if (!ls.length) {
      // quien vino de un anuncio y está viendo un producto pregunta por ese producto
      const p = deAnuncio ? byId[location.pathname.match(/\/producto\/([^/]+)/)?.[1] || ''] : undefined;
      return p ? `Hola Franzshopp, quiero información de: ${p.n} (${soles(p.p)})` : 'Hola Franzshopp, quisiera información sobre sus herramientas.';
    }
    return ['Hola Franzshopp, quiero hacer este pedido:', '', ...ls.map((l) => `• ${l.n} x ${l.p.n} — ${soles(l.p.p * l.n)}`), '', `Total: ${soles(total())}`, '', 'Mi nombre:', 'Envío (ciudad) o recojo en almacén:'].join('\n');
  }
  function add(id: string, n = 1) {
    if (!hay(id) || byId[id].a) return;
    n = Math.max(1, Math.floor(n) || 1);
    cart[id] = Math.min((cart[id] || 0) + n, 999); save(); sync();
    medir('agregar', { producto: byId[id].n, cantidad: n });
    meta('AddToCart', { content_ids: [id], content_name: byId[id].n, content_type: 'product', value: byId[id].p * n });
    toast(cart[id] > 1 ? `Agregado: ${byId[id].n} (ya tienes ${cart[id]} en tu pedido)` : 'Agregado: ' + byId[id].n);
    const b = $('[data-cart-open]')!; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  }
  function sync() {
    const n = lines().reduce((s, l) => s + l.n, 0);
    $$('[data-cart-count]').forEach((x) => { x.textContent = String(n); x.hidden = !n; });
    $$('[data-cart-total]').forEach((x) => { x.textContent = soles(total()); });
    $$<HTMLAnchorElement>('[data-wa]').forEach((a) => { a.href = wa(mensaje()); });
    $$('[data-msg]').forEach((x) => { x.textContent = conAnuncio(mensaje()); });
    $$('[data-add]').forEach((b) => {
      const k = cart[b.dataset.add!] || 0;
      b.classList.toggle('is-in', k > 0);
      const s = $('span', b); if (s && !b.hasAttribute('data-qty-from')) s.textContent = k ? `En pedido (${k})` : 'Agregar';
    });
    const ul = $('[data-cart-lines]')!;
    ul.replaceChildren(...lines().map(({ p, n }) => {
      const li = el('li', 'line');
      li.append(pic(p, 'line__pic'));
      const info = el('div', 'line__info');
      const name = el('a', 'line__name', p.n); name.href = link(p.id);
      info.append(name, el('p', 'line__unit', soles(p.p) + ' c/u'));
      const qty = el('div', 'qty qty--sm'); qty.setAttribute('role', 'group'); qty.setAttribute('aria-label', 'Cantidad de ' + p.n);
      const minus = el('button', '', '−'); minus.type = 'button'; minus.setAttribute('aria-label', 'Quitar uno');
      const plus = el('button', '', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'Agregar uno');
      minus.onclick = () => { cart[p.id] = n - 1; if (cart[p.id] <= 0) delete cart[p.id]; save(); sync(); };
      plus.onclick = () => { cart[p.id] = Math.min(n + 1, 999); save(); sync(); };
      qty.append(minus, el('output', 'num', String(n)), plus);
      info.append(qty);
      li.append(info, el('p', 'line__total num', soles(p.p * n)));
      return li;
    }));
    $('[data-cart-empty]')!.hidden = lines().length > 0;
  }

  const tst = $('[data-toast]')!; let tt = 0;
  function toast(m: string, ms = 2200) { tst.textContent = m; tst.classList.add('is-on'); clearTimeout(tt); tt = window.setTimeout(() => tst.classList.remove('is-on'), ms); }
  if (quitados.length) toast(`Se quitó de tu pedido porque se agotó: ${quitados.join(', ')}`, 5000);

  /* ---------- tarjeta de producto ---------- */
  function card(p: P) {
    const li = el('li', p.a ? 'card card--agotado' : 'card');
    const a = el('a', 'card__open'); a.href = link(p.id);
    const media = el('span', 'card__media');
    media.append(pic(p, 'card__pic', p.n));
    if (p.a) media.append(el('span', 'badge badge--agotado', 'Sin stock'));
    else if (p.c === 'cabezales') media.append(el('span', 'badge', 'Sin batería'));
    else if (p.c === 'combos') media.append(el('span', 'badge badge--accent', 'Combo'));
    // en oferta (web/ofertas.js): etiqueta y precio normal tachado
    if (p.o && !p.a) media.append(el('span', 'badge badge--oferta', 'Oferta'));
    a.append(media);
    const body = el('span', 'card__body');
    body.append(el('span', 'card__cat', cats[p.c]?.s || ''), el('span', 'card__name', p.n));
    a.append(body);
    const foot = el('div', 'card__foot');
    if (p.o) {
      const pr = el('span', 'card__price card__price--oferta num');
      const s = el('s', 'antes'); s.append(el('span', 'visually-hidden', 'Antes '), soles(p.o));
      const ahora = el('span'); ahora.append(el('span', 'visually-hidden', 'Ahora '), soles(p.p));
      pr.append(s, ahora); foot.append(pr);
    } else foot.append(el('span', 'card__price num', soles(p.p)));
    if (p.a) {
      const w = el('a', 'add add--avisame'); w.href = avisame(p); w.target = '_blank'; w.rel = 'noopener';
      w.setAttribute('aria-label', 'Sin stock. Pedir aviso por WhatsApp cuando llegue ' + p.n);
      w.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/></svg><span>Avísame</span>';
      foot.append(w);
    } else {
      const b = el('button', 'add'); b.type = 'button'; b.dataset.add = p.id;
      b.setAttribute('aria-label', 'Agregar ' + p.n + ' al pedido');
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Agregar</span>';
      foot.append(b);
    }
    li.append(a, foot);
    return li;
  }

  /* ---------- catálogo (solo en la portada) ---------- */
  const grid = $('[data-grid]');
  const params = new URLSearchParams(location.search);
  const state = { cat: params.get('cat') && cats[params.get('cat')!] ? params.get('cat')! : 'todo', q: params.get('q') || '', sort: 'rel', min: null as number | null, max: null as number | null, page: 1 };
  const PAGE = 24;
  const q = $<HTMLInputElement>('#q')!;
  q.value = state.q;

  function results() {
    const { conTexto, list: l0, orden } = busca(state.q);
    // si "Desde" es mayor que "Hasta", se usa el rango al derecho (y se avisa en el panel de filtros)
    const alReves = state.min != null && state.max != null && state.min > state.max;
    const lo = alReves ? state.max : state.min, hi = alReves ? state.min : state.max;
    const list = l0.filter((p) => (state.cat === 'todo' || p.c === state.cat) && (lo == null || p.p >= lo) && (hi == null || p.p <= hi));
    const hint = $('[data-price-hint]');
    if (hint) { hint.hidden = !alReves; hint.textContent = alReves ? `"Desde" era mayor que "Hasta": te mostramos de ${soles(lo!)} a ${soles(hi!)}.` : ''; }
    if (state.sort === 'asc') list.sort((a, b) => a.p - b.p);
    else if (state.sort === 'desc') list.sort((a, b) => b.p - a.p);
    else if (state.sort === 'az') list.sort((a, b) => a.n.localeCompare(b.n, 'es'));
    else if (conTexto) list.sort(orden);
    else list.sort((a, b) => stockPrimero(a, b) || (b.f ? 1 : 0) - (a.f ? 1 : 0));
    return list;
  }
  function render() {
    if (!grid) return;
    const list = results();
    const shown = list.slice(0, state.page * PAGE);
    grid.replaceChildren(...shown.map(card));
    const more = $('[data-more]')!;
    more.hidden = shown.length >= list.length;
    more.textContent = `Ver más productos (${list.length - shown.length})`;
    $('[data-empty]')!.hidden = list.length > 0;
    // sin resultados: "Quizás te sirve" con lo más parecido (sin contar filtros de categoría o precio)
    const alt = list.length || !state.q ? [] : parecidos(ix, state.q, 4);
    $('[data-alt]')!.hidden = !alt.length;
    $('[data-alt-list]')!.replaceChildren(...alt.map(card));
    $<HTMLAnchorElement>('[data-wa-search]')!.href = wa('Hola Franzshopp, ¿tienen ' + (state.q || 'este producto') + '?');
    $('[data-result-count]')!.textContent = list.length === 1 ? '1 producto' : list.length + ' productos';
    const act = $('[data-active]')!; act.replaceChildren();
    const chip = (txt: string, fn: () => void) => { const b = el('button', 'chip', txt); b.type = 'button'; b.setAttribute('aria-label', 'Quitar filtro ' + txt); b.onclick = fn; act.append(b); };
    if (state.q) chip('“' + state.q + '”', () => { state.q = ''; q.value = ''; state.page = 1; render(); });
    if (state.cat !== 'todo') chip(cats[state.cat].n, () => setCat('todo', false));
    if (state.min != null) chip('Desde ' + soles(state.min), () => { state.min = null; $<HTMLInputElement>('[data-min]')!.value = ''; render(); });
    if (state.max != null) chip('Hasta ' + soles(state.max), () => { state.max = null; $<HTMLInputElement>('[data-max]')!.value = ''; render(); });
    act.hidden = !act.children.length;
    const nf = Number(state.cat !== 'todo') + Number(state.min != null) + Number(state.max != null);
    const fn = $('[data-filter-n]')!; fn.textContent = String(nf); fn.hidden = !nf;
    $('[data-apply]')!.textContent = list.length ? `Ver ${list.length} producto${list.length === 1 ? '' : 's'}` : 'Sin resultados';
    $$('.catbar__btn').forEach((b) => b.setAttribute('aria-current', String(b.dataset.cat === state.cat)));
    $$<HTMLInputElement>('input[name=cat]').forEach((i) => { i.checked = i.value === state.cat; });
    // la dirección refleja siempre la búsqueda y categoría actuales (al recargar se ve lo mismo)
    const u = new URL(location.href);
    if (state.q) u.searchParams.set('q', state.q); else u.searchParams.delete('q');
    if (state.cat !== 'todo') u.searchParams.set('cat', state.cat); else u.searchParams.delete('cat');
    if (u.href !== location.href) history.replaceState(null, '', u);
    sync();
  }
  const toCatalog = () => $('#catalogo')?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' });
  function setCat(id: string, scroll = true) {
    state.cat = id; state.page = 1; render();
    if (scroll) toCatalog();
  }

  if (grid) {
    const flist = $('[data-filter-list]')!;
    [{ id: 'todo', n: 'Todas', t: P.length }, ...D.c].forEach((c) => {
      const li = el('li'); const lab = el('label', 'radio');
      const inp = el('input'); inp.type = 'radio'; inp.name = 'cat'; inp.value = c.id;
      lab.append(inp, el('span', 'radio__txt', c.n), el('span', 'radio__n num', String(c.t)));
      li.append(lab); flist.append(li);
    });
    flist.addEventListener('change', (e) => { const t = e.target as HTMLInputElement; if (t.name === 'cat') setCat(t.value, false); });
    $('[data-more]')!.addEventListener('click', () => { state.page++; render(); });
    $<HTMLSelectElement>('[data-sort]')!.addEventListener('change', (e) => { state.sort = (e.target as HTMLSelectElement).value; render(); });
    const num = (v: string) => (v === '' ? null : Math.max(0, Number(v)));
    $('[data-min]')!.addEventListener('input', (e) => { state.min = num((e.target as HTMLInputElement).value); state.page = 1; render(); });
    $('[data-max]')!.addEventListener('input', (e) => { state.max = num((e.target as HTMLInputElement).value); state.page = 1; render(); });
    $('[data-clear]')!.addEventListener('click', () => {
      Object.assign(state, { cat: 'todo', q: '', sort: 'rel', min: null, max: null, page: 1 });
      q.value = ''; $<HTMLSelectElement>('[data-sort]')!.value = 'rel'; $<HTMLInputElement>('[data-min]')!.value = ''; $<HTMLInputElement>('[data-max]')!.value = ''; render();
    });

    // filtros: en celular salen desde abajo
    const fPanel = $('[data-filters]')!, fBack = $('.sheet-backdrop')!, fOpen = $('[data-filters-open]')!;
    const isSheet = () => !matchMedia('(min-width: 64rem)').matches;
    let lastFocus: HTMLElement | null = null;
    const open = () => {
      if (!isSheet()) { fPanel.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }); return; }
      lastFocus = document.activeElement as HTMLElement;
      fBack.hidden = false; fPanel.classList.add('is-open'); fOpen.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('no-scroll');
      fPanel.setAttribute('role', 'dialog'); fPanel.setAttribute('aria-modal', 'true');
      requestAnimationFrame(() => $('.filters__head .icon-btn', fPanel)?.focus());
    };
    const close = () => {
      if (!fPanel.classList.contains('is-open')) return;
      fPanel.classList.remove('is-open'); fBack.hidden = true; fOpen.setAttribute('aria-expanded', 'false');
      document.documentElement.classList.remove('no-scroll');
      fPanel.removeAttribute('role'); fPanel.removeAttribute('aria-modal');
      lastFocus?.focus(); toCatalog();
    };
    fOpen.addEventListener('click', open);
    $$('[data-filters-close]').forEach((b) => b.addEventListener('click', close));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    // si se gira la tablet y pasa a vista de computadora, se cierra el panel (si no, la página queda sin desplazarse)
    matchMedia('(min-width: 64rem)').addEventListener('change', (e) => { if (e.matches) close(); });
    const head = $('.filters__head', fPanel)!;
    let y0: number | null = null;
    head.addEventListener('pointerdown', (e) => { if (isSheet() && !(e.target as Element).closest('button')) { y0 = e.clientY; head.setPointerCapture(e.pointerId); } });
    head.addEventListener('pointermove', (e) => { if (y0 != null) fPanel.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
    const end = (e: PointerEvent) => { if (y0 == null) return; const d = e.clientY - y0; y0 = null; fPanel.style.transform = ''; if (d > 90) close(); };
    head.addEventListener('pointerup', end); head.addEventListener('pointercancel', end);

    render();
    if (state.q || params.has('cat')) requestAnimationFrame(toCatalog);
    // búsqueda pendiente: alguien buscó desde otra página y llegó aquí → se cuenta ahora
    if (sessionStorage.getItem('fs-medir-busqueda')) { sessionStorage.removeItem('fs-medir-busqueda'); medirBusqueda(state.q); }
  }

  /* ---------- buscador con sugerencias ---------- */
  const form = $<HTMLFormElement>('[data-search]')!;
  const sug = $('#suggest')!;
  let active = -1, t = 0;
  function suggest() {
    const { conTexto, list, orden } = busca(q.value);
    if (!conTexto) { closeSug(); return; }
    list.sort(orden);
    sug.replaceChildren();
    // sin resultados: se muestran los más parecidos en vez de una lista vacía
    const mostrar = list.length ? list : parecidos(ix, q.value, 4);
    if (!list.length && mostrar.length) { const h = el('li', 'suggest__head', 'No lo encontramos tal cual. Quizás te sirve:'); h.setAttribute('role', 'presentation'); sug.append(h); }
    mostrar.slice(0, 6).forEach((p, i) => {
      const li = el('li', 'suggest__item'); li.id = 'sg-' + i; li.setAttribute('role', 'option'); li.dataset.href = link(p.id);
      li.append(pic(p, 'suggest__pic'));
      const tx = el('span', 'suggest__txt'); tx.append(el('span', 'suggest__name', p.n), el('span', 'suggest__cat', p.a ? 'Sin stock por ahora' : cats[p.c]?.n || ''));
      li.append(tx, el('span', 'suggest__price num', soles(p.p)));
      sug.append(li);
    });
    const all = el('li', 'suggest__all'); all.setAttribute('role', 'option'); all.id = 'sg-all';
    all.textContent = list.length ? `Ver los ${list.length} resultados de “${q.value.trim()}”` : `Sin resultados para “${q.value.trim()}”. Pregúntanos por WhatsApp`;
    sug.append(all);
    sug.hidden = false; q.setAttribute('aria-expanded', 'true'); active = -1;
  }
  // Umami: cuenta una búsqueda, con o sin resultados
  function medirBusqueda(texto: string) {
    if (!texto) return;
    const r = buscar(ix, texto).lista.length;
    medir(r ? 'busqueda' : 'busqueda-sin-resultados', { texto: texto.toLowerCase(), resultados: r });
  }
  function closeSug() { sug.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); active = -1; }
  function runSearch() {
    const texto = q.value.trim();
    if (!grid) {
      // fuera de la portada (categoría, ficha): la página cambia antes de poder avisar a Umami,
      // así que se anota y se cuenta al llegar a la portada (ver "búsqueda pendiente" arriba)
      if (texto) sessionStorage.setItem('fs-medir-busqueda', texto);
      form.submit(); return;
    }
    medirBusqueda(texto);
    state.q = texto; state.page = 1; state.cat = 'todo'; closeSug(); render();
    toCatalog();
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); runSearch(); });
  q.addEventListener('input', () => { clearTimeout(t); t = window.setTimeout(suggest, 90); });
  q.addEventListener('focus', () => { if (q.value.trim()) suggest(); });
  q.addEventListener('keydown', (e) => {
    const items = $$('[role=option]', sug);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (sug.hidden) suggest();
      e.preventDefault();
      if (!items.length) return;
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((it, i) => it.setAttribute('aria-selected', String(i === active)));
      q.setAttribute('aria-activedescendant', items[active].id);
    } else if (e.key === 'Enter') {
      const it = items[active];
      if (it?.dataset.href) { e.preventDefault(); location.href = it.dataset.href; }
    } else if (e.key === 'Escape') closeSug();
  });
  sug.addEventListener('mousedown', (e) => e.preventDefault());
  sug.addEventListener('click', (e) => {
    const it = (e.target as Element).closest<HTMLElement>('[role=option]'); if (!it) return;
    if (it.dataset.href) location.href = it.dataset.href; else runSearch();
  });
  q.addEventListener('blur', () => setTimeout(closeSug, 120));
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/input|textarea|select/i.test((document.activeElement as Element).tagName)) { e.preventDefault(); q.focus(); }
  });

  /* ---------- clics globales ---------- */
  const cartDlg = $<HTMLDialogElement>('[data-cart]')!;
  document.addEventListener('click', (e) => {
    const tg = e.target as Element;
    // Umami: botones de WhatsApp (no detiene el clic: WhatsApp se abre igual)
    const w = tg.closest<HTMLAnchorElement>('a[href*="wa.me"]');
    if (w) {
      const txt = new URL(w.href).searchParams.get('text') || '';
      // con productos en el carrito es un pedido; con el carrito vacío solo es una pregunta (botón flotante, portada)
      if (w.matches('[data-wa]') && lines().length) {
        medir('pedido-whatsapp', { total: total(), productos: lines().length });
        // el pedido por WhatsApp es el "checkout" de esta tienda: Meta lo usa para medir pedidos y su valor
        meta('InitiateCheckout', { content_ids: lines().map((l) => l.p.id), content_type: 'product', value: total(), num_items: lines().reduce((s, l) => s + l.n, 0) });
      }
      else if (txt.includes('me avisan cuando tengan stock')) medir('avisame', { producto: txt.split('stock de: ')[1]?.split('?')[0] || '' });
      else { medir('preguntar-whatsapp', { pagina: location.pathname }); meta('Contact'); }
      // después de medir: el mensaje avisa que vino del anuncio (menos en reclamos y consultas de datos personales)
      if (deAnuncio && !/libro-de-reclamaciones|privacidad/.test(location.pathname)) w.href = wa(conAnuncio(txt || mensaje()));
    }
    const a = tg.closest<HTMLElement>('[data-add]');
    if (a) {
      e.preventDefault();
      const from = a.dataset.qtyFrom ? Number($(a.dataset.qtyFrom)?.textContent || 1) : 1;
      add(a.dataset.add!, from);
      return;
    }
    if (tg.closest('[data-cart-open]')) { cartDlg.showModal(); return; }
    const cl = tg.closest('[data-close]');
    if (cl) { cl.closest('dialog')?.close(); return; }
    const c = tg.closest<HTMLElement>('[data-cat]');
    if (c && grid) { e.preventDefault(); setCat(c.dataset.cat!, true); }
  });
  cartDlg.addEventListener('click', (e) => { if (e.target === cartDlg) cartDlg.close(); });

  // cantidad en la ficha de producto
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => {
    const out = $(b.dataset.target!)!;
    out.textContent = String(Math.max(1, Number(out.textContent) + Number(b.dataset.step)));
  }));

  // inclinación suave de la foto con el mouse (solo computadora)
  if (!quieto() && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('[data-tilt]').forEach((node) => {
      const max = Number(node.dataset.tilt) || 6;
      const inner = node.firstElementChild as HTMLElement;
      let raf = 0;
      node.addEventListener('pointermove', (e) => {
        const r = node.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          inner.style.transform = `perspective(900px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg)`;
          node.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%');
          node.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%');
        });
      });
      node.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); inner.style.transform = ''; });
    });
  }

  // galería de fotos en la ficha: puntos y flechas siguen a la foto visible
  $$('[data-galeria]').forEach((g) => {
    const pista = $('.galeria__pista', g)!;
    const puntos = $$<HTMLButtonElement>('[data-ir]', g);
    const prev = $<HTMLButtonElement>('[data-dir="-1"]', g)!, next = $<HTMLButtonElement>('[data-dir="1"]', g)!;
    const actual = () => Math.round(pista.scrollLeft / pista.clientWidth);
    const ir = (i: number) => pista.scrollTo({ left: Math.max(0, Math.min(puntos.length - 1, i)) * pista.clientWidth });
    const pintar = () => {
      const i = actual();
      puntos.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
      prev.disabled = i === 0; next.disabled = i === puntos.length - 1;
    };
    pista.addEventListener('scroll', () => requestAnimationFrame(pintar), { passive: true });
    puntos.forEach((b) => b.addEventListener('click', () => ir(Number(b.dataset.ir))));
    [prev, next].forEach((b) => b.addEventListener('click', () => ir(actual() + Number(b.dataset.dir))));
    pista.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); ir(actual() + (e.key === 'ArrowRight' ? 1 : -1)); }
    });
    pintar();
  });

  const setTop = () => document.documentElement.style.setProperty('--sticky-top', ($('.header') as HTMLElement).offsetHeight + 'px');
  setTop(); addEventListener('resize', setTop);
  sync();
}
