/* =====================  Interface : en-tête, rail, barre d'outils, accueil, notifications, pannes  =====================
   Tout ce que la personne voit autour de la vue 3D est ici. Le moteur (app.js) ne touche plus au décor :
   il appelle seulement buildRibbon() (tout redessiner), msg()/notify() (informer) et tabClick() (changer d'espace). */
const ICX={
 bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 cube:'<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500"/>',
 home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4-6.500 8-6.500s7 2 8 6.500"/>',
 kbd:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
 save:'<path d="M5 3h11l3 3v15H5zM8 3v6h7V3M8 21v-7h8v7"/>',check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>'};
/* Icônes redessinées lors de l'audit de cohérence : chacune représente ce que dit son libellé (une icône = un sens). */
const ICFIX={
 team:'<circle cx="12" cy="8" r="3"/><path d="M6.500 20c0-3.300 2.500-5.500 5.500-5.500s5.500 2.200 5.500 5.500"/><circle cx="5.500" cy="9.500" r="2"/><path d="M1.500 18c0-2.300 1.600-4 4-4"/><circle cx="18.500" cy="9.500" r="2"/><path d="M22.500 18c0-2.300-1.600-4-4-4"/>',
 publish:'<path d="M12 16V4M7.500 8.500L12 4l4.500 4.500M4 15v4.500h16V15"/>',
 modeles:'<path d="M4 4h16v16H4zM4 9h16M10 9v11"/>',
 logout:'<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
 resize:'<path d="M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3"/>',
 iso:'<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500"/>',
 front:'<path d="M4 9h12v11H4z" fill="currentColor" fill-opacity=".3"/><path d="M4 9l4-4h12v11l-4 4M16 9l4-4"/>',
 top:'<path d="M4 9l4-4h12l-4 4z" fill="currentColor" fill-opacity=".3"/><path d="M4 9h12v11H4zM16 9l4-4v11l-4 4"/>',
 right:'<path d="M16 9l4-4v11l-4 4z" fill="currentColor" fill-opacity=".3"/><path d="M4 9l4-4h12M4 9h12v11H4zM16 9l4-4"/>',
 ortho:'<path d="M7 7h10v10H7zM2 9.500h5M2 12h5M2 14.500h5M17 9.500h5M17 12h5M17 14.500h5"/>',
 ghost:'<path d="M5 5h10v10H5z"/><path d="M9 9h10v10H9z" stroke-dasharray="2.500 2"/>',
 split:'<circle cx="12" cy="12" r="8"/><path d="M9.300 5.200v13.600M14.700 5.200v13.600"/>',
 coupe:'<path d="M3 8h6v8H3zM15 8h6v8h-6z"/><path d="M12 4v16" stroke-dasharray="2.500 2.500"/>',
 lash:'<path d="M4 20L20 4M4 4l16 16"/><circle cx="12" cy="12" r="3.400" stroke-width="2.400"/>',
 cheville:'<path d="M8 4h8v5H8zM10 9v11M14 9v11"/>',
 dof:'<path d="M12 3l9 16H3zM12 9v4.500M12 16.500h.01"/>',
 lib:'<path d="M20 12a8 8 0 1 1-2.400-5.700M20 4v4.500h-4.500"/>',
 play:'<path d="M7 4.500v15l12-7.500z"/>',
 stepr:'<path d="M20 12a8 8 0 1 1-2.500-5.800M20 4v4.500h-4.500M12 8v4l2.500 2"/>',
 table:'<path d="M3 9h18M6 9v11M18 9v11M3 6h18"/>',
 prepa:'<path d="M3 12h18M6 12v8M18 12v8M8 9h4M15 9h2.500"/>',
 cuisine:'<path d="M3 8h18M5 8v12M19 8v12M5 15h14"/>',
 etagere:'<path d="M5 3v18M19 3v18M5 8h14M5 14h14M5 20h14M8 8V5.500h3V8M13 14v-2.500h4V14"/>',
 vaisselier:'<path d="M5 3h14v12H5zM12 3v12M5 15v6M19 15v6M9.500 9h.01M14.500 9h.01"/>',
 feu:'<path d="M12 3c3 3 4 5 4 7.500a4 4 0 0 1-8 0c0-1.500.8-2.500 1.700-3.500M4 20l16-3M4 17l16 3"/>',
 tfeu:'<path d="M3 13h18M6 13v7M18 13v7M12 3c2 2 2.700 3.300 2.700 5a2.700 2.700 0 0 1-5.400 0c0-1 .5-1.700 1.100-2.400"/>',
 outgrp:'<path d="M4 4h9v9H4zM13 13l7 7M20 14v6h-6"/>',
 cote:'<path d="M5 19L17 7M5 19l1-4M5 19l4-1M17 7l-1 4M17 7l-4 1"/><path d="M19 3v4M17 5h4"/>',
 csv:'<path d="M4 4h16v16H4zM4 9h16M4 14h16M10 4v16"/>'
};
function uiIcons(){if(!IC.bell){Object.assign(IC,ICX,ICFIX);delete IC.ai}}

/* ---------- notifications : cartes qui s'empilent, puis rangées dans la cloche ---------- */
const JOURNAL=[];let jNew=0;
function notify(txt,ms=3200,o={}){
 txt=String(txt==null?'':txt);if(!txt)return;
 const kind=o.kind||(/^(Oups|Impossible|Erreur|Échec)|impossible\b|introuvable|n’a pas pu/i.test(txt)?'bad':/^(Connecté|Enregistré|Copié|Créé|Projet enregistré|Réalisation publiée|Déconnecté)/.test(txt)?'ok':'info');
 JOURNAL.unshift({t:Date.now(),txt,kind});if(JOURNAL.length>40)JOURNAL.pop();jNew++;bellSync();
 /* Les simples indications (« cliquez… », « ajouté ») vont dans une petite bulle discrète ; seuls les succès, avertissements et erreurs ouvrent une carte. */
 if(kind=='info'&&!o.action&&!o.sticky){say(txt,ms);return}
 const box=document.getElementById('toasts');if(!box)return;
 box.innerHTML='';
 const d=document.createElement('div');d.className='toast '+kind;d.setAttribute('role',kind=='bad'?'alert':'status');
 const s=document.createElement('span');s.textContent=txt;d.appendChild(s);
 if(o.action){const b=document.createElement('button');b.textContent=o.action.label;b.onclick=()=>{d.remove();o.action.fn()};d.appendChild(b)}
 const x=document.createElement('button');x.className='x';x.setAttribute('aria-label','Fermer');x.textContent='×';x.onclick=()=>d.remove();d.appendChild(x);
 box.appendChild(d);
 const dur=o.sticky?0:kind=='bad'?Math.max(ms,7000):kind=='ok'?Math.min(ms,2600):Math.max(ms,4500);
 if(dur)setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),220)},dur);
 return d}
