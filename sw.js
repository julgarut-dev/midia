/* Mi día — recibe el aviso y lo enseña aunque la app esté cerrada */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
function dueList(items,today,hm,lo){const dw=d=>{const a=d.split('-').map(Number);return new Date(Date.UTC(a[0],a[1]-1,a[2])).getUTCDay()};
  const occ=i=>i.d===today||(i.rep&&i.d&&today>i.d&&((i.rep==='y'&&today.slice(5)===i.d.slice(5))||i.rep==='d'||(i.rep==='l'&&![0,6].includes(dw(today)))||(i.rep==='w'&&dw(today)===dw(i.d))));
  return Object.values(items||{}).filter(i=>i&&i.ty==='r'&&!i.del&&!i.ok&&i.d&&occ(i)).filter(i=>{const h=i.h||'08:00';return h<=hm&&h>=lo})}
const pad=n=>String(n).padStart(2,'0');
async function handle(){let n=0;
  try{const k=await caches.open('midia-cfg'),r=await k.match('./__cfg'),c=await r.json();
    const f=await fetch('https://firestore.googleapis.com/v1/projects/'+c.p+'/databases/(default)/documents/familias/'+encodeURIComponent(c.c+'_midia')+'?key='+c.k,{cache:'no-store'});
    const st=JSON.parse((await f.json()).fields.data.stringValue),d=new Date(),today=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),hm=pad(d.getHours())+':'+pad(d.getMinutes());
    const b=new Date(d.getTime()-4*6e4),lo=b.getDate()===d.getDate()?pad(b.getHours())+':'+pad(b.getMinutes()):'00:00';
    for(const i of dueList(st.items,today,hm,lo)){if(i.as&&i.as!=='*'&&c.me&&i.as!==c.me)continue;
      await self.registration.showNotification((i.urg?'🔴 ':'⏰ ')+i.tx,{body:(i.h||'Hoy')+(i.as==='*'?' · Para las dos':''),tag:i.id+today+(i.h||''),renotify:true,requireInteraction:!!i.urg,vibrate:[200,100,200]});n++}
  }catch(e){}
  if(!n)await self.registration.showNotification('Mi día',{body:'Tienes algo pendiente. Toca para verlo.',tag:'midia'})}
self.addEventListener('push',e=>e.waitUntil(handle()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l)if('focus' in c)return c.focus();return self.clients.openWindow('./')}))});
