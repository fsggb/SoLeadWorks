/* =====================  Compléments : nomenclature des assemblages, filets, table de prépa avec étagère, cotes de pieds en X, montage  ===================== */

/* ----- nomenclature des assemblages : combien de mi-bois, de tenons (et lesquels), de chevilles, de ligatures… ----- */
function asmRows(){const only=nom.only?new Set(nom.only):null,inL=o=>!only||only.has(o.id),J={},R={},
 norm=n=>String(n||'').replace(/ (gauche|droit|droite|avant|arrière|haut|bas)\b/g,'').replace(/ \(.*\)$/,'').replace(/ \d+$/,'').trim(),
 kn=k=>{const e=KINDS.find(x=>x[0]==k);return e?e[1]:k},
 add_=(lab,pcs)=>{const r=R[lab]||(R[lab]={label:lab,qty:0,pcs:new Set()});r.qty++;if(pcs&&r.pcs.size<2)r.pcs.add(pcs)};
 objs.forEach(o=>{if(!inL(o))return;(o.ops||[]).forEach(p=>{if(p.jid&&!J[p.jid])J[p.jid]={op:p,ps:[]};if(p.jid)J[p.jid].ps.push(o)})});
 Object.values(J).forEach(g=>{const rec=g.op.rec||{},o=rec.opt||{},k=rec.k||'';if(!k||k=='coupe'||k=='pointe'||k=='quart')return;let lab;
  if(k=='mibois')lab='Mi-bois'+(o.pc?' '+Math.round(o.pc)+' %':'');
  else if(k=='cheville')lab='Cheville'+(o.d?' Ø '+Math.round(o.d)+' mm':'');
  else{lab=kn(o.style||k);if(o.d)lab+=' Ø '+Math.round(o.d)+' mm';if(o.mort)lab+=o.mort=='blind'?', mortaise borgne':', mortaise débouchante'}
  add_(lab,[...new Set(g.ps.map(p=>norm(p.name)))].slice(0,2).join(' × '))});
 objs.forEach(o=>{if(!inL(o))return;if(o.type=='lash')add_('Brêlage ('+(o.p.turns||'')+' tours)','');else if(o.type=='ph')add_(o.p.kind=='filet'?'Filet de ficelle':'Cordes (PH)','');else if(/^Cheville/.test(o.name)&&o.type=='trav'&&o.p)add_('Cheville Ø '+Math.round(o.p.d)+' mm × '+Math.round(o.p.L)+' mm','')});
 return Object.values(R).sort((a,b)=>b.qty-a.qty).map((r,i)=>({n:i+1,qty:r.qty,label:r.label,pcs:(t=>t.length>46?t.slice(0,45)+'…':t)([...r.pcs].join(' ; '))}))}
function nomAsmBuild(){const rows=asmRows(),f=nom.sz/3,rh=nom.sz*1.5*(nom.ary||1),bl=rh/2+nom.sz*.35,C=[['n','N°'],['qty','Qté'],['label','Assemblage'],['pcs','Pièces assemblées']],
 W=C.map(([k,l])=>Math.max(4,Math.max(l.length,...rows.map(r=>String(r[k]).length))*1.75*f+3+(nom.awx||0))),w=Math.max(W.reduce((a,b)=>a+b,0),24*2.1*f);let y=rh,x=0,s='';
 const hdr=`<rect x="0" y="0" width="${fx(w)}" height="${fx(rh)}" fill="#e9edf3" stroke="#111" stroke-width=".35"/><text class="h" x="1.5" y="${fx(bl)}" style="font-size:${fx(nom.sz*1.05)}px">NOMENCLATURE DES ASSEMBLAGES</text>`;
 s+=C.map(([k,l],i)=>{const t=`<text class="h" x="${fx(x+1.2)}" y="${fx(y+bl)}">${esc(l)}</text>`;x+=W[i];return t}).join('')+`<line x1="0" y1="${fx(y+rh)}" x2="${fx(w)}" y2="${fx(y+rh)}" stroke="#111" stroke-width=".3"/>`;y+=rh;
 for(const r of rows){x=0;s+=C.map(([k],i)=>{const t=`<text x="${fx(x+1.2)}" y="${fx(y+bl)}">${esc(r[k])}</text>`;x+=W[i];return t}).join('')+`<line x1="0" y1="${fx(y+rh)}" x2="${fx(w)}" y2="${fx(y+rh)}" stroke="#bbb" stroke-width=".15"/>`;y+=rh}
 if(!rows.length){s+=`<text x="1.5" y="${fx(y+bl)}">Aucun assemblage</text>`;y+=rh}
 x=0;const vl=C.slice(0,-1).map(([k],i)=>{x+=W[i];return`<line x1="${fx(x)}" y1="${fx(rh)}" x2="${fx(x)}" y2="${fx(y)}" stroke="#666" stroke-width=".15"/>`}).join('');
 return{w,h:y,svg:`<rect x="0" y="0" width="${fx(w)}" height="${fx(y)}" fill="#fff"/>`+hdr+vl+s+`<rect class="fr" x="0" y="0" width="${fx(w)}" height="${fx(y)}" fill="none" stroke="#111" stroke-width=".5"/>`}}