let sayT=0;
function say(txt,ms){const e=document.getElementById('say');if(!e)return;e.textContent=txt;e.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>e.classList.remove('on'),Math.max(3200,Math.min(9000,txt.length*60,ms>3200?ms:0)||3200))}
function bellSync(){const b=document.getElementById('bell');if(!b)return;const i=b.querySelector('i');if(i){i.hidden=!jNew;i.textContent=jNew>9?'9+':jNew}}
function bellMenu(el){jNew=0;bellSync();const hh=d=>new Date(d).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 menuAt(el,[{hd:'Messages récents'}].concat(JOURNAL.length?JOURNAL.slice(0,12).map(j=>({l:hh(j.t)+'  '+j.txt.slice(0,70),fn:()=>{}})):[{l:'Aucun message pour le moment',dis:1}]))}

/* ---------- pannes : ce qui casse ne doit jamais emporter le travail ---------- */
let lastErr='',lastErrT=0;
function report(e,ctx){
 const m=String(e&&e.message||e||'erreur').slice(0,200);if(/ResizeObserver loop|Script error\.?$/.test(m))return;
 console.error('CathIA',ctx||'',e);const t=Date.now();if(m===lastErr&&t-lastErrT<4000)return;lastErr=m;lastErrT=t;
 if(!__boot.ok)return;
 notify('Oups : '+m+'. Votre travail est conservé ; si cela recommence, rechargez la page.',8000,{kind:'bad'})}
addEventListener('error',e=>{if(e.target&&e.target!==window)return;report(e.error||e.message,'error')});
addEventListener('unhandledrejection',e=>report(e.reason,'promesse'));

