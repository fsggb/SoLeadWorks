/* =====================  Compte, fiche, vignettes, bibliothèques, plans SVG (version Google Apps Script)  ===================== */
const CLOUD={id:'',app:'',gid:'',src:null};
const FTYPES=['Tente','Vaisselier','Table de prépa','Table','Assise / banc','Étagère / rangement','Établi','Oratoire','Mât','Portique','Séchoir / porte-sac','Autre'];
const FDIF=['Très facile','Facile','Moyen','Difficile','Très difficile'];
const FUNI=[['louveteaux','Louveteaux'],['louvettes','Louvettes'],['scouts','Scouts'],['guides','Guides']];
const FPAR=[['jeunes','Réalisable par les jeunes'],['chefs','Réalisable par les chefs']];
const ALL4=['louveteaux','louvettes','scouts','guides'],JC=['jeunes','chefs'];
const LIBF={etabli:{type:'Établi',dif:3,u:['scouts','guides'],par:JC},banc:{type:'Assise / banc',dif:1,u:ALL4,par:JC},bancdos:{type:'Assise / banc',dif:2,u:['scouts','guides'],par:JC},bancdiag:{type:'Assise / banc',dif:2,u:['scouts','guides'],par:JC},fauteuil:{type:'Assise / banc',dif:4,u:['scouts','guides'],par:['chefs']},table:{type:'Table',dif:3,u:['scouts','guides'],par:JC},prepa:{type:'Table de prépa',dif:3,u:['scouts','guides'],par:JC},cuisine:{type:'Table de prépa',dif:4,u:['scouts','guides'],par:['chefs']},etagere:{type:'Étagère / rangement',dif:3,u:['scouts','guides'],par:JC},vaisselier:{type:'Vaisselier',dif:3,u:['scouts','guides'],par:JC},};
const LIBCAT=[['Tables et plans de travail',['table','prepa','cuisine']],['Rangements',['etagere','vaisselier']],['Assises',['banc','bancdos','bancdiag','fauteuil']],['Outils et ateliers',['etabli']]];
const ftype=f=>f&&(f.type=='Autre'&&f.tx?f.tx:f.type)||'';
const ficheLine=f=>f?[ftype(f),f.dif?'niveau '+f.dif+' ('+FDIF[f.dif-1]+')':'',(f.u||[]).length==4?'toutes unités':(f.u||[]).map(u=>(FUNI.find(x=>x[0]==u)||[0,u])[1]).join(', '),(f.par||[]).length==2?'jeunes ou chefs':(f.par||[]).map(p=>p=='jeunes'?'par les jeunes':'par les chefs').join('')].filter(Boolean).join(' · '):'';
const gasUrl=()=>{try{return !!(window.google&&google.script&&google.script.url)}catch(e){return false}};

/* ----- connexion Google et Drive : vos projets sont enregistrés dans VOTRE Drive (accès limité aux fichiers créés par SoLeadWorks) ----- */
const AUTH={tok:null,email:null,at:null,exp:0},GCLIENT='746804418411-qp582kgsv182ljo33vs0hh3dbcu75kie.apps.googleusercontent.com',GSCOPE='https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile';
try{AUTH.email=localStorage.getItem('cathia.mail');AUTH.at=localStorage.getItem('cathia.at');AUTH.exp=+localStorage.getItem('cathia.exp')||0;if(AUTH.email)AUTH.tok='g:'+AUTH.email}catch(e){}
/* plus de serveur Apps Script : ces appels échouent tout de suite, avec un message clair (sauf dans la version Apps Script historique) */
const gcall=(fn,...a)=>inGas()?new Promise((ok,ko)=>google.script.run.withSuccessHandler(ok).withFailureHandler(e=>ko(new Error((e&&e.message)||String(e))))[fn](...a)):Promise.reject(new Error('Ce service n’est plus disponible.'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const driveTok=()=>AUTH.at&&AUTH.exp>Date.now()+60000?AUTH.at:null;
function authSet(tok,email,at,exp){AUTH.tok=tok;AUTH.email=email;if(at!==undefined){AUTH.at=at||null;AUTH.exp=at?exp:0}if(!tok){AUTH.at=null;AUTH.exp=0}
 try{if(tok)localStorage.setItem('cathia.mail',email||'');else{localStorage.removeItem('cathia.mail');localStorage.removeItem('cathia.pic')}if(AUTH.at){localStorage.setItem('cathia.at',AUTH.at);localStorage.setItem('cathia.exp',String(AUTH.exp))}else{localStorage.removeItem('cathia.at');localStorage.removeItem('cathia.exp')}}catch(e){}
 if(typeof homeShow=='function'&&document.body.classList.contains('hm'))homeShow();if(typeof buildRibbon=='function')buildRibbon()}
/* compte de l'intranet de la fédération : reconnu tout seul (sans clic) quand la personne est connectée à l'intranet */
function ssoInit(){if(!window.ScoutHubSSO){const el=document.getElementById('sso');if(el&&!el.dataset.w){el.dataset.w=1;el.addEventListener('load',ssoInit)}return}ScoutHubSSO.ready.then(u=>{if(!u||!u.email)return;const neuf=AUTH.email!=u.email;AUTH.sso=u;try{if(u.picture)localStorage.setItem('cathia.pic',u.picture)}catch(e){}authSet('g:'+u.email,u.email);if(neuf||!sessionStorage.getItem('cathia.sso')){try{sessionStorage.setItem('cathia.sso','1')}catch(e){}msg('Connecté avec votre compte intranet : '+(u.name||u.email),4000,{kind:'ok'})}}).catch(()=>{})}
function cloudInit(){ssoInit();gisLoad().catch(()=>{});if(!inGas()){const p=new URLSearchParams(location.search).get('p');if(p)history.replaceState(null,'',location.pathname)}}
/* Connexion Google directe (Google Identity Services) : une fenêtre Google, un clic « Autoriser », et c'est fait. Le jeton dure une heure ; il est renouvelé tout seul. */
let gisP=null;
const gisLoad=()=>gisP||(gisP=new Promise((ok,ko)=>{if(window.google&&google.accounts&&google.accounts.oauth2)return ok();const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>ok();s.onerror=()=>{gisP=null;ko(new Error('Impossible de joindre Google (connexion internet ?).'))};document.head.appendChild(s)}));
function driveAuth(then){if(window.ScoutHubSSO)return(async()=>{try{let u=ScoutHubSSO.user||await ScoutHubSSO.ready;if(!u){u=await ScoutHubSSO.login();u=ScoutHubSSO.user}const t=await ScoutHubSSO.google(['drive.file']);authSet('g:'+u.email,u.email,t,Date.now()+3500*1000);try{if(u.picture)localStorage.setItem('cathia.pic',u.picture)}catch(e){}msg('Connecté avec votre compte intranet : '+(u.name||u.email),3500,{kind:'ok'});if(then)return then()}catch(e){if(/annul|fermée|refus/i.test(e.message||'')){msg(e.message,6000,{kind:'warn'});throw e}return driveAuthGis(then)}})();return driveAuthGis(then)}
function driveAuthGis(then){return gisLoad().then(()=>new Promise((ok,ko)=>{
  const tc=google.accounts.oauth2.initTokenClient({client_id:GCLIENT,scope:GSCOPE,hint:AUTH.email||undefined,callback:async r=>{
   if(r.error){return ko(new Error(r.error=='access_denied'||r.error=='popup_closed'?'Connexion Google annulée.':r.error=='popup_failed_to_open'?'La fenêtre Google a été bloquée : autorisez les fenêtres pop-up pour ce site, puis réessayez.':'Google a refusé la connexion ('+String(r.error).slice(0,60)+').'))}
   if(!/drive\.file/.test(r.scope||''))return ko(new Error('L’accès à Drive n’a pas été accordé : cochez la case « Voir, modifier, créer et supprimer uniquement les fichiers de cette application » quand Google la propose.'));
   let email=AUTH.email||'',pic='';try{const u=await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+r.access_token}})).json();email=u.email||email;pic=u.picture||''}catch(e){}
   try{if(pic)localStorage.setItem('cathia.pic',pic)}catch(e){}
   authSet('g:'+email,email,r.access_token,Date.now()+(+r.expires_in||3600)*1000);ok()},
   error_callback:e=>ko(new Error(e&&e.type=='popup_failed_to_open'?'La fenêtre Google a été bloquée : autorisez les fenêtres pop-up pour ce site, puis réessayez.':'Connexion Google annulée.'))});
  tc.requestAccessToken({prompt:AUTH.email?'':'consent'})})).then(()=>{msg('Connecté avec Google : '+AUTH.email,3500,{kind:'ok'});if(then)return then()}).catch(e=>{msg(e.message,9000,{kind:'bad'});throw e})}
