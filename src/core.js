/* =====================  Cœur de CathIA : registre de commandes  =====================
   Une commande = un identifiant (« piece.ajouter_traverse »), une description, des paramètres typés et une fonction.
   Le même registre sert à l'interface (CORE.run), aux raccourcis et à ChatGDB (window.cathia : commands / execute / inspect / request,
   le canal que ChatGDB utilise déjà pour les applications de ScoutHub).
   Garanties :
   - les paramètres sont vérifiés et convertis avant tout (nombres écrits « 12,5 », bornes, listes de choix, pièces introuvables) ;
   - une commande qui modifie le projet est « tout ou rien » : si elle échoue, le projet revient exactement à son état d'avant ;
   - un lot de commandes peut être atomique (rien n'est gardé si une étape échoue) ;
   - une seule étape d'historique par commande : Ctrl+Z annule la commande entière. */
const CORE=(()=>{
 const REG=new Map(),VERSION='1.0.0';
 const fail=m=>{throw new Error(m)};
 /* ---------- types de paramètres ---------- */
 const T={
  num:(d,o={})=>({type:'number',description:d,...o}),
  int:(d,o={})=>({type:'integer',description:d,...o}),
  str:(d,o={})=>({type:'string',description:d,...o}),
  bool:(d,o={})=>({type:'boolean',description:d,...o}),
  choix:(d,vals,o={})=>({type:'string',description:d,enum:vals,...o}),
  piece:(d,o={})=>({type:'piece',description:d+' (identifiant ou nom)',...o}),
  pieces:(d,o={})=>({type:'pieces',description:d+' (liste d’identifiants ou de noms)',...o}),
  pt:(d,o={})=>({type:'point',description:d+' : [x, y, z] en mm',...o}),
  pts:(d,o={})=>({type:'points',description:d+' : liste de [x, y, z] en mm',...o}),
  obj:(d,o={})=>({type:'object',description:d,...o})
 };
 const nombre=(v,nom)=>{const n=typeof v=='number'?v:parseFloat(String(v).trim().replace(/\s/g,'').replace(',','.'));if(!isFinite(n))fail('« '+nom+' » doit être un nombre (reçu : '+JSON.stringify(v)+')');return n};
 const trouver=ref=>{if(ref&&typeof ref=='object'&&ref.id!=null)ref=ref.id;const s=String(ref==null?'':ref).trim();return objs.find(o=>String(o.id)==s)||objs.find(o=>o.name==s)||objs.find(o=>o.name.toLowerCase()==s.toLowerCase())};
 const noms=()=>objs.slice(0,12).map(o=>'#'+o.id+' '+o.name).join(', ')+(objs.length>12?' …':'');
 const piece=(ref,nom)=>{const o=trouver(ref);if(!o)fail('Pièce introuvable pour « '+nom+' » : '+JSON.stringify(ref)+'. '+(objs.length?'Pièces du projet : '+noms()+'.':'Le projet est vide.'));return o};
 /* Vérifie et convertit les paramètres reçus d'après le schéma de la commande */
 function nettoyer(cmd,input){
  const S=cmd.params||{},out={};input=input&&typeof input=='object'&&!Array.isArray(input)?input:{};
  const inconnus=Object.keys(input).filter(k=>!(k in S));
  if(inconnus.length)fail('Paramètre inconnu : '+inconnus.map(k=>'« '+k+' »').join(', ')+'. Paramètres de « '+cmd.id+' » : '+(Object.keys(S).join(', ')||'aucun')+'.');
  for(const k of Object.keys(S)){
   const d=S[k],v=input[k];
   if(v===undefined||v===null||v===''){if(d.required)fail('« '+k+' » est obligatoire ('+d.description+')');if(d.default!==undefined)out[k]=d.default;continue}
   switch(d.type){
    case'number':case'integer':{let n=nombre(v,k);if(d.type=='integer')n=Math.round(n);if(d.min!=null&&n<d.min)fail('« '+k+' » : '+n+' est trop petit (minimum '+d.min+')');if(d.max!=null&&n>d.max)fail('« '+k+' » : '+n+' est trop grand (maximum '+d.max+')');out[k]=n;break}
    case'boolean':out[k]=v===true||/^(true|vrai|oui|1)$/i.test(String(v));break;
    case'string':{const s=String(v).slice(0,d.max||400);if(d.enum&&!d.enum.includes(s)){const q=d.enum.find(x=>x.toLowerCase()==s.toLowerCase());if(!q)fail('« '+k+' » : « '+s+' » n’est pas permis. Choix : '+d.enum.join(', ')+'.');out[k]=q}else out[k]=s;break}
    case'piece':out[k]=piece(v,k);break;
    case'pieces':{const L=Array.isArray(v)?v:String(v).split(/[,;]/).map(x=>x.trim()).filter(Boolean);if(d.min&&L.length<d.min)fail('« '+k+' » : au moins '+d.min+' pièces');out[k]=L.map(x=>piece(x,k));break}
    case'point':{const a=Array.isArray(v)?v.map(x=>nombre(x,k)):null;if(!a||a.length!=3)fail('« '+k+' » doit être [x, y, z] en mm');out[k]=a;break}
    case'points':{if(!Array.isArray(v)||v.length<(d.min||2))fail('« '+k+' » : au moins '+(d.min||2)+' points [x, y, z]');out[k]=v.map(p=>{if(!Array.isArray(p)||p.length!=3)fail('« '+k+' » : chaque point doit être [x, y, z]');return p.map(x=>nombre(x,k))});break}
    case'object':if(typeof v!='object'||Array.isArray(v))fail('« '+k+' » doit être un objet');out[k]=v;break;
    default:out[k]=v}
  }
  return out};
 /* ---------- enregistrement ---------- */
 function def(id,label,groupe,description,params,run,opt={}){REG.set(id,{id,label,groupe,description,params,run,modifie:opt.lecture?false:true,espace:opt.espace||''})}
 /* ---------- exécution ---------- */
 let occupe=false;
 function aller(espace){ /* certaines commandes n'ont de sens que dans l'espace 3D */
  if(espace=='modele'&&!MODEL_TABS.includes(viewTab)){if(document.body.classList.contains('act'))closeMd();tabClick('Créer')}}
 function exec(id,input,opt={}){
  const cmd=REG.get(String(id));if(!cmd){const p=[...REG.keys()].filter(k=>k.split('.')[0]==String(id).split('.')[0]).slice(0,8);fail('Commande inconnue « '+id+' ».'+(p.length?' Commandes proches : '+p.join(', ')+'.':' Liste complète : commands().'))}
  if(occupe&&!opt.dans_lot)fail('Une autre commande est en cours : attendez qu’elle se termine.');
  const P=nettoyer(cmd,input);
  if(cmd.modifie&&typeof pending!='undefined'&&pending)commit();
  const avant=cmd.modifie&&(!opt.dans_lot||opt.etape)?snapS():null,metaAvant=cmd.modifie?JSON.stringify(meta):null,ouvert=!opt.dans_lot,hAv=[H.slice(),Hi],defaire=()=>{H=hAv[0];Hi=hAv[1];restore(avant);Object.assign(meta,JSON.parse(metaAvant))};
  if(ouvert)occupe=true;
  try{
   aller(cmd.espace);
   const r=cmd.run(P);
   if(cmd.modifie){touch();ui()}
   if(r instanceof Promise)return r.then(x=>(ouvert&&(occupe=false),sortie(x)),e=>{if(ouvert)occupe=false;if(avant)defaire();throw e});
   if(ouvert)occupe=false;return sortie(r)
  }catch(e){
   if(ouvert)occupe=false;
   if(avant){try{defaire()}catch(x){console.error(x)}}
   throw e instanceof Error?e:new Error(String(e))}
 }
 const sortie=r=>r===undefined?{ok:true}:(r&&typeof r=='object'&&!Array.isArray(r)?{ok:true,...r}:{ok:true,resultat:r});
 /* Lot : plusieurs commandes à la suite ; atomique = tout annulé si une étape échoue */
 function lot(liste,opt={}){
  if(!Array.isArray(liste)||!liste.length)fail('« commandes » : liste de {commande, parametres} (200 au plus)');
  if(liste.length>200)fail('200 commandes au plus par lot');
  if(typeof pending!='undefined'&&pending)commit();
  const avant=snapS(),metaAvant=JSON.stringify(meta),hAv=[H.slice(),Hi],res=[];let ok=true;
  occupe=true;
  try{
   for(let i=0;i<liste.length;i++){
    const c=liste[i]||{};
    try{res.push({commande:c.commande,...exec(c.commande,c.parametres,{dans_lot:true,etape:!opt.atomique})})}
    catch(e){ok=false;res.push({commande:c.commande,ok:false,erreur:e.message});if(opt.atomique||!opt.continuer)break}
   }
   if(!ok&&opt.atomique){H=hAv[0];Hi=hAv[1];restore(avant);Object.assign(meta,JSON.parse(metaAvant));res.forEach(r=>{if(r.ok)r.annule=true})}
   else{touch();ui()}
  }finally{occupe=false}
  return{ok,atomique:!!opt.atomique,etapes:res,annule:!ok&&!!opt.atomique}
 }
 /* ---------- lecture de l'état ---------- */
 const r1c=v=>Math.round(v*10)/10;
 function etat(opt={}){
  const mm=1,asmN=id=>asms[id]?asms[id].n:null,L=objs.map(o=>{const r={id:o.id,nom:o.name,type:o.type,genre:SPEC[o.type]?SPEC[o.type].n:o.type,description:descOf(o,mm),position:o.pos.map(r1c),rotation_deg:o.rot.map(r1c),couleur:o.color};
   if(o.type=='trav'){r.diametre=o.p.d;r.longueur=r1c(o.p.L);try{const A=axisOf(o);r.extremites=[A.p0.map(r1c),A.p1.map(r1c)]}catch(e){}}
   else if(SPEC[o.type]&&SPEC[o.type].f.length){r.parametres={};SPEC[o.type].f.forEach(([k])=>r.parametres[k]=o.p[k])}
   if(o.par!=null&&asms[o.par])r.assemblage={id:o.par,nom:asmN(o.par)};
   if(o.ops&&o.ops.length)r.operations=o.ops.map(p=>p.lab).filter(Boolean);
   return r});
  const lim=opt.limite>0?opt.limite:300;
  const asmL=Object.keys(asms).map(id=>({id:+id,nom:asms[id].n,parent:asms[id].par==null?null:+asms[id].par,pieces:piecesOf(+id).length}));
  const col=(()=>{try{return collisions().slice(0,20).map(c=>({a:c.a.name,b:c.b.name,penetration_mm:Math.round(c.pen)}))}catch(e){return[]}})();
  const mat=(()=>{try{const b=bomData();return{bois_rond_m:r1c(b.tl),claies_m:r1c(b.cl),assemblages:b.nops,corde_m:r1c(b.rope),clous_cavaliers:b.cav,lignes:bomLines()}}catch(e){return null}})();
  let boite=null;try{if(objs.length){const[mn,mx]=bounds(objs);boite={min:mn.map(r1c),max:mx.map(r1c),dimensions:mx.map((v,i)=>r1c(v-mn[i]))}}}catch(e){}
  return{application:'SoLeadWorks',identifiant:'cathia',version:VERSION,projet:{titre:meta.titre,auteur:PREF.auteur||'',date:meta.date},unite_affichage:PREF.unit,
   espace:espaceActuel(),mode_expert:expert,nombre_de_pieces:objs.length,pieces:L.slice(0,lim),pieces_tronquees:L.length>lim,assemblages:asmL,
   selection:{pieces:sel.map(o=>o.id),assemblage:selA},encombrement:boite,collisions:col,materiel:mat,
   historique:{annuler:typeof Hi!='undefined'&&Hi>0,retablir:typeof Hi!='undefined'&&Hi<H.length-1,etapes:H.length},
   repere:'X et Y horizontaux, Z vers le haut ; toutes les longueurs en mm ; rotations en degrés',plan:{pages:pages.map(p=>({nom:p.name,vues:p.views.length}))}}
 }
 const ESPACES={accueil:'Accueil',modele:'Créer',facons:'Créer',plan:'Mise en plan',nomenclature:'Nomenclature',bibliotheque:'Bibliothèque de modèles',partages:'Modèles partagés',esquisse:'Esquisse',formes:'Formes'};
 const espaceActuel=()=>{const k=Object.keys(ESPACES).find(k=>ESPACES[k]==viewTab);return k||'modele'};
 /* ---------- commandes : projet ---------- */
 def('projet.resume','Résumé du projet','Projet','Titre, nombre de pièces, encombrement, collisions et liste du matériel.',{limite:T.int('nombre de pièces à détailler (300 par défaut)',{min:1,max:2000})},p=>etat(p),{lecture:true});
 def('projet.nouveau','Nouveau projet vide','Projet','Efface le projet en cours (annulable avec edition.annuler).',{},()=>{remplacer({objs:[]},'Nouveau projet');return{pieces:0}},{espace:'modele'});
 def('projet.charger','Charger un projet','Projet','Remplace le projet par des données SoLeadWorks (objet obtenu avec projet.exporter).',{donnees:T.obj('données du projet',{required:true})},p=>{if(!Array.isArray(p.donnees.objs))fail('« donnees » n’est pas un projet SoLeadWorks (il manque « objs »)');remplacer(p.donnees,'Projet chargé');return{pieces:objs.length}},{espace:'modele'});
 def('projet.exporter','Exporter le projet (données)','Projet','Renvoie les données complètes du projet, à ranger ou à recharger plus tard.',{},()=>({donnees:JSON.parse(JSON.stringify(serial(),(k,v)=>k=='g'?undefined:v))}),{lecture:true});
 def('projet.informations','Titre et cartouche','Projet','Titre, dessinateur, référence du plan, échelle.',{titre:T.str('titre du projet'),designation:T.str('dessiné par'),reference:T.str('référence du plan'),echelle:T.str('échelle')},p=>{const M={titre:'titre',designation:'des',reference:'ref',echelle:'ech'};Object.keys(M).forEach(k=>{if(p[k]!==undefined)meta[M[k]]=p[k]});projLbl();return{projet:{...meta}}});
 def('projet.parametres','Réglages','Projet','Unité d’affichage, pas de déplacement et de rotation, aimant.',{unite:T.choix('unité des longueurs affichées',['cm','mm']),pas_deplacement_mm:T.choix('pas de déplacement',['1','5','10','50','100']),pas_rotation_deg:T.choix('pas de rotation',['1','5','15','45','90']),aimant:T.bool('déplacements et rotations par pas')},p=>{if(p.unite)PREF.unit=p.unite;if(p.pas_deplacement_mm)stepT=+p.pas_deplacement_mm;if(p.pas_rotation_deg)stepR=+p.pas_rotation_deg;if(p.aimant!==undefined)snapOn=p.aimant;try{savePrefs()}catch(e){}buildRibbon();return{unite:PREF.unit,pas_deplacement_mm:stepT,pas_rotation_deg:stepR,aimant:snapOn}});
 /* ---------- pièces ---------- */
 def('piece.lister','Lister les pièces','Pièces','Liste détaillée des pièces (id, nom, dimensions, position, assemblage, opérations).',{limite:T.int('nombre maximum de pièces',{min:1,max:2000})},p=>{const e=etat(p);return{nombre:e.nombre_de_pieces,pieces:e.pieces,collisions:e.collisions}},{lecture:true});
 def('piece.ajouter_traverse','Ajouter une traverse','Pièces','Ajoute un bois rond droit entre deux points. Renvoie son identifiant.',{nom:T.str('nom de la pièce'),diametre:T.num('diamètre en mm',{required:true,min:10,max:600}),de:T.pt('première extrémité',{required:true}),vers:T.pt('seconde extrémité',{required:true}),couleur:T.str('couleur #rrggbb')},p=>{
  if(len(sub(p.vers,p.de))<30)fail('La traverse doit mesurer au moins 30 mm.');
  const o=bar(p.nom||'Traverse '+nid,p.de,p.vers,p.diametre,0,/^#[0-9a-f]{6}$/i.test(p.couleur||'')?p.couleur:undefined);select([o]);return{id:o.id,nom:o.name,description:descOf(o,1)}},{espace:'modele'});
 def('piece.ajouter_bloc','Ajouter un équarri ou une forme','Pièces','Ajoute une forme de base : équarri (box), cylindre, tube, sphère, cône, tube carré, cornière, profilé U, poutre I.',{forme:T.choix('forme',Object.keys(SPEC).filter(k=>SPEC[k].f.length&&!['trav','courbe'].includes(k)),{required:true}),dimensions:T.obj('dimensions en mm, par exemple {"l":1000,"w":100,"h":100} (voir piece.formes)'),nom:T.str('nom'),position:T.pt('position de départ'),couleur:T.str('couleur #rrggbb')},p=>{
  const S=SPEC[p.forme],pp={...S.d};Object.keys(p.dimensions||{}).forEach(k=>{if(!S.f.some(f=>f[0]==k)&&!['ch','fi'].includes(k))fail('Dimension inconnue « '+k+' » pour « '+p.forme+' ». Dimensions : '+S.f.map(f=>f[0]+' ('+f[1]+')').join(', '));pp[k]=nombre(p.dimensions[k],k)});
  const o=mkObj(p.forme,pp,null,p.nom||null,/^#[0-9a-f]{6}$/i.test(p.couleur||'')?p.couleur:'#b8bcc4',p.position||freeSpot());if(!okp(o)){rmObjs([o]);fail('Dimensions impossibles pour cette forme.')}select([o]);return{id:o.id,nom:o.name,description:descOf(o,1)}},{espace:'modele'});
 def('piece.formes','Formes disponibles','Pièces','Liste des formes de base et de leurs dimensions (en mm).',{},()=>({formes:Object.keys(SPEC).filter(k=>SPEC[k].f.length).map(k=>({forme:k,nom:SPEC[k].n,dimensions:SPEC[k].f.map(f=>({cle:f[0],nom:f[1],defaut:SPEC[k].d[f[0]]}))}))}),{lecture:true});
 def('piece.ajouter_courbe','Ajouter une claie ou une gaule courbe','Pièces','Tube lissé qui passe par des points ; une gaule conique est possible. Avertit si le rayon de courbure est trop faible.',{nom:T.str('nom'),points:T.pts('points de passage',{required:true}),diametre_debut:T.num('diamètre au début, en mm (8 à 20)',{required:true,min:8,max:20}),diametre_fin:T.num('diamètre à la fin, en mm (8 à 20)',{min:8,max:20})},p=>{
  const P=p.points,d0=p.diametre_debut,d1=p.diametre_fin||d0;if(P.reduce((t,q,i)=>i?t+len(sub(q,P[i-1])):0,0)<10)fail('La claie est trop courte : donnez des points écartés d’au moins 10 mm.');const o=mkObj('courbe',{pts:P.map(q=>sub(q,P[0])),d0,d1,len:0},null,p.nom||'Claie '+nid,'#b5894f',P[0],[0,0,0],0);select([o]);return{id:o.id,nom:o.name,longueur_mm:Math.round(o.p.len)}},{espace:'modele'});
 def('piece.modifier','Modifier une pièce','Pièces','Change le nom, les dimensions (diamètre, longueur ou toute dimension de la forme) ou les extrémités d’une traverse.',{piece:T.piece('pièce à modifier',{required:true}),nom:T.str('nouveau nom'),diametre:T.num('diamètre en mm (traverse)',{min:10,max:600}),longueur:T.num('longueur en mm (traverse)',{min:30}),de:T.pt('nouvelle première extrémité (traverse)'),vers:T.pt('nouvelle seconde extrémité (traverse)'),dimensions:T.obj('autres dimensions en mm, selon la forme (voir piece.formes)'),couleur:T.str('couleur #rrggbb')},p=>{
  const o=p.piece;if(p.nom&&p.nom.trim())o.name=p.nom.trim();if(/^#[0-9a-f]{6}$/i.test(p.couleur||'')){o.color=p.couleur;mk(o)}
  if(o.type=='trav'){if(p.diametre)o.p.d=p.diametre;if(p.longueur)o.p.L=p.longueur;if(p.de||p.vers){const A=p.de||axisOf(o).p0,B=p.vers||axisOf(o).p1;if(len(sub(B,A))<30)fail('Longueur trop faible');o.pos=[...A];o.rot=eul(sub(B,A));o.p.L=len(sub(B,A))}}
  if(p.dimensions&&Object.keys(p.dimensions).length){const S=SPEC[o.type];if(!S||!S.f.length)fail('Cette pièce n’a pas de dimensions réglables.');const old={...o.p};Object.keys(p.dimensions).forEach(k=>{if(!S.f.some(f=>f[0]==k)&&!['ch','fi'].includes(k))fail('Dimension inconnue « '+k+' ». Dimensions : '+S.f.map(f=>f[0]).join(', '));o.p[k]=nombre(p.dimensions[k],k)});if(!okp(o)){o.p=old;fail('Dimensions impossibles pour cette pièce.')}}
  if(p.diametre||p.longueur||p.de||p.vers||p.dimensions){o.g=build(o);mk(o);if(o.type=='trav')regenJoints([o]);gzCenter();dlBuild()}
  return{id:o.id,nom:o.name,description:descOf(o,1)}},{espace:'modele'});
 def('piece.deplacer','Déplacer une pièce','Pièces','Déplace (dx, dy, dz) ou place (x, y, z) une ou plusieurs pièces, avec leurs pièces assemblées.',{pieces:T.pieces('pièces à déplacer',{required:true,min:1}),dx:T.num('déplacement en X (mm)'),dy:T.num('déplacement en Y (mm)'),dz:T.num('déplacement en Z (mm)'),x:T.num('position X absolue (mm)'),y:T.num('position Y absolue (mm)'),z:T.num('position Z absolue (mm)')},p=>{
  const L=p.pieces,ref=L[0],d=[0,1,2].map(i=>{const a=['x','y','z'][i],r=['dx','dy','dz'][i];return p[a]!==undefined?p[a]-ref.pos[i]:(p[r]||0)});
  /* comme à la souris : les pièces assemblées suivent */
  select(L);const S=moveTargets();S.forEach(o=>{if(o.type=='lash'){(o.p.parts||[]).forEach(s=>s.c=s.c.map((v,i)=>v+d[i]));(o.p.paths||[]).forEach(q=>q.pts=q.pts.map(v=>v.map((x,i)=>x+d[i])));mk(o)}else if(o.type=='ph'){o.p.segs.forEach(s=>s.forEach(v=>d.forEach((x,i)=>v[i]+=x)));mk(o)}else{o.pos=o.pos.map((v,i)=>v+d[i]);o.m.position.set(...o.pos)}});gzCenter();return{deplacement:d.map(r1c),pieces_deplacees:S.length}},{espace:'modele'});
 def('piece.tourner','Tourner une pièce','Pièces','Fixe l’orientation (degrés) d’une pièce : rotation autour de X, Y, Z.',{piece:T.piece('pièce',{required:true}),rx:T.num('angle autour de X (°)'),ry:T.num('angle autour de Y (°)'),rz:T.num('angle autour de Z (°)')},p=>{const o=p.piece;if(['lash','ph','cavalier'].includes(o.type))fail('Cette pièce ne peut pas être tournée directement.');['rx','ry','rz'].forEach((k,i)=>{if(p[k]!==undefined)o.rot[i]=p[k]});o.m.rotation.set(...o.rot.map(d=>d*D));gzCenter();return{rotation_deg:o.rot.map(r1c)}},{espace:'modele'});
 def('piece.supprimer','Supprimer des pièces','Pièces','Supprime une ou plusieurs pièces (annulable).',{pieces:T.pieces('pièces à supprimer',{required:true,min:1})},p=>{const n=p.pieces.length,B=brelagesDe(p.pieces);rmObjs(p.pieces);const R=B.filter(o=>objs.includes(o));if(R.length)rmObjs(R);select([]);return{supprimees:n}},{espace:'modele'});
 def('piece.dupliquer','Dupliquer des pièces','Pièces','Copie des pièces (avec leurs opérations).',{pieces:T.pieces('pièces à copier',{required:true,min:1}),decalage:T.pt('décalage de la copie, en mm')},p=>{
  const d=p.decalage||[200,0,0],L=cloneObjs(p.pieces,d[0],new Map(),null,true);L.forEach(o=>{if(GL.includes(o.type))return;o.pos=o.pos.map((v,i)=>v+(i?d[i]:0));o.m.position.set(...o.pos)});gzCenter();select(L);return{copies:L.map(o=>o.id)}},{espace:'modele'});
 def('piece.poser_au_sol','Poser au sol','Pièces','Descend la sélection pour que sa face basse touche le sol.',{pieces:T.pieces('pièces à poser',{required:true,min:1})},p=>{select(p.pieces);toGround();return{ok:true}},{espace:'modele'});
 /* ---------- assemblages ---------- */
 def('assemblage.creer','Assembler deux pièces','Assemblages','Tenon-mortaise, mi-bois, queue d’aronde ou chevilles entre deux pièces qui se touchent. Pour un tenon, « a » porte le tenon et « b » reçoit la mortaise.',{type:T.choix('type d’assemblage',['hache','scie','plat','platscie','mibois','aronde1','aronde2','cheville'],{required:true}),a:T.piece('pièce qui porte le tenon',{required:true}),b:T.piece('pièce qui reçoit',{required:true}),diametre:T.num('diamètre ou épaisseur en mm',{min:4,max:300}),profondeur_pct:T.num('mi-bois : profondeur de l’entaille en %',{min:10,max:90}),mortaise:T.choix('mortaise traversante ou borgne',['thru','blind'])},p=>{
  if(p.a===p.b)fail('Choisissez deux pièces différentes.');const A=p.a,B=p.b,k=p.type;let pl;
  if(k=='mibois')pl=planMibois(A,B,{pc:p.profondeur_pct||50});else if(k=='cheville')pl=planCheville([A,B],{d:p.diametre||20});else{const o=kindOpt(k);if(p.diametre)o.d=p.diametre;if(!k.startsWith('aronde'))o.mort=p.mortaise=='blind'?'blind':'thru';pl=planTenon(A,B,o)}
  applyPlan(pl);select([A,B]);return{assemblage:pl.title||'Assemblage',avertissements:pl.warn||[]}},{espace:'modele'});
 def('assemblage.serie','Répéter en série','Assemblages','Répète une pièce en ligne (pas en mm) ou en cercle (angle en degrés). « nombre » compte l’original.',{piece:T.piece('pièce à répéter',{required:true}),type:T.choix('type de série',['lineaire','circulaire'],{required:true}),nombre:T.int('nombre total d’exemplaires',{required:true,min:2,max:200}),direction:T.choix('direction (linéaire)',['X','Y','Z']),pas:T.num('pas entre deux exemplaires, mm (linéaire)'),inverser:T.bool('sens inverse'),axe:T.choix('axe de rotation (circulaire)',['X','Y','Z']),angle:T.num('angle total en degrés (circulaire)'),centre:T.pt('centre de rotation')},p=>{
  const o=p.piece,circ=p.type=='circulaire',[mn,mx]=bounds([o]),c=p.centre||mn.map((v,k)=>(v+mx[k])/2);
  const V={type:circ?'circ':'lin',n:p.nombre,dir:p.direction||'X',mode:'pas',step:p.pas||200,inv:!!p.inverser,axis:p.axe||'Z',cx:c[0],cy:c[1],cz:c[2],ang:p.angle||360,grp:true};const L=repApply([o],V);return{copies:L.length}},{espace:'modele'});
 def('assemblage.clayonner','Clayonner','Assemblages','Claies tressées sous et sur au moins 2 supports parallèles (diamètre de 8 à 20 mm).',{supports:T.pieces('supports parallèles',{required:true,min:2}),diametre:T.num('diamètre des claies en mm',{required:true,min:8,max:20}),pas:T.num('entraxe en mm (sinon claies jointives)',{min:0}),debut:T.num('décalage du début, en mm',{min:0}),longueur:T.num('longueur clayée en mm (0 = jusqu’au bout)',{min:0}),cavaliers:T.int('un clou cavalier toutes les N claies (0 = aucun)',{min:0,max:50})},p=>{
  let S=p.supports;if(S.length==2){const m=midPlan(S,30);S=[S[0],mkObj('trav',{d:m.d,L:m.L},null,'Traverse fine centrale','#d2ab76',m.p0,m.rot,S[0].par),S[1]]}
  const pl=claieApply(S,{d:p.diametre,pm:p.pas?'libre':'joint',pitch:p.pas||0,margin:10,from:p.debut||0,zone:p.longueur||0,cav:p.cavaliers>0,cavN:p.cavaliers||3,over:0,start:'sous',taper:true});return{claies:pl.n,avertissements:pl.warn||[]}},{espace:'modele'});
 def('assemblage.grouper','Grouper des pièces','Assemblages','Range des pièces dans un assemblage nommé de l’arborescence.',{pieces:T.pieces('pièces à grouper',{required:true,min:1}),nom:T.str('nom du groupe')},p=>{select(p.pieces);groupSel();const a=selA!=null?asms[selA]:null;if(a&&p.nom)a.n=p.nom;return{assemblage:a?{id:selA,nom:a.n}:null}},{espace:'modele'});
 def('assemblage.degrouper','Dégrouper','Assemblages','Défait un assemblage de l’arborescence (les pièces restent).',{assemblage:T.int('identifiant de l’assemblage',{required:true})},p=>{if(!asms[p.assemblage])fail('Assemblage introuvable : '+p.assemblage);select([],p.assemblage);ungroup();return{ok:true}},{espace:'modele'});
 def('modele.lister','Meubles de référence','Modèles','Meubles prêts à régler et à construire (établi, banc, table, étagère…), avec leurs réglages.',{},()=>({modeles:Object.keys(EXN).map(k=>({modele:k,nom:EXN[k],reglages:(EXQ[k]||[]).map(([id,l,v,t,o])=>({cle:id,nom:l,defaut:v,type:t||'number',choix:o}))}))}),{lecture:true});
 def('modele.creer','Construire un meuble de référence','Modèles','Construit un meuble complet avec ses assemblages. Réglages : voir modele.lister.',{modele:T.choix('modèle',Object.keys(EXN),{required:true}),reglages:T.obj('réglages (clés de modele.lister) ; les autres gardent leur valeur par défaut')},p=>{
  const k=p.modele,V={};(EXQ[k]||[]).forEach(([id,,v])=>V[id]=v);const inconnus=Object.keys(p.reglages||{}).filter(x=>x!='ov'&&!(x in V));if(inconnus.length)fail('Réglage inconnu : '+inconnus.join(', ')+'. Réglages de « '+k+' » : '+Object.keys(V).join(', '));Object.assign(V,p.reglages||{});
  const q=exQ(k,V);EXSTY=q.ten||'hache';EXMBO=q.asm=='mibois';const ox=solids().length?freeSpot()[0]+400:0,a=newAsm(EXN[k]);a.modele={k,V:{...q},ox};
  batch(()=>EXB[k]((x,y,z)=>[x+ox,y,z],a,q));select([],null);if(PREF.theme)applyTheme(PREF.theme,piecesOf(a.id));libPlan(a,EXN[k]);selAsm(a.id);fit();return{assemblage:{id:a.id,nom:EXN[k]},pieces:piecesOf(a.id).length}},{espace:'modele'});
 /* ---------- sélection, vues, espaces ---------- */
 def('selection.definir','Sélectionner','Sélection','Sélectionne des pièces (liste vide : tout désélectionner).',{pieces:T.pieces('pièces à sélectionner')},p=>{select(p.pieces||[]);return{selection:sel.map(o=>o.id)}},{lecture:true,espace:'modele'});
 def('selection.tout','Tout sélectionner','Sélection','Sélectionne toutes les pièces.',{},()=>{selAll();return{selection:sel.length}},{lecture:true,espace:'modele'});
 def('vue.orienter','Orienter la vue 3D','Vue','Vue isométrique, de face, de dessus…',{vue:T.choix('vue',Object.keys(VIEWS),{required:true})},p=>{setView(p.vue)},{lecture:true,espace:'modele'});
 def('vue.cadrer','Cadrer le modèle','Vue','Ajuste la caméra pour voir tout le projet.',{},()=>{fit()},{lecture:true,espace:'modele'});
 def('vue.projection','Perspective ou orthogonale','Vue','Change le type de caméra.',{mode:T.choix('mode',['perspective','orthogonale'],{required:true})},p=>{if((p.mode=='orthogonale')!=(cam===camO))toggleProj();projLbl();return{mode:p.mode}},{lecture:true,espace:'modele'});
 def('vue.cotes','Afficher les cotes 3D','Vue','Montre ou cache les cotes orange dans la vue 3D.',{afficher:T.bool('afficher les cotes',{required:true})},p=>{if(p.afficher!==showDims)toggleDims();return{cotes:showDims}},{lecture:true,espace:'modele'});
 def('espace.aller','Changer d’espace de travail','Vue','Ouvre l’accueil, le modèle 3D, la mise en plan, la nomenclature ou une bibliothèque.',{espace:T.choix('espace',['accueil','modele','plan','nomenclature','bibliotheque','partages'],{required:true})},p=>{
  if(p.espace=='nomenclature'&&!expert)toggleExpert();if(p.espace=='plan'){gotoPage(pages.length&&pages.some(x=>x.views.length)?curPage:0)}else tabClick(ESPACES[p.espace]);return{espace:espaceActuel()}},{lecture:true});
 def('edition.annuler','Annuler','Édition','Annule la dernière modification.',{},()=>{undo()},{lecture:true});
 def('edition.retablir','Rétablir','Édition','Rétablit la modification annulée.',{},()=>{redo()},{lecture:true});
 /* ---------- contrôles ---------- */
 def('controle.collisions','Collisions','Contrôle','Liste les pièces qui se traversent.',{},()=>{const c=collisions();return{nombre:c.length,collisions:c.slice(0,50).map(x=>({a:x.a.name,b:x.b.name,penetration_mm:Math.round(x.pen)}))}},{lecture:true});
 def('controle.materiel','Liste du matériel','Contrôle','Quantités de bois rond, assemblages, corde, clous cavaliers, et lignes de la liste.',{},()=>{const b=bomData();return{bois_rond_m:r1c(b.tl),claies_m:r1c(b.cl),assemblages:b.nops,corde_m:r1c(b.rope),clous_cavaliers:b.cav,lignes:bomLines()}},{lecture:true});
 def('controle.stabilite','Stabilité','Contrôle','Analyse la mobilité du montage (degrés de liberté des assemblages).',{},()=>{let t='';try{t=mobiliteTxt(mobilite())}catch(e){fail('Analyse impossible : '+e.message)}return{analyse:String(t).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()}},{lecture:true});
 /* ---------- mise en plan et exports ---------- */
 def('plan.disposition_auto','Plan : projections automatiques','Plan','Crée la mise en plan avec les vues du modèle, disposées automatiquement.',{},()=>{if(!solids().length)fail('Créez d’abord des pièces en 3D.');planOn=true;tabClick('Mise en plan');autoViews();return{pages:pages.length}});
 def('plan.feuilles_auto','Plan : feuilles installation et détails','Plan','Crée une feuille d’installation et des feuilles de détail par pièce.',{},()=>{if(!solids().length)fail('Créez d’abord des pièces en 3D.');planOn=true;tabClick('Mise en plan');autoPages();return{pages:pages.length}});
 def('export.fichier','Télécharger un fichier','Export','Déclenche le téléchargement d’un fichier : plan en PDF/SVG/PNG, vue 3D en PNG/PDF, matériel en CSV, projet en .json ou .html.',{format:T.choix('format',['plan_pdf','plan_svg','plan_png','vue3d_png','vue3d_pdf','materiel_csv','projet_json','projet_html'],{required:true})},p=>{
  const F={plan_pdf:exPDF,plan_svg:dlSVG,plan_png:exPNGplan,vue3d_png:exPNG3,vue3d_pdf:exPDF3,materiel_csv:dlBom,projet_json:saveJSON,projet_html:saveProj}[p.format];if(p.format.startsWith('plan')&&!pages.some(x=>x.views.length))fail('La mise en plan est vide : lancez plan.disposition_auto.');F();return{fichier:p.format}},{lecture:true});
 /* ---------- accès public ---------- */
 const liste=()=>[...REG.values()].map(c=>({id:c.id,label:c.label,groupe:c.groupe,description:c.description,modifie:c.modifie,params:Object.fromEntries(Object.entries(c.params||{}).map(([k,d])=>{const o={type:d.type,description:d.description};if(d.required)o.required=true;if(d.enum)o.enum=d.enum;if(d.min!=null)o.min=d.min;if(d.max!=null)o.max=d.max;if(d.default!==undefined)o.default=d.default;return[k,o]}))}));
 function capture(opt={}){ /* image PNG de la vue 3D (base64) : le canvas est rendu juste avant, la page n'a pas besoin d'être visible */
  if(document.body.classList.contains('dm')||document.body.classList.contains('sk')||document.body.classList.contains('hm'))aller('modele');
  R.render(sc,cam);const c=R.domElement,k=Math.min(1,(opt.largeur||1400)/Math.max(1,c.width)),cv=document.createElement('canvas');cv.width=Math.round(c.width*k);cv.height=Math.round(c.height*k);const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.drawImage(c,0,0,cv.width,cv.height);
  return{png:cv.toDataURL('image/png').split(',')[1],mime:'image/png',largeur:cv.width,hauteur:cv.height}}
 return{version:VERSION,commands:liste,run:exec,batch:lot,inspect:etat,capture,has:id=>REG.has(id),ids:()=>[...REG.keys()],T,def,fail};
})();
/* Canal de commandes de ChatGDB (mêmes noms que les applications de la suite : commands, execute, docInspect, request) */
window.cathia={
 version:()=>CORE.version,
 commands:()=>Promise.resolve(CORE.commands()),
 execute:(id,p)=>Promise.resolve().then(()=>CORE.run(id,p)),
 docInspect:p=>Promise.resolve().then(()=>CORE.inspect(p||{})),
 inspect:p=>Promise.resolve().then(()=>CORE.inspect(p||{})),
 request:(m,p)=>Promise.resolve().then(()=>{p=p||{};
  switch(m){
   case'engine.commands':return CORE.commands();
   case'engine.execute':return CORE.run(p.command||p.commande,p.params||p.parametres);
   case'engine.batch':return CORE.batch(p.commandes||p.commands,{atomique:!!p.atomique,continuer:!!p.continuer});
   case'document.inspect':return CORE.inspect(p);
   case'ui.state':return{espace:CORE.inspect({limite:1}).espace,expert,unite:PREF.unit,selection:sel.map(o=>o.id)};
   case'render.capture':return CORE.capture(p);
   default:throw new Error('Méthode inconnue « '+m+' » : engine.commands, engine.execute, engine.batch, document.inspect, ui.state, render.capture.')}})
};
__boot.ok=true;
/* l'application est prête : on retire l'écran de chargement en fondu */
(function(){const b=document.getElementById('boot');if(!b)return;requestAnimationFrame(()=>requestAnimationFrame(()=>{b.classList.add('out');setTimeout(()=>b.remove(),450)}))})();