function nomAsmSvg(clean){const b2=nomAsmBuild(),A=nom.anchor,showN=nom.show&&objs.length;let ax,ay;
 if(showN){ax=nom.x;ay=(A=='bl'||A=='br')?nom.y-b2.h-4:nom.y+(nom.bh||0)+4}else if(A=='bl'){ax=14;ay=283-b2.h}else if(A=='br'){ax=408-b2.w;ay=225-b2.h}else if(A=='tl'){ax=14;ay=14}else if(A=='tr'){ax=408-b2.w;ay=14}else{ax=nom.x;ay=nom.y}
 if(nom.afree){ax=nom.ax;ay=nom.ay}
 nom.aw=b2.w;nom.ah=b2.h;nom.acx=ax;nom.acy=ay;const on=!clean&&selN&&selNA;return`<g class="nma${on?' on':''}" data-nma="1" transform="${tabTr(ax,ay,b2.w,b2.h,nom.arot)}">${b2.svg}${on?boxHandles(b2.w,b2.h,'nh','a',nom.arot):''}</g>`}

/* ----- filet de ficelle : mailles en losange tendues d'un cadre à l'autre, très légèrement creusées, anneaux autour des barres ----- */
function netDiamond(P,yt,zr,xa,xb,pitch,rr){const segs=[],gap=2*yt,sag=Math.min(24,Math.max(8,gap*.035)),d=2*pitch,NS=8,ring=new Set(),
 cord=(xs,s0,xe,s1)=>{const pts=[];for(let i=0;i<=NS;i++){const t=i/NS;pts.push(P(xs+(xe-xs)*t,s0*(yt-rr)+(s1*(yt-rr)-s0*(yt-rr))*t,zr-sag*4*t*(1-t)))}for(let i=0;i<NS;i++)segs.push([pts[i],pts[i+1]])},
 rg=(x,s)=>{const key=Math.round(x)+','+s;if(ring.has(key))return;ring.add(key);const c=[];for(let i=0;i<=10;i++){const th=2*Math.PI*i/10;c.push(P(x,s*yt+rr*Math.cos(th)*0,zr+0))}
  const pts=[];for(let i=0;i<=10;i++){const th=2*Math.PI*i/10;pts.push(P(x,s*yt+Math.sin(th)*rr,zr+Math.cos(th)*rr))}for(let i=0;i<10;i++)segs.push([pts[i],pts[i+1]])};
 const fm=typeof NETFM=='string'?NETFM:'losange',Y=yt-rr;
 if(fm=='carre'){/* ficelle enroulée autour des deux traverses (sans passer dessus-dessous), puis brins tendus dans l'autre sens, un seul brin à chaque fois */
  for(let x=xa;x<=xb+1e-6;x+=pitch){cord(x,-1,x,1);rg(x,-1);rg(x,1)}
  const n=Math.max(1,Math.round(2*Y/pitch)-1);for(let j=1;j<=n;j++){const y=-Y+2*Y*j/(n+1),pts=[];for(let i=0;i<=NS;i++){const t=i/NS,u=(y+Y)/(2*Y);pts.push(P(xa+(xb-xa)*t,y,zr-sag*4*u*(1-u)))}for(let i=0;i<NS;i++)segs.push([pts[i],pts[i+1]])}
  return segs}
 for(let x=xa;x+d<=xb+1e-6;x+=pitch){cord(x,-1,x+d,1);cord(x+d,-1,x,1);[x,x+d].forEach(u=>{rg(u,-1);rg(u,1)});
  /* mailles triangulaires : un brin de plus d'une traverse à l'autre, noué (demi-clé) sur les deux brins qui se croisent */
  if(fm=='tri')cord(x+d/2,-1,x+d/2,1)}
 return segs}