function authDlg(then){driveAuth(then).catch(()=>{})}
/* la photo du compte Google, dans la barre du haut (elle ouvre le menu du compte) */
function avatarHtml(){let u='';try{u=AUTH.tok&&localStorage.getItem('cathia.pic')||''}catch(e){}
 if(!u||!/^https:\/\//.test(u))return'';
 return`<img id="avatar" src="${esc(u)}" alt="" referrerpolicy="no-referrer" title="${esc(AUTH.email||'Compte')}" style="width:28px;height:28px;border-radius:50%;margin-left:6px;cursor:pointer;vertical-align:middle;border:2px solid rgba(255,255,255,.4)">`}
function avatar(){if(typeof buildRibbon=='function')buildRibbon()}
function authOut(){const t=AUTH.at;try{if(window.ScoutHubSSO)ScoutHubSSO.logout()}catch(e){}try{if(t&&window.google&&google.accounts)google.accounts.oauth2.revoke(t,()=>{})}catch(e){}authSet(null,null);msg('Déconnecté de Google.',3000,{kind:'ok'})}
const needAuth=then=>driveTok()?then():authDlg(then);

/* ----- fichier HTML / XHTML qui n'a pas été créé par CathIA : lecture seule, dans un cadre isolé ----- */
let FV=null;
function closeForeign(){if(!FV)return;if(FV.url)URL.revokeObjectURL(FV.url);FV.el.remove();FV=null}
function openForeign(t,name){closeForeign();const xml=/^\s*<\?xml/i.test(t)||/\.xht(ml)?$/i.test(name||''),el=document.createElement('div');
 el.style.cssText='position:fixed;inset:0;z-index:80;background:var(--bg);display:flex;flex-direction:column';
 el.innerHTML=`<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px;background:var(--pn);border-bottom:1px solid var(--bd)"><span style="flex:1;min-width:240px"><b>Lecture seule.</b> « ${esc(name||'modèle')} » n’a pas été créé par SoLeadWorks : c’est un modèle qui ne peut pas être modifié ici. Vous pouvez le consulter, ou le télécharger.</span><button id="fv_d">Télécharger</button><button class="p" id="fv_c">Fermer</button></div><iframe id="fv_f" sandbox="allow-scripts allow-popups" style="flex:1;border:0;background:#fff;width:100%"></iframe>`;
 document.body.appendChild(el);FV={el,url:null};const fr_=el.querySelector('#fv_f');
 if(xml){FV.url=URL.createObjectURL(new Blob([t],{type:'application/xhtml+xml'}));fr_.src=FV.url}else fr_.srcdoc=t;
 el.querySelector('#fv_c').onclick=closeForeign;el.querySelector('#fv_d').onclick=()=>save((name||'modele')+(/\.(x?html?)$/i.test(name||'')?'':'.html'),t,xml?'application/xhtml+xml':'text/html');
 msg('Modèle en lecture seule : il n’a pas été créé par SoLeadWorks et ne peut pas être modifié ici.',7000)}

/* ----- origine d'un projet ouvert : une copie de travail, l'original n'est jamais modifié ----- */
function cloudOrigin(o,name){CLOUD.src=o||null;CLOUD.id=o&&o.id&&!o.from?o.id:'';if(o&&o.from)msg('« '+name+' » est ouvert comme copie de travail : l’original n’est jamais modifié. Enregistrez-le dans vos projets pour le garder.',9000)}

/* ----- vignette du projet (image qui le représente le mieux) ----- */
function projThumb(){const sol=objs.filter(o=>o.m&&o.m.visible!==false&&o.m.geometry);if(!sol.length)return'';
 const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});try{r.setSize(360,270);const s2=new THREE.Scene();s2.background=new THREE.Color(0xf4f5f7);s2.add(new THREE.AmbientLight(0xffffff,.75));const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(500,-800,1000);s2.add(dl);
  const g=new THREE.Group();s2.add(g);const box=new THREE.Box3();
  sol.forEach(o=>{o.m.updateMatrixWorld(true);const mat=o.m.material.clone();mat.emissive.set(0);mat.transparent=false;mat.opacity=1;const m=new THREE.Mesh(o.m.geometry,mat);m.matrixAutoUpdate=false;m.matrix.copy(o.m.matrixWorld);m.matrixWorldNeedsUpdate=true;g.add(m);box.expandByObject(m)});
  const c=box.getCenter(new THREE.Vector3()),sp=box.getBoundingSphere(new THREE.Sphere()),cam2=new THREE.PerspectiveCamera(35,360/270,10,400000);cam2.up.set(0,0,1);const d=new THREE.Vector3(.75,-1,.6).normalize(),dist=sp.radius/Math.tan(35*Math.PI/360)*1.05;cam2.position.copy(c).addScaledVector(d,dist);cam2.lookAt(c);
  r.render(s2,cam2);return r.domElement.toDataURL('image/jpeg',.82)}finally{r.dispose();try{r.forceContextLoss()}catch(e){}}}