/* ---------- espaces de travail (rail) ---------- */
const SPACES={'Accueil':'Accueil','Mise en plan':'Plan','Nomenclature':'Nomenclature','Bibliothèque de modèles':'Meubles de référence','Modèles partagés':'Réalisations de la communauté','Esquisse':'Esquisse'};
/* Atelier : on choisit l'espace de travail (modèle 3D, mise en plan, esquisse, nomenclature) comme dans SolidWorks ou FreeCAD, au lieu de deux boutons séparés */
const ATELIERS=[['Créer','cube','Modèle 3D','Dessiner, assembler et façonner les pièces',()=>tabClick(MODEL_TABS.includes(viewTab)?viewTab:'Créer')],['Mise en plan','plan','Mise en plan','Plans cotés et feuilles à imprimer',()=>gotoPage(pages.some(p=>p.views.length)?Math.max(0,curPage):0)],['Esquisse','cube','Esquisse','Dessin 2D contraint (mode expert)',()=>tabClick('Esquisse'),1],['Nomenclature','nom','Nomenclature','Liste des pièces (mode expert)',()=>tabClick('Nomenclature'),1]];
function atelierCur(){return viewTab=='Mise en plan'?'Mise en plan':viewTab=='Esquisse'?'Esquisse':viewTab=='Nomenclature'?'Nomenclature':MODEL_TABS.includes(viewTab)?'Créer':(window._atelier||'Créer')}
function atelierBtn(on){const c=atelierCur();window._atelier=c;const A=ATELIERS.find(x=>x[0]==c)||ATELIERS[0],isOn=on||viewTab=='Mise en plan'||viewTab=='Nomenclature';return`<button class="${isOn?'on':''} atl" onclick="atelierMenu(this)" title="Atelier actuel : ${esc(A[2])}. Cliquez pour en changer" aria-haspopup="menu"${isOn?' aria-current="page"':''}>${ic(A[1],24)}<span>${esc(A[2])} ▾</span></button>`}
function atelierPill(){const c=atelierCur();window._atelier=c;const A=ATELIERS.find(x=>x[0]==c)||ATELIERS[0];return`<button class="t atl" onclick="atelierMenu(this)" title="Atelier actuel : ${esc(A[2])}. Cliquez pour changer d’atelier (modèle 3D, mise en plan…)" aria-haspopup="menu"><span class="ai">${ic(A[1],18)}</span><span>${esc(A[2])}</span><i aria-hidden="true">▾</i></button>`}
function atelierMenu(el){menuAt(el,[{hd:'Changer d’atelier'}].concat(ATELIERS.filter(a=>!a[5]||expert).map(a=>({l:(atelierCur()==a[0]?'✓ ':'')+a[2]+' : '+a[3],ic:a[1],fn:a[4]}))))}
function vbarBuild(){uiIcons();const e=document.getElementById('rail');if(!e||typeof pages=='undefined')return;ensurePages();if(pages.some(p=>p.views.length))planOn=true;
 const mdl=MODEL_TABS.includes(viewTab)||viewTab=='Esquisse',lib=viewTab=='Bibliothèque de modèles',com=viewTab=='Modèles partagés';
 const b=(on,i,l,fn,t)=>`<button class="${on?'on':''}" onclick="${fn}" title="${esc(t||l)}"${on?' aria-current="page"':''}>${ic(i,24)}<span>${l}</span></button>`;
 e.innerHTML=b(viewTab=='Accueil','home','Accueil',"tabClick('Accueil')",'Accueil : nouveau projet, reprendre, ouvrir')
  +b(lib,'modeles','Meubles',"tabClick('Bibliothèque de modèles')",'Meubles de référence : établi, bancs, tables…')
  +b(com,'team','Communauté',"tabClick('Modèles partagés')",'Réalisations publiées par d’autres groupes')
  +'<span class="sp"></span>'+b(false,'help','Aide','help()','Comment ça marche ?');
 const pg=document.getElementById('pgbar');
 if(pg){const mon=MODEL_TABS.includes(viewTab)||viewTab=='Esquisse',pgs=planOn?pages.map((p,i)=>`<button role="tab" class="${viewTab=='Mise en plan'&&i==curPage?'on':''}" aria-selected="${viewTab=='Mise en plan'&&i==curPage}" onclick="gotoPage(${i})" ondblclick="renamePage(${i})" title="Mise en plan « ${esc(p.name)} » (double-clic : renommer)">${ic('plan',15)}${esc(p.name)}<span class="px" title="Fermer cette page" onclick="event.stopPropagation();closePlanPage(${i})">✕</span></button>`).join('')+'<button onclick="gotoPage(-1)" title="Nouvelle page de mise en plan">＋ Page</button>':'<button onclick="gotoPage(0)" title="Créer une mise en plan à partir du modèle 3D">＋ Mise en plan</button>';
  pg.innerHTML=`<button role="tab" class="${mon?'on':''}" aria-selected="${mon}" onclick="tabClick(MODEL_TABS.includes(viewTab)||viewTab=='Esquisse'?viewTab:'Créer')" title="Modèle 3D">${ic('cube',15)}Modèle 3D</button>`+pgs}}