function mkNet(par,name,P,yt,zr,xa,xb,railD,pitch){const segs=netDiamond(P,yt,zr,xa,xb,pitch||60,railD/2+3);if(!segs.length)return null;return mkObj('ph',{segs,d:2.5,kind:'filet'},null,name,'#cfc8b8',[0,0,0],[0,0,0],par)}

/* ----- Table de prépa avec étagère : traverses continues, cadre haut en mi-bois partout, filets haut et bas, contreventement ----- */
/* « mi-bois seuls » : à la place d'un tenon, la traverse et le pied sont entaillés à mi-épaisseur */
const jn=(B,post)=>{if(EXMBO){try{mkMiboisP(B,post,{pc:50});return}catch(er){console.error('mi-bois',er)}}TJ(B,post)};
EXB.cuisine=function(P,a,q){const Lp=q.long,Wp=q.larg,H=q.h,Wc=q.lc||600,ht=q.ht,dc=q.dc,dr=q.dr||70,ty=q.etage=='filet'?'filet':q.etage=='tresse'?'tresse':q.etage=='fendu'?'fendu':'droit',mb=q.asm!='tenons',nbE=Math.max(1,Math.min(6,Math.round(q.nb||3))),both=q.cote=='deux',nbb=Math.max(1,Math.min(3,Math.round(q.nbb||1)));
 if(Lp<800||Wp<400||H<400)throw new Error('Table trop petite.');if(dc<8||dc>20)throw new Error('Diamètre des claies : de 8 à 20 mm.');
 if(ht<H+500)throw new Error('La colonne doit dépasser le plan de travail d’au moins 50 cm.');
 const ep=dr/2,zt=H-ep,x0=60,x1=Lp-60,x2=x1+Wc,xl=x0-Wc,xs=both?xl:x0,yt=(Wp-50)/2,rp=35,ztop=ht-25,e=mb?30:2,pl={},zbs=Array.from({length:nbb},(_,i)=>Math.round(H*(i+1)/(nbb+1)));
 if(zbs[0]<180)throw new Error('Plan de travail trop bas pour autant de plateaux dessous.');
 /* poteaux : 2 pieds côté gauche (hauts s'il y a une colonne de chaque côté), 2 pieds hauts au milieu (table + étagère), 2 montants au bout */
 const NM=x=>x==x0?(both?'central gauche':'gauche'):x==x1?'central':x==x2?'droit':'extrême gauche';
 [[x0,both?ztop+27:zt+(mb?27:70),both?'Pied haut':'Pied'],[x1,ztop+27,'Pied haut'],[x2,ztop+27,'Montant étagère']].concat(both?[[xl,ztop+27,'Montant étagère']]:[]).forEach(([x,top,nm])=>[-1,1].forEach(s=>pl[x+','+s]=bar(`${nm} ${NM(x)} ${s<0?'avant':'arrière'}`,P(x,s*yt,0),P(x,s*yt,top),70,a.id)));
 const post=(x,s)=>pl[x+','+s],td=p=>Math.min(30,Math.round(crossMin(p)/3));
 /* traverses continues d'un bout à l'autre : mi-bois avec les poteaux intermédiaires, tenon dans le dernier */
 const through=(name,z,d,ee)=>[-1,1].map(s=>bar(name,P(xs-rp-ee,s*yt,z),P(x2+rp+2,s*yt,z),d,a.id));
 const top=through('Traverse du plateau (continue)',both?zt:zt,50,both?2:e),lows=zbs.map(z=>through('Traverse basse (continue)',z,40,2));
 const C0=both?bar('Traverse haute (largeur)',P(x0,-yt+25,zt),P(x0,yt-25,zt),50,a.id):bar('Traverse haute (largeur)',P(x0,-yt-rp-e,mb?zt:zt-80),P(x0,yt+rp+e,mb?zt:zt-80),50,a.id),C1=bar('Traverse haute (largeur)',P(x1,-yt+25,zt),P(x1,yt-25,zt),50,a.id);
 [-1,1].forEach((s,i)=>{const L=top[i];
  if(both){try{mkMibois(L,post(x0,s),{pc:50})}catch(er){console.error('mibois poteau gauche',er)}jn(L,post(xl,s));TJ(C0,post(x0,s),{mort:'thru'})}
  else if(mb){try{mkMibois(L,C0,{pc:50})}catch(er){console.error('mibois cadre',er)}try{TJ(post(x0,s),C0,{mort:'thru',d:td(post(x0,s))});drill(L,P(x0,s*yt,zt),[0,0,1],td(post(x0,s))+1,'Mortaise du tenon du pied')}catch(er){console.error('tenon cadre',er)}}
  else{jn(L,post(x0,s));}
  try{mkMibois(L,post(x1,s),{pc:50})}catch(er){console.error('mibois poteau central',er)}
  jn(L,post(x2,s));TJ(C1,post(x1,s),{mort:'thru',d:24});try{drill(L,P(x1,s*yt,zt),[0,1,0],25,'Mortaise du tenon de la traverse de largeur')}catch(er){console.error(er)}
  lows.forEach(lw=>{const B=lw[i];jn(B,post(both?xl:x0,s));if(both){try{mkMiboisP(B,post(x0,s),{pc:50})}catch(er){console.error('mibois bas',er)}}try{mkMiboisP(B,post(x1,s),{pc:50})}catch(er){console.error('mibois bas',er)}jn(B,post(x2,s))})});
 if(!mb&&!both){TJ(C0,post(x0,-1));TJ(C0,post(x0,1))}
 /* plateau du plan de travail : rondins fendus sur les traverses continues */
 deckBuild(P,a,q,{x0,x1,yt,zt,dt:50,rp,pl,dc,nm:'plateau (rondins fendus)',logs:{d:dr,z:H},rails:top});
 /* étagères des colonnes : une étagère prolonge TOUJOURS le plan de travail (mêmes traverses continues), puis nb étagères régulièrement réparties au-dessus */
 const hs=ztop-H;
 if(hs/(nbE+1)<200)throw new Error('Trop d’étagères au-dessus du plan : il faut au moins 20 cm entre deux étagères. Réduisez leur nombre ou augmentez la hauteur de la colonne.');
 const q0ty=ty,croix=(x,z,nm)=>{if(!post(x,-1)||!post(x,1))return;const b=bar('Traverse de largeur ('+nm+')',P(x,-yt-rp-2,z),P(x,yt+rp+2,z),40,a.id);TJ(b,post(x,-1),{mort:'thru',d:22});TJ(b,post(x,1),{mort:'thru',d:22})};
 const colonne=(xa,xb,right)=>{const c2={x0:xa,x1:xb,yt,rp,pl,tall:right?xa:xb};
  [H,...Array.from({length:nbE},(_,i)=>Math.round(H+hs*(i+1)/(nbE+1)))].forEach((z,i)=>{const sh=i==0,ty=sh?q0ty:ovT(q,'e'+i,q0ty),nm=(right?'':'gauche ')+(sh?'étagère au niveau du plan (prolonge le plan de travail)':'étagère '+i),zz=sh?zt:z,
   rl=sh?top:[-1,1].map(s=>{const zr=ty=='fendu'?z-35:z,b=right?bar('Traverse '+nm,P(xa+5,s*yt,zr),P(xb+rp+2,s*yt,zr),50,a.id):bar('Traverse '+nm,P(xa-rp-2,s*yt,zr),P(xb-5,s*yt,zr),50,a.id);TJ(b,post(right?xa:xb,s),{mort:'thru'});TJ(b,post(right?xb:xa,s));return b});
   if(ty=='droit')deckBuild(P,a,q,{...c2,zt:zz,dt:50,dc,nm:nm+' (claies droites)',rails:rl});
   else if(ty=='fendu')fenduDeck(P,a,q,c2,sh?H:z,nm+' (planches fendues)',rl);
   else if(ty=='tresse')weaveDeck(P,a,q,{...c2,zt:zz-35,dt:50,dc,nm:nm+' (claies tressées)',rails:rl,half0:true});
   else{NETFM=ovF(q,'e'+i)||q.fm||'losange';mkNet(newAsm('Filet '+nm,a.id).id,'Filet de ficelle',P,yt,zz,xa+rp+8,xb-rp-8,50);}});
  /* dessus de la colonne : cadre en mi-bois sur les deux côtés, filet dessus */
  topFrame(P,a,q,{x0:xa,x1:xb,y:yt,zt:ztop,dl:50,dc:50,rp,pl,nameL:'Lisse haute étagère',crossZ:ztop-80});
  NETFM=q.fm||'losange';mkNet(newAsm('Filet du haut'+(right?'':' (gauche)'),a.id).id,'Filet de ficelle (haut)',P,yt,ztop,xa+rp+8,xb-rp-8,50)};
 colonne(x1,x2,true);if(both)colonne(xl,x0,false);
 /* plateaux sous le plan : sur les traverses basses continues, sous le plan ET dans la colonne */
 {const dd=q.dessous||'filet',DU=zbs.map((_,k)=>ovT(q,'b'+(k+1),dd)),ln=DU.findIndex(t=>t=='filet');zbs.forEach((zb,k)=>{const du=DU[k],nmk=nbb>1?' '+(k+1):'';
  if(du=='filet'){NETFM=ovF(q,'b'+(k+1))||q.fm||'losange';mkNet(newAsm('Filet du bas'+nmk,a.id).id,'Filet de ficelle (bas)',P,yt,zb,xs+rp+8,x2-rp-8,40);/* la ficelle rapproche les pieds : entretoises de largeur aux deux bouts seulement, sous le filet le plus bas */if(k==ln)[xs,x2].forEach(x=>croix(x,zb-62,'filet du bas'))}
  else if(du=='droit')deckBuild(P,a,q,{x0:xs,x1:x2,yt,zt:zb,dt:40,rp,pl,dc,nm:'plateau du dessous'+nmk+' (claies droites)',rails:lows[k]});
  else if(du=='fendu')fenduDeck(P,a,q,{x0:xs,x1:x2,yt,rp,pl,dc,dt:40},zb+35,'plateau du dessous'+nmk+' (planches fendues)',lows[k])})}
 /* colonne à gauche : on tourne tout l'ensemble de 180° autour de la verticale */
 if(q.cote=='gauche'){const L=piecesOf(a.id),[mn,mx]=bounds(L),cc=[(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,0],R=new THREE.Matrix4().makeTranslation(cc[0],cc[1],0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI)).multiply(new THREE.Matrix4().makeTranslation(-cc[0],-cc[1],0));
  L.forEach(o=>{const M0=new THREE.Matrix4().compose(new THREE.Vector3(...o.pos),new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rot[0]*D,o.rot[1]*D,o.rot[2]*D,'ZYX')),new THREE.Vector3(1,1,1));setMat(o,R.clone().multiply(M0))})}};