/* ----- plans SVG : chaque fichier .svg embarque ses données, il peut être rouvert et modifié dans CathIA ----- */
const hasPlan=()=>{ensurePages();return pages.some(p=>p.views.length||p.shots.length||p.bg)||views.length>0||shots.length>0};
function planSvgs(s){if(!hasPlan())return[];savePage();const out=[],n=pages.filter(p=>p.views.length||p.shots.length||p.bg).length;
 pages.forEach((p,i)=>{if(!(p.views.length||p.shots.length||p.bg))return;const svg=withPage(i,svgDoc),pd={name:p.name,bg:p.bg,made:true,views:p.views.map(w=>({id:w.id,k:w.k,x:w.x,y:w.y,s:w.s,nm:w.nm,only:w.only||null,dv:w.dv||null,rot:w.rot||undefined,g:w.g||undefined})),dims:p.dims,texts:p.texts,shots:p.shots,nom:p.nom},
  js=JSON.stringify({app:'cathia',v:1,ref:CLOUD.id||'',titre:meta.titre,page:pd}).replace(/\]\]>/g,']]\\u003e');
  out.push({n:s+'.plan'+(n>1?'-'+(out.length+1):'')+'.svg',svg:svg.replace(/^(<svg[^>]*>)/,'$1<metadata id="cathia-plan"><![CDATA['+js+']]></metadata>')})});return out}
function svgBody(t){const root=/<svg\b([^>]*)>/i.exec(t);if(!root)return null;const vb=/viewBox="([^"]+)"/i.exec(root[1]),w=vb?vb[1].trim().split(/[\s,]+/).map(Number):null;
 let inner=t.slice(root.index+root[0].length,t.lastIndexOf('</svg>'));inner=inner.replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<metadata[\s\S]*?<\/metadata>/gi,'').replace(/\son\w+="[^"]*"/gi,'').replace(/\son\w+='[^']*'/gi,'').replace(/(xlink:href|href)="javascript:[^"]*"/gi,'');
 const W=w&&w[2]>0?w[2]:420;return'<g transform="scale('+(420/W).toFixed(5)+')">'+svgPropre(inner)+'</g>'}
function importSvg(t,name){const m=/<metadata id="cathia-plan"><!\[CDATA\[([\s\S]*?)\]\]><\/metadata>/.exec(t);ensurePages();savePage();
 if(m){let d;try{d=JSON.parse(m[1])}catch(e){return msg('Ce plan SoLeadWorks est illisible.',6000)}if(!d||d.app!='cathia'||!d.page)return msg('Ce plan SoLeadWorks est illisible.',6000);
  if(!solids().length)return msg('Ouvrez d’abord le modèle 3D (le fichier .html du même projet), puis ce plan : il s’applique au modèle ouvert.',9000);
  const p={...pageSaine(d.page,pages.length),made:true};{/* identifiants neufs : ceux du fichier existent peut-être déjà dans ce projet */const V=new Map();p.views.forEach(w=>{V.set(w.id,vid);w.id=vid++;if(w.dv)DIRS[w.k]=['Vue utilisateur',w.dv]});p.dims.forEach(x=>{x.v=V.get(x.v);x.id=did++});p.texts.forEach(x=>x.id=tid++);p.shots.forEach(x=>x.id=sid++)}pages.push(p);
  const all=pages.flatMap(x=>x.views),ad=pages.flatMap(x=>x.dims),at=pages.flatMap(x=>x.texts);vid=Math.max(vid,...all.map(w=>w.id+1));did=Math.max(did,...ad.map(x=>x.id+1));tid=Math.max(tid,...at.map(x=>x.id+1))}
 else{const body=svgBody(t);if(!body)return msg('Fichier SVG invalide.',6000);pages.push({name:(name||'Dessin').replace(/\.svg$/i,''),made:true,bg:body,views:[],dims:[],texts:[],shots:[],nom:{...newNom(),show:false}})}
 planOn=true;tabClick('Mise en plan');loadPage(pages.length-1);msg(m?'Plan ajouté : vous pouvez le modifier comme les autres pages.':'Dessin SVG importé comme fond de page : ajoutez-y vues, cotes et textes.',7000)}

