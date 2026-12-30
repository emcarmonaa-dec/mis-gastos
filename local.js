// Datos en el propio teléfono (IndexedDB). No se envía nada a ningún servidor.
window.claude=(()=>{
  const abrir=new Promise((ok,no)=>{const r=indexedDB.open('mis-gastos',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('imgs')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const tx=async(t,modo,f)=>{const d=await abrir;return new Promise((ok,no)=>{const x=d.transaction(t,modo),q=f(x.objectStore(t));x.oncomplete=()=>ok(q?.result);x.onerror=x.onabort=()=>no({code:x.error?.name==='QuotaExceededError'?'quota_or_state':'unavailable'})})};
  const oye=new Set,avisa=()=>oye.forEach(f=>f()),nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  const snap=(k,v)=>({id:k.split('/')[1],exists:v!==undefined,data:()=>v,metadata:{fromCache:false}});
  const lee=async(c,w)=>{const r=IDBKeyRange.bound(c+'/',c+'/\uffff'),[k,v]=await Promise.all([tx('docs','readonly',s=>s.getAllKeys(r)),tx('docs','readonly',s=>s.getAll(r))]);const docs=k.map((x,i)=>snap(x,v[i])).filter(d=>!w||d.data()[w[0]]===w[1]);return{docs,size:docs.length,metadata:{fromCache:false}}};
  const sigue=(f,ok,no)=>{let vivo=1,n=0;const g=()=>{const m=++n;f().then(s=>vivo&&m===n&&ok(s),e=>vivo&&no?.(e))};oye.add(g);g();return()=>{vivo=0;oye.delete(g)}};
  const doc=p=>({id:p.split('/')[1],get:async()=>snap(p,await tx('docs','readonly',s=>s.get(p))),set:async d=>{await tx('docs','readwrite',s=>s.put(structuredClone(d),p));avisa()},delete:async()=>{await tx('docs','readwrite',s=>s.delete(p));avisa()},onSnapshot(a,b){return sigue(()=>this.get(),a,b)}});
  const col=(c,w)=>({where:(f,o,v)=>col(c,[f,v]),limit:()=>col(c,w),doc:id=>doc(c+'/'+(id||nid())),get:()=>lee(c,w),onSnapshot:(a,b)=>sigue(()=>lee(c,w),a,b)});
  const urls=new Map,foto=async id=>{const b=await tx('imgs','readonly',s=>s.get(id));return b?new Blob([b],{type:'image/jpeg'}):null};
  const url=async id=>{if(!urls.has(id)){const b=await foto(id);if(!b)return'';urls.set(id,URL.createObjectURL(b))}return urls.get(id)};
  const assets={upload:async b=>{const id=nid(),a=await b.arrayBuffer();await tx('imgs','readwrite',s=>s.put(a,id));return{id}},delete:async id=>{await tx('imgs','readwrite',s=>s.delete(id));if(urls.has(id)){URL.revokeObjectURL(urls.get(id));urls.delete(id)}}};
  const b64=a=>{const u=new Uint8Array(a);let s='';for(let i=0;i<u.length;i+=8190)s+=btoa(String.fromCharCode(...u.subarray(i,i+8190)));return s};
  const de64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
  async function respaldo(){const[k,v,ik]=await Promise.all([tx('docs','readonly',s=>s.getAllKeys()),tx('docs','readonly',s=>s.getAll()),tx('imgs','readonly',s=>s.getAllKeys())]);
    const p=['{"app":"mis-gastos","version":1,"docs":'+JSON.stringify(Object.fromEntries(k.map((x,i)=>[x,v[i]])))+',"imgs":{'];
    for(let i=0;i<ik.length;i++)p.push((i?',':'')+JSON.stringify(ik[i])+':"'+b64(await tx('imgs','readonly',s=>s.get(ik[i])))+'"');p.push('}}');return new Blob(p,{type:'application/json'})}
  const abreResp=async f=>{let j;try{j=JSON.parse(await f.text())}catch{}if(j?.app!=='mis-gastos'||!j.docs?.['config/plan'])throw{t:'Ese archivo no es un respaldo de Mis gastos.'};return j};
  async function restaura(j){const im=Object.entries(j.imgs||{}).map(([k,v])=>[k,de64(v)]),d=await abrir;
    await new Promise((ok,no)=>{const x=d.transaction(['docs','imgs'],'readwrite'),a=x.objectStore('docs'),b=x.objectStore('imgs');a.clear();b.clear();for(const[k,v]of Object.entries(j.docs))a.put(v,k);for(const[k,v]of im)b.put(v,k);x.oncomplete=ok;x.onerror=x.onabort=()=>no({t:'No se pudo cargar el respaldo. Puede faltar espacio en el teléfono.'})});urls.forEach(u=>URL.revokeObjectURL(u));urls.clear();avisa()}
  const downloads={save:({filename,data})=>new Promise((ok,no)=>{const b=data instanceof Blob?data:new Blob([data]),mime={pdf:'application/pdf',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',csv:'text/csv',json:'application/json'}[filename.split('.').pop()]||b.type,f=new File([b],filename,{type:mime}),D=document.getElementById('darch'),q=i=>D.querySelector(i);
    q('p').textContent=filename;let fin=0;const cierra=x=>{if(fin)return;fin=1;D.close();x?ok({status:'saved'}):no({code:'declined'})};
    q('.main').onclick=async()=>{if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});cierra(1)}catch(e){if(e.name!=='AbortError')baja()}}else baja()};
    const baja=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(b.type===mime?b:new Blob([b],{type:mime}));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);cierra(1)};
    q('.quitar').onclick=()=>cierra(0);D.oncancel=e=>{e.preventDefault();cierra(0)};D.showModal()})};
  navigator.storage?.persist?.().catch(()=>{});
  const caps={db:{doc,collection:c=>col(c)},assets,downloads};
  return{use:async n=>caps[n]||null,url,foto,respaldo,abreResp,restaura}})();
if('serviceWorker'in navigator&&/^http/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