/* ----- cotes : longueur du morceau incliné (pieds en X) ----- */
function xDims(a){const w=views.find(v=>v.k=='left');if(!w)return;vdata(w);const f=nrm(DIRS[w.k][1]),h=Math.abs(f[2])>.99?[1,0,0]:nrm(cr(f,[0,0,1])),v=cr(h,f),uv=p=>[dot(p,h),dot(p,v)],legs=piecesOf(a.id).filter(o=>/pied (montant|descendant)/.test(o.name));
 [legs.find(o=>/montant/.test(o.name)),legs.find(o=>/descendant/.test(o.name))].filter(Boolean).forEach((o,i)=>{const ax=axisOf(o);dims.push({id:did++,v:w.id,t:'d',pre:'',a:uv(ax.p0),b:uv(ax.p1),o:(i?-1:1)*14})})}

/* ----- montage : fenêtre d'action montrée à la première occurrence de chaque opération ----- */
function mtWin(s){const T=(MT_TOOLS.find(t=>t[0]==s.tool)||[])[1]||'Opération';let rows=[];
 if(s.kind=='joint'){const ops=[...new Set(s.objs.map(p=>(p.ops||[]).find(q=>q.jid==s.g.jid)).filter(Boolean).map(q=>U(q.lab||'')))],o=(s.g.op.rec||{}).opt||{};rows=['Pièces : '+s.objs.slice(0,3).map(p=>p.name).join(' + '),...ops.slice(0,3)];if(o.d)rows.push('Ø du tenon : '+Math.round(o.d)+' mm');if(o.pc)rows.push('Profondeur : '+Math.round(o.pc)+' %')}
 else{const o=s.objs[0];rows=[o.name+(o.type=='trav'&&o.p?' — Ø '+Math.round(o.p.d)+' × '+Math.round(o.p.L)+' mm':''),s.objs.length>1?s.objs.length+' pièces':''].filter(Boolean)}
 const el=document.createElement('div');el.id='mtw';el.innerHTML=`<b>${esc(T)}</b>${rows.map(r=>`<div>${esc(r)}</div>`).join('')}<button class="p">${s.kind=='joint'?'Appliquer':'Créer'}</button>`;document.body.appendChild(el);return el}