/* ----- fiche de caractérisation (recherche pertinente) ----- */
function ficheDlg(title,pub,then){const f=meta.fiche||{},u=f.u||[],p=f.par||[];
 const F=[{k:'who',t:'info',l:pub?'<b>Modèle proposé : « '+esc(meta.titre||'Mon projet')+' »</b>, celui qui est ouvert maintenant ('+objs.length+' pièces). Rien d’autre n’est envoyé.':'<b>Projet enregistré : « '+esc(meta.titre||'Mon projet')+' »</b> ('+objs.length+' pièces), dans le dossier CathIA de votre Drive.'},{k:'n',l:'Nom du projet',t:'txt',v:meta.titre||'Mon projet'},{k:'type',l:'Type d’installation',t:'sel',v:f.type||'',o:[['','— choisir —'],...FTYPES]},{k:'tx',l:'Si « Autre » : précisez',t:'txt',v:f.tx||''},{k:'dif',l:'Niveau de difficulté',t:'sel',v:f.dif||'',o:[['','— choisir —'],...FDIF.map((l,i)=>[i+1,(i+1)+' – '+l])]},
  {k:'i1',t:'info',l:'<b>À quelles unités est-il destiné ?</b>'},...FUNI.map(([a,b])=>({k:'u_'+a,l:b,t:'chk',v:u.includes(a)})),{k:'i2',t:'info',l:'<b>Qui peut le construire ?</b>'},...FPAR.map(([a,b])=>({k:'p_'+a,l:b,t:'chk',v:p.includes(a)})),
  {k:'h',l:'Durée de construction estimée (heures, 0 = inconnue)',t:'num',v:f.h||0},{k:'d',l:'Description courte (matériel, conseils…)',t:'txt',v:f.desc||''}];
 if(!pub)F.push({k:'pdf',l:'Inclure aussi le PDF du plan',t:'chk',v:false});
 F.push({k:'inf',t:'info',l:pub?'<b>Public :</b> deux fichiers (le modèle et sa fiche) seront téléchargés ; vous les déposez ensuite dans le dépôt GitHub de SoLeadWorks. Après validation par l’équipe, le modèle apparaît dans « Communauté ». Aucun nom ni adresse e-mail n’est ajouté.':'Un dossier « nom.cathia » est créé dans VOTRE Drive (CathIA › nom.cathia) : modèle 3D (.html lisible dans tout navigateur), plan (.svg) et vignette. Privé : vous seul y avez accès.'});
 dlg(title,F,v=>{if(!v.n.trim())throw new Error('Donnez un nom au projet.');const fi={type:v.type||'',tx:v.tx||'',dif:+v.dif||0,u:FUNI.filter(([a])=>v['u_'+a]).map(x=>x[0]),par:FPAR.filter(([a])=>v['p_'+a]).map(x=>x[0]),h:+v.h||0,desc:String(v.d||'').slice(0,240)};
  if(pub){if(!fi.type)throw new Error('Choisissez le type d’installation.');if(fi.type=='Autre'&&!fi.tx.trim())throw new Error('Précisez le type d’installation.');if(!fi.dif)throw new Error('Choisissez le niveau de difficulté.');if(!fi.u.length)throw new Error('Choisissez au moins une unité.');if(!fi.par.length)throw new Error('Indiquez qui peut le construire (jeunes, chefs).')}
  then(v.n.trim(),fi,!!v.pdf)},pub?'Préparer les fichiers':'Enregistrer')}
async function projFiles(name,withPdf){const s=slug(name),F=[{n:s+'.slw.html',m:'text/html',t:viewerHTML(true)}];
 try{const th=projThumb();if(th)F.push({n:'vignette.jpg',m:'image/jpeg',b:th.split(',')[1]})}catch(e){console.warn('vignette',e)}
 for(const x of planSvgs(s))F.push({n:x.n,m:'image/svg+xml',t:x.svg});
 if(withPdf&&hasPlan())F.push({n:s+'.plan.pdf',m:'application/pdf',b:await b64of(await planPdfBlob())});return F}
const b64of=d=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(String(f.result).split(',')[1]);f.readAsDataURL(d instanceof Blob?d:new Blob([d]))});
const fillPh=(t,id)=>t.replace(/@@CATHIA_ID@@/g,id||'').replace(/@@CATHIA_APP@@/g,CLOUD.app||'');
const withB=async(F,id)=>{const o=[];for(const f of F)o.push({n:f.n,m:f.m,b:f.b||await b64of(new Blob([id!=null?fillPh(f.t,id):f.t],{type:f.m}))});return o};
async function planPdfBlob(px=2000){const P=[];for(const s of allDocs()){const c=await svgCanvas(s,px),b=await toBlob(c,'image/jpeg',.9);P.push({u:new Uint8Array(await b.arrayBuffer()),w:c.width,h:c.height})}return pdfFromJpegs(P,...pdfFeuille())}

/* ----- Drive de l'utilisateur (API REST, jeton Google côté navigateur : le serveur ne voit jamais ces fichiers) ----- */
const DAPI='https://www.googleapis.com/drive/v3/files',DUP='https://www.googleapis.com/upload/drive/v3/files',qq=s=>String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
async function dr(url,o={}){const t=driveTok();if(!t)throw new Error('DRIVE_EXP');let r;try{r=await fetch(url,{...o,headers:{Authorization:'Bearer '+t,...(o.headers||{})}})}catch(e){throw new Error('Google Drive est injoignable : vérifiez la connexion internet.')}
 if(r.status>=500)throw new Error('Google Drive est momentanément indisponible. Réessayez dans un instant.');
 if(r.status==401){AUTH.at=null;throw new Error('DRIVE_EXP')}if(!r.ok){let m='';try{m=(await r.json()).error.message}catch(e){}throw new Error(/quota/i.test(m)?'Votre Google Drive est plein : libérez de la place, puis réessayez.':'Google Drive : '+(m||r.status))}return r}
const djson=async(url,o)=>{const r=await dr(url,o);try{return await r.json()}catch(e){throw new Error('Google Drive a renvoyé une réponse illisible. Réessayez.')}};
function withDrive(fn){const again=()=>driveAuth().then(()=>fn());if(!driveTok())return again();return fn().catch(e=>{if(e.message=='DRIVE_EXP')return again();throw e})}
const dkids=async(id,extra='')=>(await djson(DAPI+'?fields=files(id,name)&pageSize=100&q='+encodeURIComponent(`'${id}' in parents and trashed=false${extra}`))).files||[];
async function dfolder(name,parent,desc){let f=(await dkids(parent,` and name='${qq(name)}' and mimeType='application/vnd.google-apps.folder'`))[0];
 if(!f)f=await djson(DAPI+'?fields=id,name',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,mimeType:'application/vnd.google-apps.folder',parents:[parent],description:desc||''})});
 else if(desc!==undefined)await dr(DAPI+'/'+f.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({description:desc})});return f}
