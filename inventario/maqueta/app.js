'use strict';
const $ = (s, r=document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S = n => 'S/ ' + Math.round(n).toLocaleString('en-US').replace(/^-/,'−');
const MES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const dia = f => f===HOY ? 'Hoy' : `${+f.slice(8)} ${MES[+f.slice(5,7)-1].slice(0,3)}`;
const pl = (n, a, b) => `${n} ${n===1?a:b}`;
const TIPOS = { cabezal:'Cabezales', bateria:'Baterías', cargador:'Cargadores' };
const I = {
  stock:'<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
  entradas:'<path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  combos:'<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.500" y="13.500" width="7.500" height="7.500" rx="1.500"/><path d="M17.250 4v6.500M14 7.250h6.500M4 17.250h6.500"/>',
  ventas:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.500 8h5M9.500 12h5"/>',
  rentabilidad:'<path d="M4 20V4M4 20h16"/><path d="m8 15 3.500-4 3 2.500L20 7"/>',
  lupa:'<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4 4"/>', x:'<path d="m6 6 12 12M18 6 6 18"/>', mas:'<path d="M12 5v14M5 12h14"/>', menos:'<path d="M5 12h14"/>',
  alerta:'<path d="M12 4 2.500 20h19z"/><path d="M12 10v4.500M12 17.300v.1"/>', ok:'<path d="m5 12.500 4.500 4.500L19 7.500"/>', hoja:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6M12 12v4"/>',
  cargador:'<rect x="5" y="8" width="14" height="10" rx="2"/><path d="M9 8V5M15 8V5M12.500 10.500 11 13h2.500L12 15.500"/>', accesorio:'<rect x="3" y="8" width="18" height="11" rx="2"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>'
};
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const foto = (o, cls='') => o.foto ? `<img class="pic ${cls}" src="${o.foto}" alt="" width="240" height="240" loading="lazy">` : `<span class="pic pic--ico ${cls}">${ico(o.tipo==='cargador'?'cargador':'accesorio')}</span>`;

const prod = id => RECETAS[id] || PIEZAS[id];
const itemsDe = id => RECETAS[id] ? RECETAS[id].items : [[id,1]];
const costoDe = id => RECETAS[id] ? costoReceta(id) : PIEZAS[id].costo;
const esLote = id => !!RECETAS[id];
function alcanza(items) {           // cuántos se pueden armar y qué pieza lo frena
  let n = Infinity, freno = null;
  for (const [p,q] of items) { const k = Math.floor(PIEZAS[p].stock/q); if (k<n) { n=k; freno=p; } }
  return { n: n===Infinity?0:n, freno };
}
const estado = p => p.stock===0 ? ['cero','Agotado'] : p.stock<=p.min ? ['bajo','Por acabarse'] : ['bien',''];
const etiqueta = p => { const [k,t] = estado(p); return t ? `<span class="tag tag--${k}">${ico('alerta')}${t}</span>` : ''; };
const usadaEn = id => Object.values(RECETAS).filter(r => r.items.some(([p]) => p===id));
const enCombos = id => { const n = usadaEn(id).length; return n ? `en ${pl(n,'combo o kit','combos y kits')}` : 'se vende suelto'; };

let avisoT; function aviso(t) { const a=$('#aviso'); a.innerHTML = ico('ok')+`<span>${esc(t)}</span>`; a.classList.add('on'); clearTimeout(avisoT); avisoT=setTimeout(()=>a.classList.remove('on'),3800); }
const stepper = (acc, i, q, nom) => `<span class="step"><button type="button" data-a="${acc}" data-i="${i}" data-d="-1" aria-label="Quitar uno de ${esc(nom)}">${ico('menos')}</button><output class="num">${q}</output><button type="button" data-a="${acc}" data-i="${i}" data-d="1" aria-label="Agregar uno de ${esc(nom)}">${ico('mas')}</button></span>`;
const titulo = (h, sub, extra='') => `<div class="top"><div><h1>${h}</h1><p>${sub}</p></div>${extra}</div>`;

/* ---------- buscador de productos (entradas, ventas, armar combo) ---------- */
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function buscador(caja, { ids, texto, elegir, max=8 }) {
  caja.innerHTML = `<div class="busca">${ico('lupa')}<input type="text" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="${caja.id}-l" placeholder="${texto}" aria-label="${texto}" autocomplete="off"><ul id="${caja.id}-l" role="listbox" hidden></ul></div>`;
  const inp = $('input',caja), ul = $('ul',caja); let res=[], sel=0;
  const pinta = () => {
    const q = norm(inp.value.trim()).split(/\s+/);
    res = ids().filter(id => { const t=norm(prod(id).n+' '+(prod(id).c||'')); return q.every(w=>t.includes(w)); }).slice(0,max);
    sel = 0; dibuja(); };
  const dibuja = () => {
    ul.innerHTML = res.map((id,i)=>{ const p=prod(id); const k = esLote(id) ? `${p.tipo==='kit'?'Kit':'Combo'} · alcanza para ${alcanza(p.items).n}` : p.stock ? `${pl(p.stock,'unidad','unidades')} en stock` : 'Agotado';
      return `<li role="option" id="${caja.id}-${i}" data-n="${i}" aria-selected="${i===sel}">${foto(p)}<span><b>${esc(p.n)}</b><small>${k}</small></span></li>`; }).join('') || '<li class="nada">No hay ningún producto con ese nombre</li>';
    ul.hidden=false; inp.setAttribute('aria-expanded','true'); inp.setAttribute('aria-activedescendant', res.length?`${caja.id}-${sel}`:''); };
  const cierra = () => { ul.hidden=true; inp.setAttribute('aria-expanded','false'); inp.removeAttribute('aria-activedescendant'); };
  const toma = i => { if(!res[i]) return; inp.value=''; cierra(); elegir(res[i]); };
  inp.onfocus = inp.oninput = pinta; inp.onblur = cierra;
  inp.onkeydown = e => { if (ul.hidden) return;
    if (e.key==='ArrowDown'||e.key==='ArrowUp') { e.preventDefault(); if(!res.length) return; sel=(sel+(e.key==='ArrowDown'?1:-1)+res.length)%res.length; dibuja(); $(`#${caja.id}-${sel}`).scrollIntoView({block:'nearest'}); }
    if (e.key==='Enter') { e.preventDefault(); toma(sel); } if (e.key==='Escape') { e.preventDefault(); e.stopPropagation(); cierra(); } };
  ul.onmousedown = e => { e.preventDefault(); const li=e.target.closest('[data-n]'); if(li) toma(+li.dataset.n); };
}

/* lista "antes → después" de las piezas que cambian */
function cambios(mapa, signo) {
  const ids = Object.keys(mapa); if (!ids.length) return '';
  return `<ul class="cambios">${ids.map(id=>{ const p=PIEZAS[id], q=mapa[id], d=p.stock+signo*q;
    return `<li class="${d<0?'falta':''}">${foto(p)}<span class="cambios__n">${esc(p.c)}<small>${d<0?`Falta${-d===1?'':'n'} ${-d}`:signo<0&&d<=p.min?(d===0?'Se queda en cero':'Queda por acabarse'):''}</small></span><b class="num mov">${signo<0?'−':'+'}${q}</b><span class="num ad">${p.stock} → <b>${Math.max(d,0)}</b></span></li>`; }).join('')}</ul>`;
}
const juntar = pares => pares.reduce((m,[p,q]) => (m[p]=(m[p]||0)+q, m), {});

/* piezas sueltas con su cantidad: así se ve todo lo que entra o sale */
const sueltas = (items, k=1) => `<ul class="sueltas">${items.map(([p,q])=>`<li>${foto(PIEZAS[p])}<span><b class="num">${q*k}</b> ${esc(PIEZAS[p].c)}</span></li>`).join('')}</ul>`;

/* ================= STOCK ================= */
const st = { ver:'piezas', tipo:'todo', q:'', qc:'' };
const porAcabarse = () => Object.values(PIEZAS).filter(p=>p.stock>0&&p.stock<=p.min).sort((a,b)=>a.stock/a.min-b.stock/b.min);
function vStock(m) {
  const ps = Object.values(PIEZAS), valor = ps.reduce((s,p)=>s+p.stock*p.costo,0), nAgot = ps.filter(p=>p.stock===0).length, nBajo = porAcabarse().length;
  m.innerHTML = titulo('Stock', `${ps.reduce((s,p)=>s+p.stock,0)} piezas sueltas guardadas, ${S(valor)} a precio de costo`, `<a class="btn btn--accent" href="#entradas">${ico('mas')}Añadir stock</a>`) +
  `<div class="seg" role="group" aria-label="Qué ver del stock">${[['piezas','Piezas'],['combos','Combos'],['bajos',`Por acabarse <b class="num">${nBajo}</b>`],['agotados',`Agotados <b class="num">${nAgot}</b>`]].map(([k,t])=>`<button type="button" data-a="ver" data-i="${k}" aria-pressed="${st.ver===k}">${t}</button>`).join('')}</div><div id="sub" class="sub"></div>`;
  ({ piezas:sPiezas, combos:sCombos, bajos:sBajos, agotados:sAgotados })[st.ver]($('#sub'));
}
function sPiezas(m) {
  const ps = Object.values(PIEZAS);
  const energia = ps.filter(p=>p.tipo==='bateria'||p.tipo==='cargador');
  m.innerHTML = `
  <section class="energia" aria-labelledby="he"><h2 id="he">Baterías y cargadores</h2><p class="nota">Casi todos los combos salen de aquí. Cuando una se acaba, frena varios a la vez.</p>
    <div class="energia__fila">${energia.map(p=>`<button type="button" class="pila pila--${estado(p)[0]}" data-a="pieza" data-i="${p.id}"><span class="pila__n num">${p.stock}</span><span class="pila__c">${esc(p.c)}</span><span class="pila__e">${estado(p)[1]?ico('alerta')+estado(p)[1]:`${usadaEn(p.id).length?usadaEn(p.id).length+" combos y kits":"Se vende suelta"}`}</span></button>`).join('')}</div></section>
  <section><div class="filtros"><div class="busca busca--f">${ico('lupa')}<input id="fq" type="search" placeholder="Buscar pieza" aria-label="Buscar pieza" value="${esc(st.q)}"></div>
    <div class="chips" role="group" aria-label="Tipo de pieza">${[['todo','Todo'],...Object.entries(TIPOS)].map(([k,t])=>`<button type="button" class="chip" data-a="tipo" data-i="${k}" aria-pressed="${st.tipo===k}">${t}</button>`).join('')}</div></div>
  <div id="lista"></div></section>`;
  $('#fq').oninput = e => { st.q=e.target.value; listaStock(); }; listaStock();
}
function listaStock() {
  const q = norm(st.q), ps = Object.values(PIEZAS).filter(p => (st.tipo==='todo'||p.tipo===st.tipo) && norm(p.n+' '+p.c).includes(q));
  $('#lista').innerHTML = ps.length ? tablaPiezas(ps)
  : `<div class="vacio"><p>Ninguna pieza coincide con lo que buscas.</p><button type="button" class="btn btn--line" data-a="limpiar">Quitar filtros</button></div>`;
}
const tablaPiezas = ps => `<table class="t t--stock"><thead><tr><th>Pieza</th><th class="r m0">Costo</th><th class="r m0">Venta suelta</th><th class="r m0">Mínimo</th><th class="r">Stock</th></tr></thead><tbody>${ps.map(p=>`<tr data-a="pieza" data-i="${p.id}"><td><div class="prod">${foto(p)}<div><button type="button" class="link" data-a="pieza" data-i="${p.id}">${esc(p.n)}</button><small>${enCombos(p.id)}</small></div></div></td><td class="r num m0">${S(p.costo)}</td><td class="r num m0">${p.precio?S(p.precio):'<span class="gris">No se vende</span>'}</td><td class="r num m0">${p.min}</td><td class="r cant">${etiqueta(p)}<b class="num">${p.stock}</b></td></tr>`).join('')}</tbody></table>`;
function hojaPieza(id) {
  const p = PIEZAS[id], u = usadaEn(id), mv = MOVS.filter(x=>x.p===id).slice(0,6);
  abrir(`<div class="hoja__cab">${foto(p,'pic--g')}<div><h2>${esc(p.n)}</h2><p class="nota">${TIPOS[p.tipo]}${p.precio?`, suelto a ${S(p.precio)}`:''}</p></div></div>
  <div class="grande"><b class="num">${p.stock}</b><span>en stock<br><small>avisar al llegar a ${p.min}</small></span>${etiqueta(p)}</div>
  <form id="ajuste" class="ajuste"><h3>Corregir cantidad</h3><p class="nota">Para cuando cuentas y no coincide, o se malogró una.</p><div class="campos"><label>Cantidad real<input class="num" name="q" type="number" min="0" inputmode="numeric" value="${p.stock}" required></label><label>Motivo<select name="por"><option>Conteo del almacén</option><option>Se malogró</option><option>Devolución de cliente</option><option>Garantía</option></select></label></div><button class="btn btn--dark">Guardar cantidad</button></form>
  <h3>Últimos movimientos</h3>${mv.length?`<ul class="movs">${mv.map(x=>`<li><span>${esc(x.por)}<small>${dia(x.fecha)}</small></span><b class="num ${x.q>0?'mas':''}">${x.q>0?'+':'−'}${Math.abs(x.q)}</b></li>`).join('')}</ul>`:'<p class="nota">Todavía no tiene movimientos en esta maqueta.</p>'}
  ${u.length?`<h3>Se usa en</h3><ul class="usa">${u.map(r=>`<li><button type="button" class="link" data-a="combo" data-i="${r.id}">${esc(r.n)}</button><span class="num">×${r.items.find(([x])=>x===id)[1]}</span></li>`).join('')}</ul>`:''}`);
  $('#ajuste').onsubmit = e => { e.preventDefault(); const f=new FormData(e.target), n=+f.get('q'); const d=n-p.stock; if(d){ p.stock=n; MOVS.unshift({fecha:HOY,p:id,q:d,por:f.get('por')}); } cerrar(); ir(); aviso(d?`${p.c}: ahora hay ${n}`:'La cantidad quedó igual'); };
}

/* ================= ENTRADAS ================= */
const en = { modo:'manual', lineas:[], excel:null, pend:null };
function vEntradas(m) {
  m.innerHTML = titulo('Entradas', 'Suma lo que llega al almacén. Si llega un combo armado, se separa y entra en piezas sueltas.') +
  `<div class="seg" role="group" aria-label="Forma de añadir stock"><button type="button" data-a="modo" data-i="manual" aria-pressed="${en.modo==='manual'}">A mano</button><button type="button" data-a="modo" data-i="excel" aria-pressed="${en.modo==='excel'}">Desde Excel</button></div><div id="cuerpo"></div>`;
  if (en.modo==='manual') {
    $('#cuerpo').innerHTML = `<div class="dos"><section class="caja"><h2>Qué llegó</h2><div id="be"></div><div id="pend"></div><div id="lin"></div></section><aside class="caja caja--res" id="res"></aside></div>`;
    buscador($('#be'), { ids:()=>[...Object.keys(PIEZAS),...Object.keys(RECETAS)], texto:'Busca una pieza, kit o combo', elegir:id=>{ if(esLote(id)){ en.pend={id,q:1,costo:costoDe(id)}; pPend(); } else { agregaPieza(id,1,costoDe(id)); pManual(); } } });
    pPend(); pManual();
  } else pExcel();
}
const abrirLineas = ls => juntar(ls.filter(l=>l.id).flatMap(l => itemsDe(l.id).map(([p,q])=>[p,q*l.q])));
const seSepara = l => sueltas(RECETAS[l.id].items, l.q);
function resumenEntrada(ls, acc) {
  const mapa = abrirLineas(ls), n = Object.values(mapa).reduce((a,b)=>a+b,0), tot = ls.filter(l=>l.id).reduce((s,l)=>s+l.q*l.costo,0);
  $('#res').innerHTML = `<h2>Así queda tu stock</h2>${n?cambios(mapa,1)+`<div class="total"><span>Costo de esta entrada</span><b class="num" id="ct">${S(tot)}</b></div><button type="button" class="btn btn--accent btn--full" data-a="${acc}">Sumar ${pl(n,'pieza','piezas')} al stock</button>`:'<p class="nota">Agrega lo que llegó y aquí verás cuánto habrá de cada pieza antes de guardar.</p>'}`;
}
function agregaPieza(id, q, costo) {
  const l = en.lineas.find(x=>x.id===id);
  if (l) { l.costo = Math.round((l.costo*l.q+costo*q)/(l.q+q)*100)/100; l.q += q; } else en.lineas.push({ id, q, costo:Math.round(costo*100)/100 });
}
function pPend() {           // llegó armado: cuántos, y en qué piezas se separa
  const c = $('#pend'), x = en.pend; if (!x) { c.innerHTML=''; return; } const r = RECETAS[x.id];
  c.innerHTML = `<div class="pend"><div class="prod">${foto(r)}<div><b>${esc(r.n)}</b><small>Llegó armado. Se guarda en piezas sueltas:</small></div></div>${sueltas(r.items,x.q)}
    <div class="pend__c"><div><span class="eti">Cuántos llegaron</span>${stepper('pq',0,x.q,r.n)}</div><label class="soles">Costo c/u<input class="num" type="number" min="0" step="any" inputmode="decimal" data-c="pcosto" value="${x.costo}"></label><button type="button" class="btn btn--dark" data-a="separa">Separar en piezas</button><button type="button" class="quita" data-a="pquita" aria-label="No agregar">${ico('x')}</button></div></div>`;
}
function pManual() {
  $('#lin').innerHTML = en.lineas.length ? `<h3>Piezas que entran</h3><ul class="lineas">${en.lineas.map((l,i)=>{ const p=prod(l.id); return `<li>${foto(p)}<div class="lineas__n"><b>${esc(p.n)}</b><small>${PIEZAS[l.id].stock} en stock</small></div><div class="lineas__c">${stepper('eq',i,l.q,p.n)}<label class="soles">Costo c/u<input class="num" type="number" min="0" step="any" inputmode="decimal" data-c="ecosto" data-i="${i}" value="${l.costo}"></label><button type="button" class="quita" data-a="equita" data-i="${i}" aria-label="Quitar ${esc(p.n)}">${ico('x')}</button></div></li>`; }).join('')}</ul>`
   : en.pend ? '' : `<div class="vacio"><p>Todavía no agregas nada. Prueba con un combo para ver cómo se separa.</p><button type="button" class="btn btn--line" data-a="prueba">Probar con un combo</button></div>`;
  resumenEntrada(en.lineas,'guardaE');
}
function pExcel() {
  const c = $('#cuerpo');
  if (!en.excel) { c.innerHTML = `<div class="suelta">${ico('hoja')}<h2>Sube el Excel del proveedor</h2><p>Necesita tres columnas: producto, cantidad y costo. Antes de sumar nada, te muestra qué entendió de cada fila.</p><div class="suelta__b"><button type="button" class="btn btn--accent" data-a="excel">Ver con un Excel de ejemplo</button><button type="button" class="btn btn--line" data-a="plantilla">Descargar plantilla</button></div></div>`; return; }
  const dudas = en.excel.filter(l=>!l.id&&!l.fuera).length;
  c.innerHTML = `<div class="dos"><section class="caja"><div class="archivo">${ico('hoja')}<span><b>guia-diciembre.xlsx</b><small>${en.excel.length} filas, ${dudas?pl(dudas,'por revisar','por revisar'):'todas listas'}</small></span><button type="button" class="btn btn--line btn--s" data-a="otro">Cambiar archivo</button></div>
  <ul class="filas">${en.excel.map((l,i)=>`<li class="${!l.id&&!l.fuera?'duda':l.fuera?'fuera':''}"><div class="filas__x"><span class="num">${esc(l.txt)}</span><span class="num filas__q">${l.q} × ${S(l.costo)}</span></div>${l.duda?`<label class="filas__p">${l.id?'Es':l.fuera?'No se suma':'¿Cuál es?'}<select data-c="duda" data-i="${i}"><option value="">Elige el producto</option>${l.duda.map(d=>`<option value="${d}" ${l.id===d?'selected':''}>${esc(prod(d).n)}${esLote(d)?' (kit con baterías)':' (solo cabezal)'}</option>`).join('')}<option value="-" ${l.fuera?'selected':''}>Dejar fuera</option></select></label>`:`<div class="prod prod--s">${foto(prod(l.id))}<div>${esc(prod(l.id).n)}</div></div>`}${l.id&&esLote(l.id)?seSepara(l):''}</li>`).join('')}</ul></section><aside class="caja caja--res" id="res"></aside></div>`;
  resumenEntrada(en.excel,'guardaX');
  if (dudas) { const b=$('#res .btn'); b.disabled=true; b.insertAdjacentHTML('beforebegin',`<p class="ojo">${ico('alerta')}Falta elegir qué producto es ${dudas===1?'una fila':dudas+' filas'}.</p>`); }
}
function sumar(ls, por) {
  let n=0; for (const l of ls) { if(!l.id) continue; const base=costoDe(l.id)||1;
    for (const [pid,q] of itemsDe(l.id)) { const p=PIEZAS[pid], k=q*l.q, cu=l.costo*(p.costo/base);   // el costo del kit se reparte según lo que vale cada pieza
      p.costo=(p.stock*p.costo+k*cu)/((p.stock+k)||1); p.stock+=k; n+=k; MOVS.unshift({fecha:HOY,p:pid,q:k,por}); } }
  aviso(`${pl(n,'pieza sumada','piezas sumadas')} al stock`); location.hash='stock';
}

/* ================= COMBOS ================= */
const co = { tipo:'combo' };
const tarjeta = r => `<li data-a="combo" data-i="${r.id}"><div class="recetas__t"><button type="button" class="link" data-a="combo" data-i="${r.id}">${esc(r.n)}</button><span class="num">${S(r.precio)}</span></div>
    <ul class="ecua" aria-label="Piezas">${r.items.map(([p,q])=>`<li class="${p===r.freno?'freno':''}">${foto(PIEZAS[p])}<span>${q>1?`<b class="num">${q}×</b> `:''}${esc(PIEZAS[p].c)}</span></li>`).join('')}</ul>
    <div class="recetas__a"><b class="num ${r.n0?'rojo':''}">${r.cuantos}</b><span>${r.cuantos===0?`No se puede armar: falta ${r.items.filter(([p,q])=>PIEZAS[p].stock<q).map(([p])=>esc(PIEZAS[p].c)).join(' y ')}`:`se ${r.cuantos===1?'puede':'pueden'} armar. Lo limita: ${esc(PIEZAS[r.freno].c)}`}</span></div></li>`;
const conCuenta = () => Object.values(RECETAS).map(r => { const a=alcanza(r.items); return { ...r, cuantos:a.n, freno:a.freno, n0:a.n===0 }; });
function sCombos(m) {
  m.innerHTML = `<div class="filtros filtros--c"><div class="busca busca--f">${ico('lupa')}<input id="fc2" type="search" placeholder="Buscar combo" aria-label="Buscar combo o herramienta" value="${esc(st.qc)}"></div><div class="chips" role="group" aria-label="Combos o kits">${[['combo','Combos'],['kit','Una herramienta con batería']].map(([k,t])=>`<button type="button" class="chip" data-a="ctipo" data-i="${k}" aria-pressed="${co.tipo===k}">${t}</button>`).join('')}</div><button type="button" class="btn btn--line" data-a="nuevo">${ico('mas')}Crear combo</button></div>
  <p class="nota">Cuántos podrías armar hoy juntando las piezas sueltas. Comparten piezas: si vendes uno, pueden bajar los demás.</p><div id="lcombos" class="sub"></div>`;
  $('#fc2').oninput = e => { st.qc=e.target.value; listaCombos(); }; listaCombos();
}
function listaCombos() {             // al buscar, mira todo: combos y kits, también los que hoy no se pueden armar
  const w = norm(st.qc.trim()).split(/\s+/).filter(Boolean), todos = conCuenta().sort((a,b)=>b.cuantos-a.cuantos);
  const rs = w.length ? todos.filter(r=>{ const x=norm(r.n+' '+r.items.map(([p])=>PIEZAS[p].c).join(' ')); return w.every(y=>x.includes(y)); }) : todos.filter(r=>r.tipo===co.tipo&&r.cuantos);
  const sin = w.length ? 0 : todos.filter(r=>r.tipo===co.tipo&&!r.cuantos).length;
  $('#lcombos').innerHTML = `${rs.length?`<ul class="recetas">${rs.map(tarjeta).join('')}</ul>`:`<div class="vacio"><p>${w.length?'Ningún combo coincide con lo que buscas.':'Hoy no se puede armar ninguno.'}</p></div>`}
  ${sin?`<button type="button" class="link" data-a="ver" data-i="agotados">${pl(sin,'no se puede armar','no se pueden armar')}: ver en Agotados</button>`:''}`;
}
function sBajos(m) {
  const ps = porAcabarse();
  m.innerHTML = `<section><h2>Piezas por acabarse</h2><p class="nota nota--t">Llegaron a su mínimo o están por debajo. Primero, las más urgentes.</p>${ps.length?tablaPiezas(ps):'<div class="vacio"><p>Ninguna pieza está por acabarse.</p></div>'}</section>`;
}
function sAgotados(m) {
  const ps = Object.values(PIEZAS).filter(p=>p.stock===0), rs = conCuenta().filter(r=>!r.cuantos);
  m.innerHTML = `<section><h2>Piezas agotadas</h2>${ps.length?tablaPiezas(ps):'<div class="vacio"><p>No hay ninguna pieza agotada.</p></div>'}</section>
  <section><h2>Combos que no se pueden armar</h2>${rs.length?`<ul class="recetas">${rs.map(tarjeta).join('')}</ul>`:'<div class="vacio"><p>Todos los combos se pueden armar.</p></div>'}</section>`;
}

let ed = null;
function hojaCombo(id) {
  const r = id && RECETAS[id];
  ed = r ? { id, n:r.n, tipo:r.tipo, precio:r.precio, items:r.items.map(x=>[...x]) } : { id:null, n:'', tipo:'combo', precio:'', items:[] };
  abrir(`<h2>${r?'Editar combo':'Crear combo nuevo'}</h2><p class="nota">Con estas piezas se descuenta al vender y se separa cuando llega armado.</p>
  <form id="fc"><div class="campos campos--c"><label>Nombre<input name="n" required value="${esc(ed.n)}" placeholder="Ej. Combo taladro + linterna"></label><label>Precio de venta (S/)<input class="num" name="precio" type="number" min="1" step="any" inputmode="decimal" required value="${ed.precio}"></label></div>
  <h3>Piezas</h3><div id="bc"></div><div id="ei"></div><div id="er"></div><button class="btn btn--accent btn--full">Guardar combo</button></form>`);
  buscador($('#bc'), { ids:()=>Object.keys(PIEZAS), texto:'Agregar una pieza', elegir:p=>{ const x=ed.items.find(i=>i[0]===p); x?x[1]++:ed.items.push([p,1]); pReceta(); } });
  const f=$('#fc'); f.oninput = e => { if(e.target.name==='precio'){ ed.precio=+e.target.value; cuentaReceta(); } };
  f.onsubmit = e => { e.preventDefault(); if(!ed.items.length){ $('#er').innerHTML=`<p class="ojo">${ico('alerta')}Agrega al menos una pieza.</p>`; return; }
    const nid = ed.id || 'nuevo-'+Date.now(), n=f.n.value.trim(); RECETAS[nid] = { ...(RECETAS[nid]||{foto:PIEZAS[ed.items[0][0]].foto}), id:nid, n, tipo:ed.tipo, precio:+f.precio.value, items:ed.items }; co.tipo=ed.tipo; st.ver='combos'; cerrar(); location.hash==='#stock'?ir():location.hash='stock'; aviso(`Combo guardado: ${n}`); };
  pReceta();
}
function pReceta() {
  $('#ei').innerHTML = `<ul class="lineas lineas--r">${ed.items.map(([p,q],i)=>`<li>${foto(PIEZAS[p])}<div class="lineas__n"><b>${esc(PIEZAS[p].c)}</b><small>${PIEZAS[p].stock} en stock</small></div><div class="lineas__c">${stepper('rq',i,q,PIEZAS[p].c)}</div></li>`).join('')}</ul>`; cuentaReceta();
}
function cuentaReceta() {
  if (!ed.items.length) { $('#er').innerHTML=''; return; }
  const c = ed.items.reduce((s,[p,q])=>s+PIEZAS[p].costo*q,0), a=alcanza(ed.items), g=ed.precio-c;
  $('#er').innerHTML = `<dl class="cuenta"><div><dt>Te cuesta</dt><dd class="num">${S(c)}</dd></div><div><dt>Ganas por venta</dt><dd class="num ${ed.precio&&g<0?'rojo':''}">${ed.precio?S(g):'Pon el precio'}</dd></div><div><dt>Alcanza para</dt><dd class="num">${a.n}</dd></div></dl>`;
}

/* ================= VENTAS ================= */
const AYER = (()=>{ const d=new Date(HOY+'T12:00'); d.setDate(d.getDate()-1); return d.toISOString().slice(0,10); })();
const ve = { lineas:[], canal:'WhatsApp', fecha:HOY, modo:'elegir', ver:10 };
let ar = null;                       // lo que se está armando: { items:{pieza:cantidad}, precio, tocado, edit }
const nuevoArmado = () => ({ items:{}, precio:0, tocado:false, edit:null });
const clave = items => items.map(([p,q])=>p+':'+q).sort().join('|');
const nomC = (p,q) => { const c=PIEZAS[p].c, t=c[0].toLowerCase()+c.slice(1); return q>1 ? `${q} ${t.replace('batería','baterías').replace('cargador','cargadores')}` : t; };
function reconoce(items) {           // ¿es un producto de la tienda o algo armado a medida?
  const r = Object.values(RECETAS).find(r=>clave(r.items)===clave(items));
  if (r) return { id:r.id, n:r.n, foto:r.foto, precio:r.precio, tienda:true };
  if (items.length===1 && items[0][1]===1) { const p=PIEZAS[items[0][0]]; return { id:p.id, n:p.n, foto:p.foto, tipo:p.tipo, precio:p.precio||0, tienda:!!p.precio, sin:p.precio?[]:[p.c] }; }
  const cab = items.filter(([p])=>PIEZAS[p].tipo==='cabezal'), ext = items.filter(([p])=>PIEZAS[p].tipo!=='cabezal');
  const a = cab.map(([p,q])=>(q>1?q+' ':'')+PIEZAS[p].c).join(' + '), b = ext.map(([p,q])=>nomC(p,q)).join(' y ');
  const n = a ? a+(b?' con '+b:cab.length>1?' (solo cabezales)':' (solo cabezal)') : b[0].toUpperCase()+b.slice(1);
  return { id:'armado:'+clave(items), n, foto:PIEZAS[(cab[0]||ext[0])[0]].foto, tipo:PIEZAS[(cab[0]||ext[0])[0]].tipo, precio:items.reduce((s,[p,q])=>s+(PIEZAS[p].precio||0)*q,0), tienda:false, sin:items.filter(([p])=>!PIEZAS[p].precio).map(([p])=>PIEZAS[p].c) };
}
const ordena = items => { const o=Object.keys(PIEZAS); return items.sort((a,b)=>o.indexOf(a[0])-o.indexOf(b[0])); };
const itemsAr = () => ordena(Object.entries(ar.items));
function ponLinea(items, precio, q=1) {
  const x = reconoce(items), l = { id:x.id, n:x.n, foto:x.foto, tipo:x.tipo, items, q, precio:precio??x.precio };
  const ig = ve.lineas.find(y=>y.id===l.id && y.precio===l.precio); ig ? ig.q+=q : ve.lineas.push(l);
}
function vVentas(m) {
  m.innerHTML = titulo('Ventas', 'Registra la compra del cliente y las piezas salen solas del stock.') +
  `<div class="dos"><section class="caja"><h2>Nueva venta</h2><div id="fe"></div><div class="seg seg--v" role="group" aria-label="Cómo registrar lo vendido"><button type="button" data-a="vmodo" data-i="elegir" aria-pressed="${ve.modo==='elegir'}">Elegir combo</button><button type="button" data-a="vmodo" data-i="armar" aria-pressed="${ve.modo==='armar'}">Armar yo mismo</button></div><div id="bv"></div><div id="lin"></div></section><aside class="caja caja--res" id="res"></aside></div><section id="ult"></section>`;
  pFecha();
  if (ve.modo==='armar') { ar = ar || nuevoArmado(); pArmar(); }
  else buscador($('#bv'), { ids:()=>[...Object.keys(RECETAS),...Object.keys(PIEZAS).filter(p=>PIEZAS[p].precio)], texto:'Busca el combo o producto vendido', elegir:id=>{ ponLinea(itemsDe(id).map(x=>[...x]), prod(id).precio); pVenta(); } });
  pVenta(); pUltimas();
}
function pFecha() {
  $('#fe').innerHTML = `<fieldset class="fecha"><legend>Cuándo se vendió</legend><div class="chips"><button type="button" class="chip" data-a="fecha" data-i="${HOY}" aria-pressed="${ve.fecha===HOY}">Hoy</button><button type="button" class="chip" data-a="fecha" data-i="${AYER}" aria-pressed="${ve.fecha===AYER}">Ayer</button><input type="date" data-c="vfecha" aria-label="Otra fecha" min="2026-11-01" max="${HOY}" value="${ve.fecha}"></div></fieldset>`;
}
function pArmar() {
  const its = itemsAr(), x = its.length ? reconoce(its) : null;
  if (x && !ar.tocado) ar.precio = x.precio;
  $('#bv').innerHTML = `<div class="armar">${ar.edit!==null?'<p class="nota">Estás cambiando las piezas de un producto de esta venta.</p>':''}<div id="ba"></div>
  ${x?`<ul class="extras">${its.map(([p,q])=>`<li>${foto(PIEZAS[p])}<span><b>${esc(PIEZAS[p].c)}</b><small>${PIEZAS[p].stock?PIEZAS[p].stock+' en stock':'Agotado'}</small></span>${stepper('aq',p,q,PIEZAS[p].c)}</li>`).join('')}</ul>
  <div class="armado"><b>${esc(x.n)}</b><small>${x.tienda?`Precio de la tienda: ${S(x.precio)}`:`Armado a medida. Las piezas sueltas suman ${S(x.precio)}${x.sin.length?', sin contar '+x.sin.map(s=>esc(s[0].toLowerCase()+s.slice(1))).join(' ni ')+' (no tiene precio suelto)':''}`}</small><div class="pend__c"><label class="soles">Precio de venta<input class="num" type="number" min="0" step="any" inputmode="decimal" data-c="aprecio" value="${ar.precio}"></label><button type="button" class="btn btn--dark" data-a="aok">${ar.edit!==null?'Guardar cambios':'Agregar a la venta'}</button><button type="button" class="btn btn--line" data-a="alimpia">${ar.edit!==null?'Cancelar':'Empezar de nuevo'}</button></div></div>`:'<p class="nota armado">Busca y elige cada cosa que se llevó el cliente: cabezales, baterías, cargador. Si eliges un combo, entran sus piezas y puedes quitar o agregar.</p>'}</div>`;
  buscador($('#ba'), { ids:()=>[...Object.keys(PIEZAS),...Object.keys(RECETAS)], texto:'Busca y agrega lo que se vendió', max:99, elegir:id=>{ itemsDe(id).forEach(([p,q])=>ar.items[p]=(ar.items[p]||0)+q); pArmar(); if(matchMedia('(hover:hover)').matches) { const i=$('#ba input'), f=i.onfocus; i.onfocus=null; i.focus(); i.onfocus=f; } } });
}
function pVenta() {
  $('#lin').innerHTML = ve.lineas.length ? `<h3>En esta venta</h3><ul class="lineas">${ve.lineas.map((l,i)=>`<li>${foto(l)}<div class="lineas__n"><b>${esc(l.n)}</b></div><div class="lineas__c">${stepper('vq',i,l.q,l.n)}<label class="soles">Precio c/u<input class="num" type="number" min="0" step="any" inputmode="decimal" data-c="vprecio" data-i="${i}" value="${l.precio}"></label><button type="button" class="quita" data-a="vquita" data-i="${i}" aria-label="Quitar ${esc(l.n)}">${ico('x')}</button></div><div class="lineas__p">${sueltas(l.items,l.q)}<button type="button" class="link link--s" data-a="vcambia" data-i="${i}">Cambiar piezas</button></div></li>`).join('')}</ul>
  <fieldset class="canal"><legend>Por dónde compró</legend><div class="chips">${['WhatsApp','Web','Mercado Libre','Almacén'].map(c=>`<button type="button" class="chip" data-a="canal" data-i="${c}" aria-pressed="${ve.canal===c}">${c}</button>`).join('')}</div></fieldset>`
  : ve.modo==='armar' ? '' : `<div class="vacio"><p>Elige un combo o producto ya hecho. Si vendiste otra combinación, usa "Armar yo mismo".</p><button type="button" class="btn btn--line" data-a="pruebaV">Probar con un combo</button></div>`;
  resVenta();
}
const cifrasVenta = () => { const t=ve.lineas.reduce((s,l)=>s+l.q*l.precio,0), c=ve.lineas.reduce((s,l)=>s+l.q*l.items.reduce((a,[p,q])=>a+PIEZAS[p].costo*q,0),0), com=ve.canal==='Mercado Libre'?Math.round(t*.13):0; return {t,c,com}; };
function resVenta() {
  const mapa = juntar(ve.lineas.flatMap(l=>l.items.map(([p,q])=>[p,q*l.q]))), falta = Object.entries(mapa).filter(([p,q])=>q>PIEZAS[p].stock), {t,c,com}=cifrasVenta();
  $('#res').innerHTML = `<h2>Sale del stock</h2>` + (ve.lineas.length ? cambios(mapa,-1) + `<div class="total"><span>Total de la venta</span><b class="num">${S(t)}</b></div>${com?`<div class="total total--s"><span>Comisión Mercado Libre</span><span class="num">−${S(com)}</span></div>`:''}<div class="total total--s"><span>Ganancia</span><span class="num">${S(t-c-com)}</span></div>${falta.length?`<p class="ojo">${ico('alerta')}No alcanza: ${falta.map(([p,q])=>{const k=q-PIEZAS[p].stock;return `falta${k===1?'':'n'} ${k} ${esc(PIEZAS[p].c)}`;}).join(', ')}.${falta.some(([p])=>PIEZAS[p].tipo==='bateria')?' Toca "Cambiar piezas" para poner otra batería.':''}</p>`:''}<button type="button" class="btn btn--accent btn--full" data-a="guardaV" ${falta.length?'disabled':''}>Registrar venta</button>` : '<p class="nota">Aquí verás las piezas que se descuentan y cuánto ganas con la venta.</p>');
}
function pUltimas() {
  $('#ult').innerHTML = `<h2>Últimas ventas</h2><table class="t t--v"><thead><tr><th>Producto</th><th class="m0">Canal</th><th class="r">Total</th><th class="r m0">Ganancia</th><th><span class="oculto">Acciones</span></th></tr></thead><tbody>${VENTAS.slice(0,ve.ver).map((v,i)=>`<tr><td><div class="prod">${foto(prod(v.id)||v)}<div><span>${v.q>1?`${v.q} × `:''}${esc(v.n)}</span><small>${dia(v.fecha)}<span class="solo-m">, ${v.canal}</span></small></div></div></td><td class="m0">${v.canal}</td><td class="r num">${S(v.precio*v.q)}</td><td class="r num m0">${S(v.precio*v.q-v.costo*v.q-v.com)}</td><td class="r">${v.piezas?`<button type="button" class="link" data-a="anula" data-i="${i}">Anular</button>`:''}</td></tr>`).join('')}</tbody></table>${VENTAS.length>ve.ver?'<button type="button" class="btn btn--line mas-v" data-a="masV">Ver más ventas</button>':''}`;
}

/* ================= RENTABILIDAD ================= */
const re = { mes:'2026-12' };
function mesDatos(mes) {
  const vs = VENTAS.filter(v=>v.fecha.startsWith(mes)), sum=f=>vs.reduce((s,v)=>s+f(v),0);
  const vendido=sum(v=>v.precio*v.q), costo=sum(v=>v.costo*v.q), com=sum(v=>v.com), gs=[...GASTOS[mes].filter(g=>g[1]>0), ...(com?[['Comisión Mercado Libre',com]]:[])], gasto=gs.reduce((s,g)=>s+g[1],0);
  return { vs, vendido, costo, gs, gasto, gana:vendido-costo-gasto };
}
function vRent(m) {
  const d = mesDatos(re.mes), nom=MES[+re.mes.slice(5)-1], ant = re.mes==='2026-12' ? mesDatos('2026-11') : null, dif = ant ? d.gana-ant.gana : 0;
  const por = {}; d.vs.forEach(v=>{ const x=por[v.id]||(por[v.id]={id:v.id,n:v.n,q:0,t:0,g:0}); x.q+=v.q; x.t+=v.precio*v.q; x.g+=v.precio*v.q-v.costo*v.q-v.com; });
  const top = Object.values(por).sort((a,b)=>b.g-a.g), max = Math.max(...top.map(x=>x.g));
  const nd = new Date(2026,+re.mes.slice(5),0).getDate(), dias = Array.from({length:nd},(_,i)=>{ const f=`${re.mes}-${String(i+1).padStart(2,'0')}`, vs=d.vs.filter(v=>v.fecha===f); return { f, n:vs.length, g:vs.reduce((s,v)=>s+v.precio*v.q-v.costo*v.q-v.com,0) }; });
  const paso = [50,100,200,250,500,1000].find(p=>p*4>=Math.max(...dias.map(x=>x.g)))||2000, tope = paso*Math.ceil(Math.max(...dias.map(x=>x.g),1)/paso);
  const pc = n => n/d.vendido*100;
  m.innerHTML = titulo('Rentabilidad', `Cuánto te quedó en ${nom}, después de costos y gastos.`, `<div class="seg seg--t" role="group" aria-label="Mes">${[['2026-11','Noviembre'],['2026-12','Diciembre']].map(([k,t])=>`<button type="button" data-a="mes" data-i="${k}" aria-pressed="${re.mes===k}">${t}</button>`).join('')}</div>`) + `
  <section class="resultado"><div class="resultado__g"><span>Ganaste</span><b class="num">${S(d.gana)}</b><p>${ant?`${S(Math.abs(dif))} ${dif>=0?'más':'menos'} que en noviembre`:pl(d.vs.length,'venta en el mes','ventas en el mes')}</p></div>
    <div class="resultado__c"><div class="barra" role="img" aria-label="De lo vendido: ${pc(d.costo).toFixed(0)}% mercadería, ${pc(d.gasto).toFixed(0)}% gastos, ${pc(d.gana).toFixed(0)}% ganancia"><i class="b1" style="flex:${d.costo}"></i><i class="b2" style="flex:${d.gasto}"></i><i class="b3" style="flex:${Math.max(d.gana,0)}"></i></div>
    <dl><div><dt>Vendiste</dt><dd class="num">${S(d.vendido)}</dd></div><div><dt><i class="b1"></i>Te costó la mercadería</dt><dd class="num">−${S(d.costo)}</dd></div><div><dt><i class="b2"></i>Gastos</dt><dd class="num">−${S(d.gasto)}</dd></div><div class="fin"><dt><i class="b3"></i>Ganancia</dt><dd class="num">${S(d.gana)}<small>${pc(d.gana).toFixed(0)}% de lo vendido</small></dd></div></dl></div></section>
  <section class="caja"><h2>Ganancia por día</h2><p class="nota">Venta menos costo y comisión, antes de los gastos del mes.</p>
    <div class="graf"><div class="graf__y">${Array.from({length:tope/paso+1},(_,i)=>`<span class="num" style="bottom:${i*paso/tope*100}%">${i*paso}</span>`).join('')}</div><div class="graf__p">${Array.from({length:tope/paso+1},(_,i)=>`<hr style="bottom:${i*paso/tope*100}%">`).join('')}${dias.map((x,i)=>`<div class="col" data-t="${i}"><i style="height:${Math.max(x.g,0)/tope*100}%"></i></div>`).join('')}<div class="tip" hidden></div></div><div class="graf__x">${dias.map((x,i)=>`<span class="num">${i===0||(i+1)%5===0?i+1:''}</span>`).join('')}</div></div>
    <details><summary>Ver los días en tabla</summary><table class="t t--mini"><thead><tr><th>Día</th><th class="r">Ventas</th><th class="r">Ganancia</th></tr></thead><tbody>${dias.filter(x=>x.n).map(x=>`<tr><td>${dia(x.f)}</td><td class="r num">${x.n}</td><td class="r num">${S(x.g)}</td></tr>`).join('')}</tbody></table></details></section>
  <div class="dos dos--r"><section class="caja"><h2>Qué te dejó más</h2><table class="t t--top"><thead><tr><th>Producto</th><th class="r">Vendidos</th><th class="r m0">Margen</th><th class="r">Ganancia</th></tr></thead><tbody>${top.slice(0,8).map(x=>`<tr><td><span>${esc(x.n)}</span><i class="hb" style="width:${Math.max(x.g/max*100,2)}%"></i></td><td class="r num">${x.q}</td><td class="r num m0">${Math.round(x.g/x.t*100)}%</td><td class="r num"><b>${S(x.g)}</b></td></tr>`).join('')}</tbody></table></section>
  <section class="caja"><h2>Gastos del mes</h2><ul class="movs">${d.gs.map(g=>`<li><span>${esc(g[0])}</span><b class="num">${S(g[1])}</b></li>`).join('')}</ul><form id="fg" class="ajuste"><h3>Añadir gasto</h3><div class="campos"><label>En qué<input name="n" required placeholder="Ej. Alquiler"></label><label>Monto (S/)<input class="num" name="v" type="number" min="1" step="any" inputmode="decimal" required></label></div><button class="btn btn--dark">Añadir gasto</button></form></section></div>`;
  const g=$('.graf__p'), tip=$('.tip');
  g.onpointermove = g.onpointerdown = e => { const c=e.target.closest('.col'); g.querySelectorAll('.col.on').forEach(x=>x.classList.remove('on')); if(!c){tip.hidden=true;return;} c.classList.add('on'); const x=dias[+c.dataset.t]; tip.innerHTML=`<b class="num">${S(x.g)}</b><span>${+x.f.slice(8)} de ${nom}, ${pl(x.n,'venta','ventas')}</span>`; tip.hidden=false; const w=tip.offsetWidth, cx=c.offsetLeft+c.offsetWidth/2; tip.style.left=Math.min(Math.max(cx-w/2,0),g.offsetWidth-w)+'px'; };
  g.onpointerleave = () => { tip.hidden=true; g.querySelectorAll('.col.on').forEach(x=>x.classList.remove('on')); };
  $('#fg').onsubmit = e => { e.preventDefault(); const f=e.target; GASTOS[re.mes].push([f.n.value.trim(),+f.v.value]); aviso(`Gasto añadido: ${f.n.value.trim()}`); vista(); };
}

/* ================= navegación, hoja y acciones ================= */
const VISTAS = { stock:['Stock',vStock], entradas:['Entradas',vEntradas], ventas:['Ventas',vVentas], rentabilidad:['Rentabilidad',vRent] };
const NOTA = '<p class="maqueta">Maqueta para revisar. Los nombres y precios de venta son los de la tienda; las cantidades, costos, ventas y gastos son de ejemplo. Al recargar la página vuelve al inicio.</p>';
function vista() {
  if (location.hash==='#combos') { st.ver='combos'; history.replaceState(null,'','#stock'); }
  const k = VISTAS[location.hash.slice(1)] ? location.hash.slice(1) : 'stock';
  $('#nav').innerHTML = Object.entries(VISTAS).map(([id,[t]])=>`<a href="#${id}" ${id===k?'aria-current="page"':''}>${ico(id)}<span>${t}</span></a>`).join('');
  document.title = `${VISTAS[k][0]} · Inventario Franzshopp`; const m=$('#main'); VISTAS[k][1](m); m.insertAdjacentHTML('beforeend',NOTA);
}
const ir = vista;
addEventListener('hashchange', () => { cerrar(); vista(); scrollTo(0,0); });
const hoja = $('#hoja');
function abrir(html) { hoja.innerHTML = `<button type="button" class="hoja__x" data-a="cerrar" aria-label="Cerrar">${ico('x')}</button><div class="hoja__in">${html}</div>`; if(!hoja.open) hoja.showModal(); hoja.scrollTop=0; }
function cerrar() { if (hoja.open) hoja.close(); }
hoja.addEventListener('click', e => { if (e.target===hoja) cerrar(); });

const cant = (ls,i,d) => { ls[i].q+=d; if(ls[i].q<1) ls.splice(i,1); };
const sueltaEdit = () => { if (ar && ar.edit!==null) { ar=null; ve.modo='elegir'; ir(); } };   // si cambia la lista, se cancela la edición abierta
const enFecha = (lista, x) => { const i=lista.findIndex(y=>y.fecha<=x.fecha); i<0?lista.push(x):lista.splice(i,0,x); };
const ACC = {
  cerrar, pieza:i=>hojaPieza(i), combo:i=>hojaCombo(i), nuevo:()=>hojaCombo(null),
  ver:i=>{st.ver=i;ir();}, tipo:i=>{st.tipo=i;ir();}, limpiar:()=>{Object.assign(st,{tipo:'todo',q:''});ir();},
  modo:i=>{en.modo=i;ir();}, eq:(i,d)=>{cant(en.lineas,i,d);pManual();}, equita:i=>{en.lineas.splice(i,1);pManual();},
  prueba:()=>{const id='combo-corta-perfora-y-ajusta-pro-3-en-1-20v';en.pend={id,q:3,costo:costoDe(id)};pPend();pManual();},
  pq:(i,d)=>{en.pend.q=Math.max(1,en.pend.q+d);pPend();}, pquita:()=>{en.pend=null;pPend();pManual();},
  separa:()=>{const x=en.pend,base=costoDe(x.id)||1;for(const [p,q] of RECETAS[x.id].items) agregaPieza(p,q*x.q,x.costo*PIEZAS[p].costo/base);en.pend=null;pPend();pManual();},
  guardaE:()=>{const l=en.lineas;en.lineas=[];sumar(l,'Entrada a mano');}, excel:()=>{en.excel=EXCEL.map(x=>({...x}));pExcel();}, otro:()=>{en.excel=null;pExcel();}, guardaX:()=>{const l=en.excel;en.excel=null;sumar(l,'Entrada desde Excel');},
  plantilla:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeffProducto;Cantidad;Costo\r\nBatería 4Ah 20V;10;0\r\nTaladro percutor 66Nm 20V;5;0\r\n'],{type:'text/csv'}));a.download='plantilla-entrada-franzshopp.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);},
  ctipo:i=>{co.tipo=i;st.qc='';ir();}, rq:(i,d)=>{ed.items[i][1]+=d;if(ed.items[i][1]<1)ed.items.splice(i,1);pReceta();},
  vq:(i,d)=>{cant(ve.lineas,i,d);sueltaEdit();pVenta();}, vquita:i=>{ve.lineas.splice(i,1);sueltaEdit();pVenta();}, canal:i=>{ve.canal=i;pVenta();},
  pruebaV:()=>{const id='combo-corta-perfora-y-ajusta-pro-3-en-1-20v';ponLinea(itemsDe(id).map(x=>[...x]),prod(id).precio);pVenta();},
  vmodo:i=>{ve.modo=i;ar=null;ir();}, masV:()=>{ve.ver+=20;pUltimas();},
  fecha:i=>{ve.fecha=i;pFecha();resVenta();},
  aq:(i,d)=>{const n=(ar.items[i]||0)+d;n>0?ar.items[i]=n:delete ar.items[i];pArmar();},
  vcambia:i=>{const l=ve.lineas[i];ve.modo='armar';ar={items:Object.fromEntries(l.items),precio:l.precio,tocado:l.precio!==reconoce(l.items).precio,edit:i};ir();$('#bv').scrollIntoView({block:'start'});},
  alimpia:()=>{const e=ar.edit!==null;ar=null;if(e)ve.modo='elegir';ir();},
  aok:()=>{const its=itemsAr(),p=ar.precio,e=ar.edit;if(e!==null){const q=ve.lineas[e].q,x=reconoce(its);ve.lineas[e]={id:x.id,n:x.n,foto:x.foto,tipo:x.tipo,items:its,q,precio:p};ve.modo='elegir';}else ponLinea(its,p);ar=null;ir();$('#lin').scrollIntoView({block:'nearest'});},
  guardaV:()=>{ const {t}=cifrasVenta(), f=ve.fecha; for(const l of ve.lineas){ const its=l.items.map(([p,q])=>[p,q*l.q]), costo=its.reduce((s,[p,q])=>s+PIEZAS[p].costo*q,0)/l.q;
      its.forEach(([p,q])=>{PIEZAS[p].stock-=q;enFecha(MOVS,{fecha:f,p,q:-q,por:'Venta: '+l.n});});
      enFecha(VENTAS,{fecha:f,id:l.id,n:l.n,foto:l.foto,tipo:l.tipo,q:l.q,precio:l.precio,costo,canal:ve.canal,com:ve.canal==='Mercado Libre'?Math.round(l.precio*l.q*.13):0,piezas:its}); }
    Object.assign(ve,{lineas:[],canal:'WhatsApp',fecha:HOY,modo:'elegir'}); ar=null; ir(); aviso(`Venta ${f===HOY?'de hoy':'del '+dia(f)} registrada por ${S(t)}. Las piezas ya salieron del stock`); },
  anula:i=>{ const [v]=VENTAS.splice(i,1); v.piezas.forEach(([p,q])=>{PIEZAS[p].stock+=q;MOVS.unshift({fecha:HOY,p,q,por:'Venta anulada: '+v.n});}); ir(); aviso('Venta anulada. Las piezas volvieron al stock'); },
  mes:i=>{re.mes=i;ir();},
};
document.addEventListener('click', e => { const b=e.target.closest('[data-a]'); if(!b||b.disabled) return; const {a,i,d}=b.dataset; const v = i!==undefined && /^\d+$/.test(i) ? +i : i;
  ACC[a](v,+d);
  // el botón se vuelve a dibujar: devolver el foco al equivalente
  if (!document.activeElement || document.activeElement===document.body || !document.activeElement.isConnected) { const n=[...document.querySelectorAll(`button[data-a="${a}"]`)].find(x=>x.dataset.i===i&&x.dataset.d===d); n&&n.focus({preventScroll:true}); } });
document.addEventListener('change', e => { const {c,i}=e.target.dataset, v=e.target.value;
  if(c==='vfecha'){ if(v>='2026-11-01'&&v<=HOY) ve.fecha=v; pFecha(); resVenta(); }
  if(c==='duda'){const l=en.excel[i];l.fuera=v==='-';l.id=l.fuera?'':v;pExcel();} });
// al escribir (no al salir del campo): así el botón de guardar no se redibuja justo cuando lo tocan
document.addEventListener('input', e => { const {c,i}=e.target.dataset, v=Math.max(0,+e.target.value);
  if(c==='ecosto'){en.lineas[i].costo=v;resumenEntrada(en.lineas,'guardaE');}
  if(c==='pcosto') en.pend.costo=v;
  if(c==='vprecio'){ve.lineas[i].precio=v;resVenta();}
  if(c==='aprecio'){ar.precio=v;ar.tocado=true;} });
vista();
