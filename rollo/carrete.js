// Guarda las fotos y videos dentro del navegador (IndexedDB). Nada sale del teléfono.
let base;
function abrir() {
  return base ||= new Promise((ok, mal) => {
    const r = indexedDB.open('rollo', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('fichas', { keyPath: 'id' });
      r.result.createObjectStore('datos');
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}
async function tx(modo, fn) {
  const db = await abrir();
  return new Promise((ok, mal) => {
    const t = db.transaction(['fichas', 'datos'], modo), r = fn(t.objectStore('fichas'), t.objectStore('datos'));
    t.oncomplete = () => ok(r?.result);
    t.onerror = t.onabort = () => mal(t.error);
  });
}
/** ficha: {id, nombre, tipo, mini, video} */
export async function guardar(ficha, blob) {
  const datos = await blob.arrayBuffer(); // Safari guarda mejor ArrayBuffer que Blob
  await tx('readwrite', (f, d) => { f.put(ficha); d.put(datos, ficha.id); });
}
export const listar = () => tx('readonly', f => f.getAll());
export async function archivo(ficha) {
  const datos = await tx('readonly', (f, d) => d.get(ficha.id));
  return new File([datos], ficha.nombre, { type: ficha.tipo });
}
export const borrar = id => tx('readwrite', (f, d) => { f.delete(id); d.delete(id); });