async function dput(parent,old,f,b64){const bd='cathia'+Math.random().toString(36).slice(2),meta=old?{name:f.n}:{name:f.n,parents:[parent]};
 const body=`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${bd}\r\nContent-Type: ${f.m}\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64}\r\n--${bd}--`;
 await dr(DUP+(old?'/'+old.id:'')+'?uploadType=multipart&fields=id',{method:old?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+bd},body})}
const dname=n=>String(n).replace(/[\\\/:*?"<>|\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,80)||'Projet';
const dread=b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b)});
let drvFile=Promise.resolve();
function driveSave(name,fiche,pdf){return drvFile=drvFile.catch(()=>{}).then(()=>withDrive(async()=>{const root=await dfolder('CathIA','root');
 /* un autre projet porte déjà ce nom : on en crée un « (2) » au lieu de l'écraser */
 let nom=dname(name);for(let k=2;k<50;k++){const f=(await dkids(root.id,` and name='${qq(nom+'.cathia')}' and mimeType='application/vnd.google-apps.folder'`))[0];if(!f||f.id===CLOUD.id)break;nom=dname(name)+' ('+k+')'}
 const pf=await dfolder(nom+'.cathia',root.id,JSON.stringify({fiche})),F=await projFiles(name,pdf),old=await dkids(pf.id);
  for(const f of F)await dput(pf.id,old.find(o=>o.name==f.n),f,f.b||await b64of(new Blob([fillPh(f.t,pf.id)],{type:f.m})));CLOUD.id=pf.id;if(H[Hi])H[Hi].s.cl=nuage();try{localStorage.setItem(KEY+'.drive',pf.id)}catch(e){}return{id:pf.id,name:nom}}))}
const driveList=()=>withDrive(async()=>(await djson(DAPI+'?fields=files(id,name,modifiedTime,description)&orderBy=modifiedTime%20desc&pageSize=100&q='+encodeURIComponent("mimeType='application/vnd.google-apps.folder' and name contains '.cathia' and trashed=false"))).files.filter(f=>/\.cathia$/i.test(f.name)).map(f=>{let fi=null;try{fi=JSON.parse(f.description||'{}').fiche||null}catch(e){}return{id:f.id,name:f.name.replace(/\.cathia$/i,''),date:new Date(f.modifiedTime).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}),fiche:fi}}));
async function driveThumb(id){try{const f=(await dkids(id,` and name='vignette.jpg'`))[0];return f?await dread(await (await dr(DAPI+'/'+f.id+'?alt=media')).blob()):''}catch(e){return''}}
const driveRead=id=>withDrive(async()=>{const f=(await dkids(id)).find(x=>/\.(slw|cathia)\.html$/i.test(x.name))||(await dkids(id)).find(x=>/\.x?html?$/i.test(x.name));if(!f)throw new Error('Aucun modèle 3D dans ce dossier.');return await (await dr(DAPI+'/'+f.id+'?alt=media')).text()});

/* ----- enregistrer, partager, ouvrir ----- */
function saveCloud(pub){if(!objs.length)return msg('Rien à enregistrer pour l’instant.');if(!pub&&!driveTok())return authDlg(()=>saveCloud(false));
 
 ficheDlg(pub?'Proposer à la communauté':'Enregistrer dans mon Drive',!!pub,(name,fiche,pdf)=>pub?proposeCommunity(name,fiche):cloudSend(name,fiche,pdf,false))}
async function cloudSend(name,fiche,pdf,pub){msg('Enregistrement en cours…',25000);try{meta.titre=name;meta.fiche=fiche;let r;
 if(pub){const F=await withB(await projFiles(name,pdf));r=await gcall('publishModel',AUTH.tok,name,F,fiche)}else{r=await driveSave(name,fiche,pdf);if(r.name!==dname(name)){meta.titre=r.name;const t=document.getElementById('ptitle');if(t)t.value=r.name;msg('Un autre projet de votre Drive s’appelle déjà « '+name+' » : celui-ci est enregistré sous « '+r.name+' ».',9000,{kind:'warn'})}}
 touch();msg(pub?'Réalisation publiée dans la Communauté : '+r.name:'Projet enregistré dans votre Drive : CathIA › '+r.name+'.cathia',7000);if(pub&&libWhich=='com'&&document.body.classList.contains('lb'))libRefresh()}
 catch(e){msg('Échec : '+e.message,9000);if(/Session expirée/.test(e.message))authSet(null,AUTH.email)}}
const shareModel=()=>saveCloud(true);
/* Proposer un modèle : deux fichiers téléchargés (modèle + fiche), à déposer dans library/communaute/ du dépôt GitHub ; l'index est recalculé à la publication du site. */
async function proposeCommunity(name,fiche){try{meta.titre=name;meta.fiche=fiche;const s=slug(name),fi={nom:name,desc:fiche.desc||'',type:fiche.type,tx:fiche.tx,dif:fiche.dif,u:fiche.u,par:fiche.par,h:fiche.h,date:new Date().toISOString().slice(0,10)};
 await save(s+'.slw.html',viewerHTML(true),'text/html');await save(s+'.fiche.json',JSON.stringify(fi,null,1),'application/json');touch();
 modal(`<h3>Presque terminé</h3><p>Deux fichiers viennent d’être téléchargés :</p><ul><li><b>${esc(s)}.slw.html</b> (le modèle)</li><li><b>${esc(s)}.fiche.json</b> (sa fiche)</li></ul><p>Déposez-les dans le dossier de la communauté du dépôt GitHub (compte GitHub nécessaire ; une demande de fusion est créée, l’équipe la valide) :</p><div class="r"><a class="btn p" target="_blank" rel="noopener" href="https://github.com/fsggb/SoLeadWorks/upload/main/library/communaute">Ouvrir le dépôt GitHub</a><button onclick="closeMd()">Fermer</button></div>`)}catch(e){msg('Échec : '+e.message,9000)}}