function mtStart(){const tops=Object.values(asms).filter(x=>!x.par);montage(selA!=null?selA:tops.length==1?tops[0].id:0)}

/* ===== Réglage précis des nombres : boutons − / +, flèches (Maj ×10, Alt ×0,1) et molette sur le champ actif ===== */
function pasDe(i){const s=parseFloat(i.step);return isFinite(s)&&s>0?s:1}
function nudge(i,dir,mult){const v=parseFloat(i.value);const base=isFinite(v)?v:0,st=(+i.dataset.pas||pasDe(i))*mult;let n=Math.round((base+dir*st)/st)*st;
 const mn=parseFloat(i.min),mx=parseFloat(i.max);if(isFinite(mn))n=Math.max(mn,n);if(isFinite(mx))n=Math.min(mx,n);
 i.value=String(Math.round(n*1000)/1000);i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}
document.addEventListener('keydown',e=>{const i=e.target;if(!(i instanceof HTMLInputElement)||i.type!='number')return;if(e.key!='ArrowUp'&&e.key!='ArrowDown')return;
 e.preventDefault();nudge(i,e.key=='ArrowUp'?1:-1,e.shiftKey?10:e.altKey?.1:1)},true);
document.addEventListener('wheel',e=>{const i=e.target;if(!(i instanceof HTMLInputElement)||i.type!='number'||document.activeElement!==i)return;
 e.preventDefault();nudge(i,e.deltaY<0?1:-1,e.shiftKey?10:e.altKey?.1:1)},{passive:false,capture:true});