/* ---------- en-tête : menus ---------- */
const ck=(on,l)=>(on?'✓  ':'      ')+l;




function shortcutsDlg(){modal(`<h3>Raccourcis clavier</h3><table class="bom"><tbody>${[['Ctrl + Z / Ctrl + Y','Annuler / rétablir'],['Mise en plan : Maj + clic','Sélectionner plusieurs éléments'],['Mise en plan : Ctrl + G / Ctrl + Maj + G','Grouper (relier) / dissocier'],['Ctrl + S','Enregistrer'],['Ctrl + D','Dupliquer la sélection'],['Ctrl + A','Tout sélectionner'],['Ctrl + G / Ctrl + Maj + G','Grouper / dégrouper'],['Suppr','Supprimer la sélection'],['F2','Renommer la pièce'],['Ctrl + clic','Ajouter ou retirer une pièce de la sélection'],['Maj + clic','Sélectionner une plage dans l’arborescence'],['Clic droit (appui long sur téléphone)','Menu de la pièce'],['Échap','Annuler l’action en cours'],['Molette, ↑ ↓ dans un champ','Régler une valeur (Maj ×10, Alt ×0,1)']].map(([k,v])=>`<tr><td class="n">${k}</td><td>${v}</td></tr>`).join('')}</tbody></table><div class="r"><button class="p" onclick="closeMd()">Fermer</button></div>`)}
function aboutDlg(){modal(`<h3>SoLeadWorks</h3><p>Conception 3D de mobilier et d’installations de froissartage, avec plans cotés et liste du bois à couper.</p><p class="mu">Version ${CORE.version} · une application de la Fédération des Scouts et Guides Gay-Bleu (FSGGB).<br>Les projets restent dans ce navigateur, ou dans votre propre Drive si vous les y enregistrez.</p><div class="r"><button class="p" onclick="closeMd()">Fermer</button></div>`)}
function exportDlg(){modal(`<h3>Exporter</h3><div class="bsx"><div class="bsl">${[['m3d','Image du modèle 3D (PNG)'],['m3p','Modèle 3D (PDF)'],['plan','Plan (PDF, toutes les pages)'],['pnp','Plan (PNG)'],['svg','Plan (SVG)'],['csv','Liste de matériel (CSV)']].map(([x,l])=>`<button onclick="bsPrev('${x}')">${l}</button>`).join('')}</div><div class="bsp" id="bsp"><p class="mu">Choisissez un format : l’aperçu s’affiche ici, tel qu’il sera exporté.</p></div></div><div class="r" style="margin-top:12px"><button onclick="closeMd()">Fermer</button></div>`);$('#mb').classList.add('wide')}
function accountMenu(el){const L=driveTok()||AUTH.email?[{hd:AUTH.email||'Connecté à Google'},{l:'Mes projets (Drive)',ic:'drive',fn:()=>openDrive()},{l:'Se déconnecter',ic:'logout',fn:()=>authOut()}]:[{hd:'Google Drive'},{l:'Se connecter avec Google',ic:'user',fn:()=>authDlg(()=>openDrive())}];menuAt(el,L)}

