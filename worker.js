// ===== Mi día — avisador (Cloudflare Worker) =====
// Cada minuto mira los avisos en Firebase y, si toca alguno, hace sonar los móviles.
// NO subas este archivo a GitHub: lleva una clave privada.

// ---- RELLENA SOLO ESTA LÍNEA ----
// Pega entre las comillas el «código para conectar otro móvil» del juego
// (juego → Mamis → «☁️ Progreso compartido» → «Copiar código»).
const CODIGO = 'eyJwIjoiYXBwLWFwcmVuZGl6YWplLWVkZWE4IiwiayI6IkFJemFTeURpRGV6eHVXT2pRX3NfTHRFZ2VReW96M09ISDJtRlRyTSIsImMiOiJjeWszNGd4NDZkd2hqOGMyOGIifQ==';
// ---- lo demás ya está puesto ----
let FB_PROJECT='',FB_KEY='',FAMILIA='';
try{const c=JSON.parse(atob(CODIGO.trim()));FB_PROJECT=c.p;FB_KEY=c.k;FAMILIA=c.c}catch(e){}
const ZONA = 'Europe/Madrid';
const VAPID_PUB = 'BB2tcnc1q-ysa1TqXD3wKD5POMK27whdzekHPmvCpE34Yfode3c7Yu-mHaUdpj0kjHWM4nXTxd7KUduH-b_GkO8';
const VAPID_JWK = {"kty": "EC", "crv": "P-256", "d": "OU7m5HVn525FRlhL1sPEnkDat6NE5sX_Q1P0qqKSNpQ", "x": "Ha1ydzWr7KxrVOpcPfAoPk84wrbvCF3N6Qc-a8KkTfg", "y": "Yfode3c7Yu-mHaUdpj0kjHWM4nXTxd7KUduH-b_GkO8"};
const CONTACTO = 'https://julgarut-dev.github.io/midia/';

function dueList(items,today,hm,lo){const dw=d=>{const a=d.split('-').map(Number);return new Date(Date.UTC(a[0],a[1]-1,a[2])).getUTCDay()};
  const occ=i=>i.d===today||(i.rep&&i.d&&today>i.d&&((i.rep==='y'&&today.slice(5)===i.d.slice(5))||i.rep==='d'||(i.rep==='l'&&![0,6].includes(dw(today)))||(i.rep==='w'&&dw(today)===dw(i.d))));
  return Object.values(items||{}).filter(i=>i&&i.ty==='r'&&!i.del&&!i.ok&&i.d&&occ(i)).filter(i=>{const h=i.h||'08:00';return h<=hm&&h>=lo})}
const doc=n=>'https://firestore.googleapis.com/v1/projects/'+FB_PROJECT+'/databases/(default)/documents/familias/'+encodeURIComponent(FAMILIA+'_'+n)+'?key='+FB_KEY;
async function getDoc(n){const r=await fetch(doc(n));if(!r.ok)return null;try{return JSON.parse((await r.json()).fields.data.stringValue)}catch(e){return null}}
async function putDoc(n,d){await fetch(doc(n),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{data:{stringValue:JSON.stringify(d)},ts:{integerValue:String(Date.now())}}})})}
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const b64s=s=>b64(new TextEncoder().encode(s));
async function jwt(aud){const key=await crypto.subtle.importKey('jwk',VAPID_JWK,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const t=b64s(JSON.stringify({typ:'JWT',alg:'ES256'}))+'.'+b64s(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+12*3600,sub:CONTACTO}));
  return t+'.'+b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(t)))}
async function send(endpoint){const u=new URL(endpoint);const r=await fetch(endpoint,{method:'POST',headers:{TTL:'600',Urgency:'high','Content-Length':'0',Authorization:'vapid t='+await jwt(u.origin)+', k='+VAPID_PUB}});return r.status}
function ahora(){const p={};new Intl.DateTimeFormat('en-CA',{timeZone:ZONA,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).forEach(x=>p[x.type]=x.value);return{today:p.year+'-'+p.month+'-'+p.day,hm:p.hour+':'+p.minute}}
async function avisar(lista){const d=await getDoc('push');if(!d||!d.subs||!d.subs.length)return'sin moviles';
  const para=new Set();let todos=!lista;(lista||[]).forEach(i=>{if(!i.as||i.as==='*')todos=true;else para.add(i.as)});
  const muertos=[];let n=0;for(const s of d.subs){if(!todos&&s.w&&!para.has(s.w))continue;const c=await send(s.e).catch(()=>0);if(c===404||c===410)muertos.push(s.e);else n++}
  if(muertos.length){d.subs=d.subs.filter(s=>!muertos.includes(s.e));await putDoc('push',d)}return n+' enviados'}
export default{
  async scheduled(ev,env,ctx){if(!FAMILIA)return;const{today,hm}=ahora();const st=await getDoc('midia');if(!st)return;const l=dueList(st.items,today,hm,hm);if(l.length)await avisar(l)},
  async fetch(req){const u=new URL(req.url);if(!FAMILIA)return new Response('El CODIGO de la primera linea no es valido. Copialo otra vez del juego (Mamis > Progreso compartido > Copiar codigo).');if(u.pathname==='/prueba')return new Response('Prueba: '+await avisar(null));
    const st=await getDoc('midia');const{today,hm}=ahora();return new Response('Mi dia · avisador en marcha\nHora: '+today+' '+hm+'\nDatos de la familia: '+(st?'encontrados ('+Object.keys(st.items||{}).length+' apuntes)':'todavia no hay (abre la app Mi dia y apunta algo)')+'\nPara probar, abre /prueba')}
};