document.getElementById('rp').addEventListener('wheel',e=>{const p=e.currentTarget;if(p.scrollWidth>p.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)&&!e.ctrlKey){e.preventDefault();p.scrollLeft+=e.deltaY}},{passive:false});
function steppers(root){root.querySelectorAll('input[type=number]:not([data-st])').forEach(i=>{i.dataset.st=1;const lb=i.closest('label');if(lb){if(!i.id)i.id='st'+Math.random().toString(36).slice(2,8);lb.htmlFor=i.id}if(/(^|_)jeu$/i.test(i.id)){i.min=0;i.dataset.pas=.05}const w=document.createElement('span');w.className='stp';
 i.parentNode.insertBefore(w,i);w.appendChild(i);[['−',-1],['+',1]].forEach(([t,d])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.tabIndex=-1;b.title=(d>0?'Augmenter':'Diminuer')+' (Maj : ×10)';
  b.onclick=e=>{e.preventDefault();nudge(i,d,e.shiftKey?10:1);i.focus()};d<0?w.insertBefore(b,i):w.appendChild(b)})})}
{const mb=document.getElementById('mb'),sd=document.getElementById('side');const ob=new MutationObserver(()=>{if(mb)steppers(mb);if(sd)steppers(sd)});[mb,sd].forEach(n=>n&&ob.observe(n,{childList:true,subtree:true}))}

/* roue / pincement au-dessus d'un élément posé sur la vue 3D (cotes, poignées, bulles) : on zoome la scène, jamais l'interface de la page */
document.addEventListener('wheel',e=>{const t=e.target;if(!t||!t.closest)return;const c=t.closest('#v,#ov');
 if(!c){if(e.ctrlKey&&t.closest('svg,#sheet,.sheet'))e.preventDefault();return}
 if(t.tagName=='CANVAS'||t.closest('input,select,textarea'))return;
 const cv=c.querySelector('canvas');e.preventDefault();e.stopPropagation();
 if(cv)cv.dispatchEvent(new WheelEvent('wheel',{deltaX:e.deltaX,deltaY:e.deltaY,deltaMode:e.deltaMode,ctrlKey:e.ctrlKey,shiftKey:e.shiftKey,clientX:e.clientX,clientY:e.clientY,bubbles:true,cancelable:true}))},{passive:false,capture:true});
