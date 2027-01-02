"use strict";
// El único HTML guardado es la entrada pública. La lista se genera durante la compilación.
const raiz=self.registration.scope;
const prefijo="biblioteca-familias:"+raiz+":";
const almacen=prefijo+"d5216bff676c10eb";
const ficheros=new Set(["./","./amar-DgEgM14V.webp","./amar-hFPtPYik.webp","./apple-touch-icon.png","./berrueco-noche-C_PGbIOD.svg","./biblia-ZM1g5wtZ.png","./bizum-B2LZvBzJ.svg","./cesta-D_SYYPoX.png","./circulo-BJz8BKik.png","./con-los-demas-BCfTg0uQ.webp","./con-los-demas-DmktdkSk.webp","./conocer-la-fe-BFE8ku_x.webp","./conocer-la-fe-BNzcaAB3.webp","./dios-en-lo-de-cada-dia-DQZDhaeM.webp","./dios-en-lo-de-cada-dia-hL-s8ggc.webp","./empezar-a-rezar-DstbLeC8.webp","./empezar-a-rezar-oTAV-dcx.webp","./familias-CMMIRq1x.png","./godworker-CzWLKQEX.svg","./hacia-la-santidad-CxivoLFX.webp","./hacia-la-santidad-w9rDZcfS.webp","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./index-BqSzuiVO.css","./index-CKAWk6mS.js","./index.esm-CqXip4SF.js","./la-cruz-C9wQGbw-.webp","./la-cruz-THT5eQNU.webp","./la-pregunta-D43Abqg3.webp","./la-pregunta-a9HUBk-b.webp","./los-sacramentos-n-b3QHx3.webp","./los-sacramentos-pjjm1EDK.webp","./luchar-Boc2ckFi.webp","./luchar-DRdEqQXl.webp","./manifest.webmanifest","./manrope-B6Sd7_ZV.woff2","./marca-zAlTZGVr.svg","./mental-C4ozS2ib.png","./misal-D84E_k6G.png","./oraciones-69k8jYs9.png","./red-GUnobriM.js"].map(ruta=>new URL(ruta,raiz).href));

self.addEventListener("install",e=>e.waitUntil((async()=>{
  const cache=await caches.open(almacen);
  await cache.addAll([...ficheros].map(u=>new Request(u,{credentials:"omit",cache:"reload",redirect:"error"})));
  await self.skipWaiting();
})()));

self.addEventListener("activate",e=>e.waitUntil((async()=>{
  const antiguas=(await caches.keys()).filter(k=>k.startsWith(prefijo)&&k!==almacen);
  await Promise.all(antiguas.map(k=>caches.delete(k)));
  await self.clients.claim();
})()));

self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET")return;
  const u=new URL(r.url);
  if(u.origin!==self.location.origin)return;
  // Nunca se guardan las consultas privadas, el acceso, el panel, las portadas o los libros.
  const entrada=r.mode==="navigate"&&(u.pathname===new URL(raiz).pathname||u.pathname===new URL("index.html",raiz).pathname);
  if(entrada){
    e.respondWith((async()=>{
      try{
        const res=await fetch(r,{cache:"no-cache"});
        if(res.status<500)return res;
      }catch{}
      return (await caches.match(raiz,{cacheName:almacen}))||Response.error();
    })());
    return;
  }
  if(!ficheros.has(u.href)||u.href===raiz)return;
  e.respondWith(caches.match(u.href,{cacheName:almacen}).then(res=>res||fetch(r)));
});