const projCard=f=>`<div class="lbc" onclick="gasOpen('${f.id}','${esc(f.name).replace(/'/g,'’')}')" style="position:relative"><img data-dth="${f.id}" alt=""><div><b>${esc(f.name)}</b><br><small>${esc(ficheLine(f.fiche))}</small><br><small class="mu">${esc(f.date)}</small></div><button class="dg" title="Mettre à la corbeille" style="position:absolute;top:6px;right:6px;padding:2px 8px" onclick="event.stopPropagation();gasDel('${f.id}')">✕</button></div>`;
async function openDrive(){if(!gasOK())return;msg('Lecture de votre Drive…',15000);try{const L=await driveList();
 modal(`<h3>Mes projets <small class="mu">${esc(AUTH.email||'')}</small></h3>${L.length?`<div class="lbg" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${L.map(projCard).join('')}</div>`:'<p class="mu">Aucun projet enregistré dans votre Drive pour l’instant : utilisez Fichier › Enregistrer.</p>'}<div class="r"><button onclick="closeMd()">Fermer</button></div>`);$('#mb').classList.add('wide');
 const q=[...document.querySelectorAll('#mb img[data-dth]')];let run=0;const pump=()=>{while(run<3&&q.length){const i=q.shift();run++;driveThumb(i.dataset.dth).then(u=>{if(u&&i.isConnected)i.src=u}).finally(()=>{run--;pump()})}};pump()}
 catch(e){msg('Drive : '+e.message,7000)}}
async function gasOpen(id,name){closeMd();msg('Ouverture…');try{openText(await driveRead(id),name,{id,name});if(!FV)tabClick('Créer')}catch(e){msg('Ouverture impossible : '+e.message,7000)}}
function gasDel(id){modal(`<h3>Supprimer ce projet ?</h3><p class="mu">Le dossier est mis à la corbeille de votre Drive (récupérable).</p><div class="r"><button class="dg" id="gd_y">Mettre à la corbeille</button><button onclick="openDrive()">Annuler</button></div>`);$('#gd_y').onclick=async()=>{try{await withDrive(()=>dr(DAPI+'/'+id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})}));openDrive()}catch(e){closeMd();msg('Suppression impossible : '+e.message,7000)}}}
async function openByLink(id){msg('Ouverture du modèle…');try{let r;try{r=await gcall('readByLink',AUTH.tok||'',id)}catch(e){if(!/privé/i.test(e.message))throw e;r=null}
 if(r)openText(r.html,r.name,{id,name:r.name,from:'lien'});else openText(await driveRead(id),'Projet',{id,name:'Projet'});if(!FV)tabClick('Créer')}catch(e){msg('Ouverture impossible : '+e.message,8000)}}
function openDlg(){const c=(i,t,s,fn)=>`<div class="hmc" onclick="closeMd();${fn}">${ic(i,34)}<div><b>${t}</b><small>${s}</small></div></div>`;
 modal(`<h3>Ouvrir</h3><div class="hmg" style="grid-template-columns:1fr">${c('open','Depuis cet appareil','Fichier .slw.html, .json ou plan .svg','openProj()')}${gasOK()?c('drive','Mes projets (Google Drive)','Les projets que vous avez enregistrés','openDrive()'):''}${c('team','Communauté','Réalisations de la communauté','tabClick(\'Modèles partagés\')')}${c('modeles','Meubles de référence','Établi, tables, bancs… et meubles vérifiés','tabClick(\'Bibliothèque de modèles\')')}</div><div class="r"><button onclick="closeMd()">Annuler</button></div>`)}
