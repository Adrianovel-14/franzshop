// Copia (en chico) las fotos y saca nombres y precios reales de la tienda → catalogo.js
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..','..');
const sharp=require(path.join(R,'nuevo/node_modules/sharp'));
global.window={};require(path.join(R,'web/data.js'));require(path.join(R,'web/ofertas.js'));
const ids=[
 // cabezales
 'cabezal-taladro-percutor-66nm','cabezal-taladro-percutor-86nm-20v','cabezal-taladro-percutor-96nm-20v','cabezal-taladro-percutor-96nm-con-mango-20v','cabezal-taladro-percutor-166nm-20v','cabezal-amoladora-1000-20v','cabezal-amoladora-1200-20v','cabezal-miniamoladora-20v','cabezal-llave-de-impacto-405nm-20v','cabezal-llave-de-impacto-550nm-20v','cabezal-rotomartillo-2-5j-26mm-20v','cabezal-rotomartillo-4-5j-20v','cabezal-atornillador-de-impacto-285nm-20v','cabezal-sierra-circular-7-1-4','cabezal-linterna-2500-lumenes-20v',
 'bateria-2ah-20v','bateria-4ah-20v','bateria-5ah-20v','bateria-8ah-20v','bateria-10ah-20v','cargador-105w-4a-20v',
 // kits y combos
 'taladro-percutor-66nm-20v','taladro-percutor-86nm-20v','taladro-percutor-166nm-20v','amoladora-1000-20v','amoladora-1200-20v','miniamoladora-20v','llave-de-impacto-405nm-20v','llave-de-impacto-550nm-20v','rotomartillo-2-5j-20v','rotomartillo-4-5j-20v','atornillador-de-impacto-285nm-20v','sierra-circular-7-20v','linterna-2500-lumenes-20v','set-de-2-baterias-2ah-cargador-2a-20v','set-de-2-baterias-4ah-cargador-4a-20v','set-de-2-baterias-5ah-cargador-4a-20v',
 'combo-rompe-perfora-y-corta-3-en-1-pro-20v','combo-corta-perfora-y-ajusta-pro-3-en-1-20v','combo-rotomartillo-2-5j-taladro-66-amoladora-1200-20v','combo-taladro-percutor-166nm-amoladora-1200-20v','combo-amoladora-1200-taladro-percutor-96nm-20v','combo-llave-de-impacto-405nm-taladro-percutor-66nm-20v','combo-carpintero-pro-4-en-1-20v','combo-atornillador-de-impacto-285nm-taladro-percutor-96nm-20v','combo-sierra-circular-7-taladro-percutor-96nm-20v','combo-corta-perfora-y-ajusta-4-en-1-20v','combo-taladro-percutor-66nm-miniamoladora-20v'];
(async()=>{const o={};for(const id of ids){const p=window.FS.productos.find(x=>x.id===id);if(!p){console.log('FALTA',id);continue}
 o[id]={n:p.nombre,p:window.FS_OFERTAS[id]||p.precio,inc:p.incluye||''};
 try{await sharp(path.join(R,'web',p.foto)).resize(240,240,{fit:'contain',background:'#fff'}).flatten({background:'#fff'}).webp({quality:82}).toFile(path.join(__dirname,'fotos',id+'.webp'))}catch(e){console.log('sin foto',id,e.message)}}
fs.writeFileSync(path.join(__dirname,'catalogo.js'),'window.CAT='+JSON.stringify(o,null,1)+';\n');console.log(Object.keys(o).length)})();
