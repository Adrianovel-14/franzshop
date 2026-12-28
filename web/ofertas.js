/* PRODUCTOS EN OFERTA
   ------------------
   Escribe aquí el código de cada producto en oferta y su PRECIO DE OFERTA (el que paga el cliente).
   El código es la última parte del link del producto. Ejemplo:
     franzshopp.com/producto/amoladora-1200-20v/   →   'amoladora-1200-20v': 370,

   En la tienda, ese producto:
     - muestra el precio normal (el de web/data.js) tachado y el precio de oferta resaltado,
     - lleva la etiqueta "Oferta" en la foto,
     - se cobra al precio de oferta en el pedido de WhatsApp.
   Cuando termine la oferta, borra su línea (vuelve al precio normal).
   Si el precio de oferta no es menor que el normal, no se muestra como oferta (avisa al compilar).
   Las líneas que empiezan con // no cuentan.

   2026-12-02: precios bajados en el catálogo de WhatsApp de Franzshopp.
*/
window.FS_OFERTAS = {
  'cabezal-taladro-percutor-66nm': 95,
  'cabezal-taladro-percutor-86nm-20v': 135,
  'cabezal-taladro-percutor-96nm-20v': 150,
  'taladro-percutor-66nm-20v': 210,
  'nivel-laser-12-lineas-20v': 535,
  'cargador-105w-4a-20v': 49,
  'cabezal-lijadora-rotoorbital-20v': 125,
  'pulidora-20v': 335,
  'linterna-2000-lumenes-20v': 140,
  'combo-amoladora-1200-taladro-percutor-96nm-20v': 520,
  'pistola-de-pintar-20v': 165,
  'combo-taladro-percutor-166nm-amoladora-1200-20v': 645,
  'linterna-2500-lumenes-20v': 160,
  'cabezal-taladro-percutor-96nm-con-mango-20v': 175,
  'cabezal-linterna-2500-lumenes-20v': 95,
  'taladro-percutor-166nm-20v': 525,
  'combo-llave-de-impacto-405nm-taladro-percutor-66nm-20v': 385,
  'combo-corta-perfora-y-ajusta-pro-3-en-1-20v': 495,
  'llave-de-impacto-405nm-20v': 240,
  'lijadora-rotoorbital-20v': 190,
  'llave-de-impacto-550nm-20v': 365,
  'cabezal-taladro-percutor-166nm-20v': 300,
  'cabezal-pistola-de-pintar-20v': 100,
  'cabezal-llave-de-impacto-405nm-20v': 125,
  'cabezal-llave-de-impacto-550nm-20v': 175,
  'cabezal-pulidora-20v': 135,
  'combo-atornillador-para-drywal-adaptador-20v': 350,
  'cabezal-linterna-2000-lumenes-20v': 75,
  'cabezal-llave-de-impacto-angular-80nm-20v': 175,
  'taladro-percutor-86nm-20v': 250,
  'taladro-percutor-96nm-con-mango-20v': 365,
  'combo-corta-perfora-y-ajusta-4-en-1-20v': 665,
  // 2026-12-03: revisión completa del catálogo de WhatsApp (187 productos)
  'combo-nivel-laser-pistola-de-pintar-lijadora-20v': 655,
  // 2026-12-09: precios del catálogo de WhatsApp revisado en vivo.
  'set-de-dados-de-alto-impacto-10-piezas': 39,
  'combo-atornillador-de-impacto-285nm-taladro-percutor-96nm-20v': 455,
  // 2026-12-28: precios del catálogo de WhatsApp (bajaron los elevadores; la amoladora 1000 volvió a su precio normal)
  'elevador-de-succion-170-kg-20v': 385,
  'cabezal-elevador-de-succion-170-kg-20v': 240,
  'cabezal-llave-de-impacto-500nm-20v': 155,
  'combo-rompe-perfora-y-corta-3-en-1-pro-20v': 720,
};