/* application complète : un seul fichier, bibliothèques externes incluses, utilisable sans internet */
async function dlApp(){msg('Préparation du fichier hors ligne…',30000);try{let h=await fetch(location.href.split('#')[0].split('?')[0]).then(r=>r.text());
 for(const m of [...h.matchAll(/<script src="(https:[^"]+)"><\/script>/g)]){const t=await fetch(m[1]).then(r=>{if(!r.ok)throw new Error('bibliothèque introuvable ('+m[1].split('/').pop()+')');return r.text()});h=h.replace(m[0],()=>'<script>'+t.replace(/<\/script/gi,'<\\/script')+'\n</script>')}
 await save('SoLeadWorks-hors-ligne.html',h,'text/html');msg('Application complète téléchargée : ouvrez ce fichier dans un navigateur, même sans internet.',9000)}catch(e){msg('Téléchargement impossible : '+e.message,9000)}}
/* Entrée valide la fenêtre ouverte */
document.addEventListener('keydown',e=>{if(e.key!='Enter'||e.defaultPrevented||e.isComposing)return;const md=$('#md');if(!md||!md.classList.contains('on'))return;const t=e.target;if(t&&/^(BUTTON|TEXTAREA|A|SUMMARY)$/.test(t.tagName))return;if(t&&t!==document.body&&!md.contains(t))return;const b=md.querySelector('button.p');if(b&&!b.disabled){e.preventDefault();b.click()}});

/* ----- les deux bibliothèques : « Meubles de référence » et « Modèles partagés » ----- */
const LIBDATA={verified:null,community:null},THUMBC={};let LF={sort:'best',q:'',type:'',dif:'',uni:'',par:''},libWhich='ref',libLoading=false;
const fopt=(arr,v,ph)=>`<option value="">${ph}</option>`+arr.map(x=>{const[a,b]=Array.isArray(x)?x:[x,x];return`<option value="${esc(a)}"${String(a)==String(v)?' selected':''}>${esc(b)}</option>`}).join('');
const fmatch=(name,desc,f)=>{f=f||{};const q=LF.q.trim().toLowerCase();if(q&&!(name+' '+(desc||'')+' '+ftype(f)+' '+(f.desc||'')).toLowerCase().includes(q))return false;if(LF.type&&f.type!=LF.type)return false;if(LF.dif&&+f.dif!=+LF.dif)return false;if(LF.uni&&!(f.u||[]).includes(LF.uni))return false;if(LF.par&&!(f.par||[]).includes(LF.par))return false;return true};
const lfActive=()=>!!(LF.q.trim()||LF.type||LF.dif||LF.uni||LF.par);
const starsOf=m=>`<span class="stars" onclick="event.stopPropagation()" title="${m.n?m.avg+' / 5 ('+m.n+' avis)':'Pas encore noté'} : cliquez pour noter">${[1,2,3,4,5].map(i=>`<i class="${m.my?(i<=m.my?'on my':''):(i<=Math.round(m.avg||0)?'on':'')}" onclick="rateIt('${m.id}',${i})">★</i>`).join('')}<small>${m.n?(+m.avg).toFixed(1)+' ('+m.n+')':'pas noté'}</small></span>`;
const libCard=(w,m)=>`<div class="lbc" onclick="${m.k?`exWin('${m.k}')`:`openShared('${w}','${m.id}','${esc(m.name).replace(/'/g,'’')}')`}"><img ${m.k?`data-k="${m.k}"`:m.th?`src="${esc(m.th)}" loading="lazy"`:`data-th="${w}|${m.id}"`} ${m.k&&LIBC[m.k]?`src="${LIBC[m.k]}"`:''} alt=""><div><b>${esc(m.name)}</b>${m.pk?` <button class="chp" onclick="event.stopPropagation();exWin('${m.pk}')" title="Régler les dimensions, les plateaux et les assemblages avant de créer le meuble">Personnaliser…</button>`:''}<br><small>${esc(ficheLine(m.f))}</small>${m.desc?`<br><small>${esc(m.desc)}</small>`:''}${m.mine?`<br><small class="mu">Votre réalisation (publique)</small> <button class="dg" style="padding:1px 8px" onclick="event.stopPropagation();delPub('${m.id}')">Retirer</button>`:''}</div></div>`;
function libLists(){const ref=libWhich=='ref',w=ref?'verified':'community',out=[];
 if(ref){const B=Object.keys(EXN).map(k=>({k,name:EXN[k],desc:LIBD[k],f:LIBF[k]||{}})).filter(m=>fmatch(m.name,m.desc,m.f)),VA=(LIBDATA.verified||[]).map(x=>({id:x.id,name:x.name,desc:(x.fiche&&x.fiche.desc)||'',f:x.fiche||{},th:x.thumb||'',pk:EXN[x.id]?x.id:''})),V=VA.filter(m=>fmatch(m.name,m.desc,m.f)),
   /* les meubles de référence sont des fichiers complets stockés sur GitHub (ouverture immédiate) ; sans réseau, on retombe sur les meubles paramétrables intégrés */
   fich=new Set(VA.filter(m=>m.pk).map(m=>m.pk)),refs=V.filter(m=>m.pk),autres=V.filter(m=>!m.pk),Bsec=B.filter(m=>!fich.has(m.k));
  if(!lfActive())LIBCAT.forEach(([n,ks])=>{const L=refs.filter(m=>ks.includes(m.pk)).map(m=>libCard('verified',m)).concat(Bsec.filter(m=>ks.includes(m.k)).map(m=>libCard('ref',m)));if(L.length)out.push(`<h4 class="lbh">${n}</h4><div class="lbg">${L.join('')}</div>`)});
  else{const L=refs.map(m=>libCard('verified',m)).concat(Bsec.map(m=>libCard('ref',m)));if(L.length)out.push(`<h4 class="lbh">Meubles de référence</h4><div class="lbg">${L.join('')}</div>`)}
  {out.push(`<h4 class="lbh">Autres meubles vérifiés <small class="mu">(validés par l’équipe)</small></h4>`+(LIBDATA.verified==null?'<p class="mu">Chargement…</p>':autres.length?`<div class="lbg">${autres.map(m=>libCard('verified',m)).join('')}</div>`:`<p class="mu">${lfActive()?'Aucun meuble vérifié ne correspond.':'Aucun autre meuble vérifié pour l’instant.'}</p>`))}
  if(!B.length&&!V.length&&LIBDATA.verified&&lfActive())out.push('<p class="mu">Aucun meuble ne correspond à votre recherche.</p>')}
 else{const C=(LIBDATA.community||[]).map(x=>({id:x.id,name:x.name,desc:(x.fiche&&x.fiche.desc)||'',f:x.fiche||{},t:x.t,avg:x.avg||0,n:x.n||0,my:x.my||0,mine:!!x.mine,th:x.thumb||''})).filter(m=>fmatch(m.name,m.desc,m.f));if(LF.sort=='recent')C.sort((a,b)=>(b.t||0)-(a.t||0));else if(LF.sort=='name')C.sort((a,b)=>a.name.localeCompare(b.name));
  out.push(LIBDATA.community==null?'<p class="mu">Chargement…</p>':C.length?`<div class="lbg">${C.map(m=>libCard('community',m)).join('')}</div>`:`<p class="mu">${lfActive()?'Aucun meuble ne correspond à votre recherche.':'Aucune réalisation partagée pour l’instant. Soyez le premier : Fichier › Proposer à la communauté.'}</p>`)}
 return out.join('')}