/* ---------- en-tête : barre de droite et titre ---------- */
function hdrBuild(){
 uiIcons();
 const hr=document.getElementById('hr');if(!hr)return;
 const bt=(i,t,fn,dis,cls)=>`<button${cls?` class="${cls}"`:''} onclick="${fn}" title="${esc(t)}" aria-label="${esc(t)}"${dis?' disabled':''}>${ic(i,18)}</button>`;
 hr.innerHTML=`<span id="saved" class="hide-s" style="font-size:12px;color:#aeb4e8;margin-right:6px"></span>`
  +bt('undo','Annuler (Ctrl+Z)','undo()',!(Hi>0))+bt('redo','Rétablir (Ctrl+Y)','redo()',!(Hi<H.length-1))+bt('hist','Historique : revenir à une étape','histMenu(event)',!(H.length>1),'hide-s')
  +'<span class="sep hide-s"></span>'
  +`<button id="bell" onclick="bellMenu(this)" title="Messages récents" aria-label="Messages récents">${ic('bell',18)}<i hidden></i></button>`
  +`<button class="${expert?'on':''} hide-s" onclick="toggleExpert()" title="${expert?'Mode expert actif : cliquez pour revenir au mode simple':'Mode simple : cliquez pour afficher les outils avancés (esquisse, formes, nomenclature)'}">${ic(expert?'expert':'expert0',18)}<span style="margin-left:6px">${expert?'Expert':'Simple'}</span></button>`
  +bt('gear','Réglages','settingsDlg()',false,'hide-s')
  +(gasOK()?(avatarHtml()||`<button onclick="accountMenu(this)" title="${AUTH.tok?esc(AUTH.email||'Compte'):'Se connecter'}" aria-label="Compte">${ic('user',18)}</button>`):'')
;
 const a=hr.querySelector('#avatar');if(a)a.onclick=function(){accountMenu(this)};
 bellSync();savedMark(true)}
let savedAt=0;
function savedMark(keep){if(!keep)savedAt=Date.now();const e=document.getElementById('saved');if(e&&savedAt&&typeof objs!='undefined'&&objs.length)e.textContent='Enregistré automatiquement à '+new Date(savedAt).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}
(function(){const t=document.getElementById('ptitle');if(!t)return;
 t.addEventListener('input',()=>{meta.titre=t.value;touch()});t.addEventListener('keydown',e=>{if(e.key=='Enter')t.blur()});t.addEventListener('blur',()=>{if(!t.value.trim()){meta.titre='Mon installation';t.value=meta.titre;touch()}})})();

/* ---------- barre d'outils (ancien « ruban ») ---------- */
function buildRibbon(){
 uiIcons();
 setTimeout(()=>{viewPanel();vbarBuild();projLbl();hdrBuild();const t=document.getElementById('ptitle');if(t&&document.activeElement!==t&&t.value!==meta.titre)t.value=meta.titre||''});
 const M=document.body.classList,cm=M.contains('dm')?tool:M.contains('sk')?sk.tool:'';
 if(!expert&&EXPERT_ONLY.includes(curTab))curTab=EXPERT_ONLY.includes(viewTab)?(viewTab='Créer'):curTab;
 if(!expert&&EXPERT_ONLY.includes(curTab))curTab='Créer';
 const act=(i,k)=>(k=='snap'&&snapOn)||(k=='lune'&&NUIT())||(k=='hid'&&SHID())||(k=='axe'&&SAX())||(k=='dm3'&&showDims)||(k=='ortho'&&cam===camO)||(k=='ghost'&&ghost)||(k=='grid'&&gr.visible)||(k=='expert'&&expert)||(k=='nom'&&nom.show)||(k&&k==cm&&!['snap','hid','axe','dm3','ortho','ghost','grid','expert','nom'].includes(k));
 const inModel=MODEL_TABS.includes(viewTab)||viewTab=='Esquisse',own=!inModel&&!['Accueil','Bibliothèque de modèles','Modèles partagés'].includes(viewTab)&&TABS[viewTab]?[viewTab]:[];
 const tabs=['Fichier'].concat(inModel?['Créer'].concat(expert?['Formes','Esquisse']:[]).concat(['Contrôle','Affichage']):own,['Aide']);
 const key=tabs.includes(curTab)?curTab:tabs.includes(viewTab)?viewTab:'';document.getElementById('rb').classList.toggle('np',!key);
 document.getElementById('tabs').innerHTML=atelierPill()+tabs.map(t=>`<button class="t ${t==key?'on':''}${t=='Fichier'?' f':''}" role="tab" aria-selected="${t==key}" onclick="tabClick('${t}')">${esc(TNAME[t]||SPACES[t]||t)}</button>`).join('');
 document.getElementById('rp').innerHTML=!key?'':TABS[key].filter(([g])=>expert||!g.startsWith('*')).map(([g,bs])=>`<div class="gp"><div class="gb">${bs.filter(b=>(expert||!['hid','axe','nom'].includes(b[3]))&&(b[3]!='cloud'||gasOK())).map(([i,l0,f,k,sp])=>{const l=typeof l0=='function'?l0():l0;const w=why(f),main=`<button class="rbt${act(i,k)?' act':''}${w?' dis':''}" onclick="${w?`msg(${esc(JSON.stringify(w))},5000)`:f}" title="${esc(l+(w?' — indisponible : '+w:''))}">${ic(i,28)}<span>${esc(l)}</span></button>`;return sp?`<span class="sb">${main}<button class="chv" title="Choisir le type" onclick="menuAt(this,SPLIT['${sp}'])">▾</button></span>`:main}).join('')}</div><div class="gl">${g.replace('*','')}</div></div>`).join('')}

/* ---------- accueil ---------- */
function homeShow(){uiIcons();const L=document.getElementById('hmv');if(!L)return;
 let saved=null;try{const st=JSON.parse(localStorage.getItem(KEY));if(st&&st.objs&&st.objs.length)saved=st}catch(e){}
 const d=saved&&saved.date?new Date(saved.date).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'}):'';
 const card=(i,t,s,fn,cls)=>`<button class="hmc ${cls||''}" onclick="${fn}">${ic(i,34)}<span><b>${t}</b><small>${s}</small></span></button>`;
 const HERO=[['library/hero/table.png','Table à pieds en X en perches, plateau clayonné : un des meubles de référence'],['library/hero/cuisine.png','Table de prépa avec étagère : un des meubles de référence'],['library/hero/prepa.png','Table de prépa à filet : un des meubles de référence'],['library/hero/bancdos.png','Banc à dossier : un des meubles de référence'],['library/hero/etagere.png','Étagère à filets : un des meubles de référence'],['library/hero/fauteuil.png','Fauteuil carré : un des meubles de référence'],['library/hero/vaisselier.png','Vaisselier : un des meubles de référence'],['library/hero/banc.png','Banc court : un des meubles de référence'],['library/hero/etabli.png','Établi de camp à pédale : un des meubles de référence']],heroI=(window._heroI=((window._heroI==null?Math.floor(Math.random()*HERO.length):window._heroI+1)));window._HERO=HERO;window._heroLast=Date.now();
 const HOME=`<div class="home"><section class="hero"><div><h1>Concevez vos installations de froissartage</h1><p>Dessinez des traverses, assemblez-les en tenons et mi-bois, puis sortez le plan coté et la liste du bois à couper.</p><div class="cta">${saved?`<button class="p" onclick="tabClick('Créer');fit()">Reprendre « ${esc((saved.meta&&saved.meta.titre)||'Mon installation')} »</button><button onclick="objs.length?newProj():tabClick('Créer')">Nouveau modèle</button>`:`<button class="p" onclick="objs.length?newProj():tabClick('Créer')">Nouveau modèle 3D</button>`}<button onclick="tabClick('Bibliothèque de modèles')">Partir d’un meuble de référence</button></div></div><div class="stage3d"><img id="heroImg" src="${HERO[heroI%HERO.length][0]}" width="960" height="720" alt="${HERO[heroI%HERO.length][1]}" decoding="async"><button type="button" class="hnav hp" aria-label="Meuble précédent" onclick="heroGo(-1)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="hnav hn" aria-label="Meuble suivant" onclick="heroGo(1)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button><div class="hdots" role="tablist" aria-label="Choisir un meuble">${HERO.map((h,i)=>`<button type="button" role="tab" aria-selected="${i==heroI%HERO.length}" aria-label="Meuble ${i+1} sur ${HERO.length}" class="${i==heroI%HERO.length?'on':''}" onclick="heroGo(0,${i})"></button>`).join('')}</div></div></section>
 <h2>Commencer</h2><div class="hmg">${saved?card('hist','Reprendre le projet en cours',`${saved.objs.length} pièces · enregistré le ${d}`,"tabClick('Créer');fit()",'last'):''}${card('cube','Nouveau modèle 3D','Partir d’une traverse, assembler, façonner',"objs.length?newProj():tabClick('Créer')")}${card('modeles','Partir d’un meuble de référence','Établi, bancs, tables, étagères… à régler',"tabClick('Bibliothèque de modèles')")}${card('plan','Plan',pages.some(p=>p.views.length)?'Reprendre le plan coté':'Projections cotées et feuilles à imprimer',"gotoPage(pages.some(p=>p.views.length)?Math.max(0,curPage):0)")}</div>
 <h2>Ouvrir</h2><div class="hmg">${card('open','Un fichier de cet appareil','.slw.html, .json ou plan .svg','openProj()')}${gasOK()?card('drive','Mes projets (Drive)',AUTH.tok?'Connecté : '+esc(AUTH.email||''):'Vos projets, dans votre propre Drive','openDrive()'):''}${card('team','Réalisations de la communauté','Tente, table, mât… publiés par d’autres groupes',"tabClick('Modèles partagés')")}</div>
 <h2>Comment ça marche</h2><ol class="steps"><li><b>Poser des traverses</b>Ajoutez un bois rond, réglez son diamètre et sa longueur.</li><li><b>Les placer</b>Flèches droites pour déplacer, flèches courbes pour tourner.</li><li><b>Assembler</b>Tenon, mi-bois, queue d’aronde ou chevilles : l’aperçu 3D montre la coupe.</li><li><b>Sortir le plan</b>Mise en plan cotée, liste du matériel, montage pas à pas.</li></ol>
 <p class="foot"><a href="#" onclick="help();return false">Aide complète</a> · <a href="#" onclick="shortcutsDlg();return false">Raccourcis clavier</a></p></div>`;
 const sec=window._bs||'accueil',NAV=[['accueil','home','Accueil'],['nouveau','cube','Nouveau'],['ouvrir','open','Ouvrir'],['enregistrer','save','Enregistrer'],['exporter','pdf','Exporter et imprimer'],['partager','team','Partager'],['compte','user','Compte']];
 L.innerHTML=`<div class="bs"><nav class="bsn" aria-label="Fichier">${NAV.map(([k,i,t])=>`<button class="${k==sec?'on':''}" onclick="bsGo('${k}')">${ic(i,20)}<span>${t}</span></button>`).join('')}</nav><div class="bsp">${sec=='accueil'?HOME:bsPanel(sec,saved,d,card)}</div></div>`;
}
function bsGo(k){window._bs=k;homeShow()}
/* Fichier, comme dans Word : Accueil, Nouveau, Ouvrir, Enregistrer… avec, à chaque fois, ce qui se passe vraiment */
function bsPanel(sec,saved,d,card){const t=esc(meta.titre||'Mon installation'),n=objs.length,tok=typeof driveTok=='function'&&driveTok(),em=esc((AUTH&&AUTH.email)||'');
 const h=(x,sub)=>`<h2 class="bsh">${x}</h2>${sub?`<p class="bss">${sub}</p>`:''}`,box=x=>`<div class="bsb">${x}</div>`;
 if(sec=='nouveau')return h('Nouveau','Commencez de zéro ou partez d’un meuble déjà dessiné, que vous réglez ensuite.')+`<div class="hmg">${card('cube','Modèle vide','Partir d’une traverse, assembler, façonner',"objs.length?newProj():tabClick('Créer')")}${card('modeles','Partir d’un meuble de référence','Établi, tables, étagères… : on règle les dimensions, les plateaux, les filets',"tabClick('Bibliothèque de modèles')")}${card('team','Réalisation de la communauté','Réalisations publiées par d’autres groupes',"tabClick('Modèles partagés')")}</div>`;
 if(sec=='ouvrir')return h('Ouvrir','Où se trouvent vos projets ?')+box(`<h3>${ic('hist',20)} Dans ce navigateur : le projet en cours</h3><p>${saved?`« ${esc((saved.meta&&saved.meta.titre)||'Mon installation')} » est enregistré <b>automatiquement</b> dans ce navigateur, sur cet appareil (${d}). Il est là au prochain lancement, tant que vous n’effacez pas les données du site.`:'Rien n’est encore enregistré dans ce navigateur. Dès que vous dessinez, le projet y est gardé automatiquement.'}</p>${saved?`<button class="p" onclick="tabClick('Créer');fit()">Reprendre ce projet</button>`:''}`)
  +box(`<h3>${ic('open',20)} Un fichier de cet appareil</h3><p>Fichiers <b>.slw.html</b> (modèle complet, s’ouvre aussi dans un navigateur), <b>.json</b> ou plan <b>.svg</b>, enregistrés dans votre dossier « Téléchargements » ou ailleurs.</p><button onclick="openProj()">Choisir un fichier…</button>`)
  +(gasOK()?box(`<h3>${ic('drive',20)} Mes projets dans Google Drive</h3><p>${tok?`Connecté${em?' en tant que <b>'+em+'</b>':''}. Vos projets sont dans le dossier <b>CathIA</b> de votre Drive.`:'Connectez-vous avec votre compte pour retrouver vos projets enregistrés dans Drive.'}</p><button onclick="openDrive()">${tok?'Afficher mes projets':'Se connecter et afficher mes projets'}</button>`):'');
 if(sec=='enregistrer')return h('Enregistrer',n?`Projet : <b>« ${t} »</b>, ${n} pièces.`:'Rien à enregistrer pour l’instant : dessinez d’abord un modèle.')+box(`<h3>${ic('hist',20)} Enregistrement automatique</h3><p>Chaque modification est gardée <b>toute seule dans ce navigateur</b> (sur cet appareil seulement). Ce n’est pas une sauvegarde : si vous changez d’appareil ou effacez les données du site, il faut avoir enregistré un fichier.</p>`)
  +box(`<h3>${ic('save',20)} Un fichier sur cet appareil</h3><p>Télécharge « ${t}.slw.html » : un seul fichier, qui contient le modèle et peut s’ouvrir partout. Vous le retrouvez dans « Téléchargements ».</p><button class="p" onclick="saveProj()"${n?'':' disabled'}>Enregistrer le fichier</button> <button onclick="saveJSON()"${n?'':' disabled'}>Format .json</button>`)
  +(gasOK()?box(`<h3>${ic('drive',20)} Dans mon Google Drive</h3><p>${tok?`Envoyé dans le dossier <b>CathIA</b> de votre Drive${em?' ('+em+')':''}. Ce n’est <b>pas automatique</b> : cliquez à chaque fois que vous voulez mettre à jour la copie du Drive.`:'Il faut d’abord vous connecter. L’envoi n’est pas automatique : il se fait quand vous cliquez.'}</p><button onclick="saveCloud()"${n?'':' disabled'}>${tok?'Enregistrer dans Drive':'Se connecter et enregistrer'}</button>`):'');
 if(sec=='exporter')return h('Exporter et imprimer','Images, plans et listes de bois.')+`<div class="hmg">${card('pdf','Exporter…','Image PNG, plan PDF ou SVG, liste de matériel',"exportDlg()")}${card('print','Imprimer le plan','Toutes les pages de la mise en plan',"printAll()")}</div>`;
 if(sec=='partager')return h('Partager avec la communauté',n?`Vous allez proposer le modèle 3D actuellement ouvert : <b>« ${t} »</b> (${n} pièces).`:'Ouvrez ou dessinez d’abord le modèle 3D à proposer.')+box(`<h3>${ic('team',20)} Comment ça se passe</h3><ol><li>Vous remplissez une fiche (nom, description, difficulté…).</li><li>Deux fichiers sont téléchargés : le modèle et sa fiche.</li><li>Vous les déposez sur GitHub : l’équipe les relit puis les publie dans « Communauté ».</li></ol><p>Rien n’est envoyé sans votre action. Seul le modèle 3D ouvert est concerné, pas vos autres projets.</p><button class="p" onclick="saveCloud(true)"${n?'':' disabled'}>Proposer « ${t} »</button>`);
 if(sec=='compte')return h('Compte',tok?`Connecté${em?' : <b>'+em+'</b>':''}.`:em?'Votre session Google ('+em+') a expiré : reconnectez-vous.':'Vous n’êtes pas connecté.')+box(`<p>${tok?'Votre compte donne accès à vos projets Drive et à la publication.':'Utilisez votre compte intranet FSGGB ou Google. Sans compte, tout fonctionne : le projet reste dans ce navigateur et vous pouvez enregistrer des fichiers.'}</p>${tok?`<button onclick="authOut()">Se déconnecter</button>`:`<button class="p" onclick="authDlg(()=>homeShow())">Se connecter</button>`}`);
 return''}
/* l'image d'accueil change toutes les 8 s (meubles de référence) */
/* galerie de l'accueil : flèches, pastilles et défilement automatique partagent la même fonction */
window.heroGo=(d,to)=>{const im=document.getElementById('heroImg'),H=window._HERO;if(!im||!H)return;const n=H.length,i=to!=null?to:(((window._heroI||0)+d)%n+n)%n;window._heroI=i;window._heroLast=Date.now();
 im.style.opacity=0;setTimeout(()=>{im.src=H[i][0];im.alt=H[i][1];im.style.opacity=1},220);
 document.querySelectorAll('.hdots button').forEach((b,k)=>{b.classList.toggle('on',k==i);b.setAttribute('aria-selected',k==i)})};
setInterval(()=>{if(document.hidden||!document.getElementById('heroImg'))return;if(Date.now()-(window._heroLast||0)>=24000)heroGo(1)},3000);