function libRender(){const e=$('#lbl');if(!e)return;e.innerHTML=libLists();lazyThumbs()}
function libShow(which){libWhich=which;const L=$('#lbv'),ref=which=='ref';
 L.innerHTML=`<div class="r" style="align-items:center;gap:10px;flex-wrap:wrap"><h3 style="margin:0">${ref?'Meubles de référence':'Réalisations de la communauté'}</h3><span style="flex:1"></span><button style="flex:none" onclick="libRefresh()">Actualiser</button>${ref?'':'<button class="p" style="flex:none" onclick="shareModel()">Publier mon projet…</button>'}</div><p class="mu">${ref?'Meubles paramétrables du livre (réglez les dimensions, puis créez-les) et meubles vérifiés par l’équipe.':'Les modèles proposés par les groupes et validés avant publication. Un modèle s’ouvre comme une copie de travail : l’original n’est jamais modifié.'}</p><div class="r" style="flex-wrap:wrap;gap:8px;margin:8px 0 8px"><input id="lbq" type="search" placeholder="Rechercher…" value="${esc(LF.q)}" style="flex:1;min-width:180px;max-width:340px"><button type="button" id="lbfb" style="flex:none" aria-expanded="${(LF.type?1:0)+(LF.dif?1:0)+(LF.uni?1:0)+(LF.par?1:0)?'true':'false'}" onclick="const f=document.getElementById('lbf');f.hidden=!f.hidden;this.setAttribute('aria-expanded',String(!f.hidden))">Filtres${(LF.type?1:0)+(LF.dif?1:0)+(LF.uni?1:0)+(LF.par?1:0)?' ('+((LF.type?1:0)+(LF.dif?1:0)+(LF.uni?1:0)+(LF.par?1:0))+')':''}</button></div><div id="lbf" class="r" style="flex-wrap:wrap;gap:8px;margin:0 0 14px"${(LF.type?1:0)+(LF.dif?1:0)+(LF.uni?1:0)+(LF.par?1:0)?'':' hidden'}><select id="lbt">${fopt(FTYPES,LF.type,'Tous les types')}</select><select id="lbd">${fopt(FDIF.map((l,i)=>[i+1,(i+1)+' – '+l]),LF.dif,'Toute difficulté')}</select><select id="lbu">${fopt(FUNI,LF.uni,'Toutes les unités')}</select><select id="lbp">${fopt(FPAR,LF.par,'Jeunes ou chefs')}</select>${ref?'':`<select id="lbs"><option value="best"${LF.sort=='best'?' selected':''}>Mieux notés d’abord</option><option value="recent"${LF.sort=='recent'?' selected':''}>Plus récents</option><option value="name"${LF.sort=='name'?' selected':''}>Nom (A-Z)</option></select>`}</div><div id="lbl"></div>`;
 const bind=(id,k)=>{$('#'+id).oninput=$('#'+id).onchange=ev=>{LF[k]=ev.target.value;libRender()}};bind('lbq','q');bind('lbt','type');bind('lbd','dif');bind('lbu','uni');bind('lbp','par');if($('#lbs'))bind('lbs','sort');
 libRender();{const w=ref?'verified':'community';if(LIBDATA[w]==null)loadLib(w)}}
async function loadLib(w){try{const r=await fetch('library/index.json?'+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();LIBDATA[w]=Array.isArray(j[w])?j[w]:[]}catch(e){LIBDATA[w]=[];console.warn('Bibliothèque',e);msg('Impossible de lire la bibliothèque pour le moment (connexion ?). Les modèles intégrés restent disponibles ; réessayez avec « Actualiser ».',7000,{kind:'warn'})}if(document.body.classList.contains('lb'))libRender()}
function libRefresh(){const w=libWhich=='ref'?'verified':'community';LIBDATA[w]=null;for(const k in THUMBC)if(k.indexOf(w+'|')==0)delete THUMBC[k];libRender();loadLib(w)}
/* vignettes : les meubles intégrés ont une image pré-calculée ; les autres sont chargées une à une, à la demande */
let thQ=0;
function lazyThumbs(){const imgs=[...document.querySelectorAll('#lbl img:not([src])')];
 imgs.filter(i=>i.dataset.k).forEach(i=>{const k=i.dataset.k;if(!(k in LIBC))LIBC[k]=libUrl(k);if(LIBC[k]){/* vignette stockée sur GitHub ; si elle manque, l'application la dessine elle-même */i.onerror=()=>{i.onerror=null;try{LIBC[k]=null;i.src=libThumb(k)}catch(e){}};i.src=LIBC[k]}});
 const T=imgs.filter(i=>i.dataset.th&&!i.getAttribute('src'));T.forEach(i=>{const k=i.dataset.th;if(THUMBC[k])i.src=THUMBC[k]});
 const todo=T.filter(i=>!i.getAttribute('src'));const pump=()=>{while(thQ<3&&todo.length){const i=todo.shift(),k=i.dataset.th,[w,id]=k.split('|');if(!i.isConnected)continue;thQ++;Promise.resolve('').then(u=>{if(u){THUMBC[k]=u;if(i.isConnected)i.src=u}}).catch(()=>{}).finally(()=>{thQ--;pump()})}};pump();
 const miss=imgs.filter(i=>i.dataset.k&&LIBC[i.dataset.k]===null);(function nx(){const i=miss.shift();if(!i||!document.body.classList.contains('lb'))return;try{i.src=libThumb(i.dataset.k)}catch(e){}setTimeout(nx,40)})()}
async function openShared(w,id,name){msg('Ouverture…');try{const it=(LIBDATA[w]||[]).find(x=>x.id==id),t=it&&it.html?await fetch(it.html).then(r=>{if(!r.ok)throw new Error('Modèle introuvable.');return r.text()}):await gcall('readLibraryItem',w,id);openText(t,name,{id,name,from:w});if(!FV){tabClick('Créer');if(modeleDe())msg('Modèle ouvert. Pour changer ses dimensions, ses plateaux ou ses assemblages : Construire › Personnaliser le meuble.',9000,{kind:'info'})}}catch(e){msg('Ouverture impossible : '+e.message,7000)}}
/* notes et retrait */
function rateIt(id,n){needAuth(async()=>{try{const r=await gcall('rateModel',AUTH.tok,id,n),it=(LIBDATA.community||[]).find(x=>x.id==id);if(it){it.avg=r.avg;it.n=r.n;it.my=r.my}if(document.body.classList.contains('lb'))libRender();msg('Merci pour votre note.')}catch(e){msg(e.message,6000)}})}
function delPub(id){modal(`<h3>Retirer cette réalisation ?</h3><p class="mu">Il disparaît de la bibliothèque publique (son historique reste dans le dépôt).</p><div class="r"><button class="dg" id="dp_y">Retirer</button><button onclick="closeMd()">Annuler</button></div>`);$('#dp_y').onclick=async()=>{try{await gcall('deleteModel',AUTH.tok,id);closeMd();libRefresh();msg('Réalisation retirée.')}catch(e){closeMd();msg(e.message,7000)}}}
function libTabBtn(){const t=viewTab=='Bibliothèque de modèles'?'Meubles de référence':viewTab=='Modèles partagés'?'Réalisations partagées':'';return t?`<button class="p" onclick="tabClick('${viewTab}')">${t}<span class="px" title="Fermer" onclick="event.stopPropagation();tabClick('Créer')">✕</span></button>`:''}
try{if(objs.length){CLOUD.id=localStorage.getItem(KEY+'.drive')||'';if(H[Hi])H[Hi].s.cl=nuage()}}catch(e){}
cloudInit();
if('serviceWorker' in navigator&&location.protocol=='https:'&&!inGas())navigator.serviceWorker.register('sw.js').catch(()=>{});
