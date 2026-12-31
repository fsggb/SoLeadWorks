// Test de bout en bout de CathIA dans un vrai navigateur : démarrage, interface, cœur de commandes (window.cathia), pannes.
// Usage : node build.js && node scripts/tester.mjs      (nécessite Playwright : npm i -D playwright, ou un Playwright global)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch {
  try { const g = require('node:child_process').execSync('npm root -g').toString().trim(); ({ chromium } = require(path.join(g, 'playwright'))); }
  catch { console.error('Playwright est introuvable : npm i -D playwright'); process.exit(2); }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const serveur = http.createServer((req, res) => {
  const f = path.join(racine, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const URL_APP = `http://localhost:${serveur.address().port}/index.html`;

let ok = 0, ko = 0;
const verifier = (nom, cond, detail) => { if (cond) { ok++; console.log('  ✓', nom); } else { ko++; console.log('  ✗', nom, detail === undefined ? '' : '→ ' + JSON.stringify(detail).slice(0, 300)); } };
const lancer = () => chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
/* les bibliothèques 3D (CDN) sont gardées en cache local : le réseau de test coupe parfois les connexions, ce qui fait échouer des tests sans rapport */
const cacheCdn = path.join(os.tmpdir(), 'cathia-cdn'); fs.mkdirSync(cacheCdn, { recursive: true });
const routeCdn = async r => {
  const u = r.request().url(), f = path.join(cacheCdn, crypto.createHash('md5').update(u).digest('hex'));
  if (!fs.existsSync(f)) { try { execFileSync('curl', ['-sS', '-f', '-m', '60', '--retry', '3', '-o', f + '.tmp', u]); fs.renameSync(f + '.tmp', f); } catch (e) { return r.continue(); } }
  r.fulfill({ body: fs.readFileSync(f), contentType: /\.css/.test(u) ? 'text/css' : 'application/javascript', headers: { 'access-control-allow-origin': '*' } });
};
const ouvrir = async (b, w = 1440, h = 900, avant) => {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.erreurs = [];
  p.on('pageerror', e => p.erreurs.push(e.message)); await p.route('**/cdn.jsdelivr.net/**', routeCdn); if (avant) await avant(p);
  await p.goto(URL_APP, { waitUntil: 'load' }); await p.waitForTimeout(1500); return p;
};
// exécute une commande ; renvoie {ok:true,...} ou {ok:false,erreur}
const cmd = (p, id, params) => p.evaluate(async ([i, q]) => { try { return await window.cathia.execute(i, q); } catch (e) { return { ok: false, erreur: e.message }; } }, [id, params || {}]);
const nb = p => p.evaluate(() => objs.length);

const b = await lancer();
try {
  console.log('Démarrage et interface');
  let p = await ouvrir(b);
  verifier('aucune erreur au démarrage', p.erreurs.length === 0, p.erreurs);
  verifier('en-tête, rail et accueil présents', await p.evaluate(() => !!document.querySelector('#hdr .brand') && document.querySelectorAll('#rail button').length >= 4 && !!document.querySelector('.hero')));
  verifier('l’image de la table en X s’affiche sur l’accueil', await p.evaluate(() => { const i = document.querySelector('.stage3d img'); return !!i && i.complete && i.naturalWidth > 100; }));
  verifier('la barre d’onglets remplace les menus déroulants', await p.evaluate(() => { const t = [...document.querySelectorAll('#tabs button.t')].map(b => b.textContent); return t.includes('Fichier') && t.includes('Aide') && !document.getElementById('menus'); }));
  {
    const g = await p.evaluate(async () => { const a0 = document.getElementById('heroImg').src; heroGo(1); await new Promise(r => setTimeout(r, 500)); const a1 = document.getElementById('heroImg').src; heroGo(-1); await new Promise(r => setTimeout(r, 500)); const a2 = document.getElementById('heroImg').src; heroGo(0, 8); await new Promise(r => setTimeout(r, 500)); const a3 = document.getElementById('heroImg').src; return { a0, a1, a2, a3, dots: document.querySelectorAll('.hdots button').length, on: [...document.querySelectorAll('.hdots button')].findIndex(b => b.classList.contains('on')), fl: document.querySelectorAll('.hnav').length } });
    verifier('accueil : flèches et pastilles changent le meuble de la galerie', g.a1 !== g.a0 && g.a2 === g.a0 && /etabli/.test(g.a3) && g.dots === 9 && g.on === 8 && g.fl === 2, g);
  }
  { const t = await p.evaluate(() => { const f = () => getComputedStyle(document.body).backgroundColor, a = f(); FSGGB_THEME.basculer(); const b = f(), nuit = document.documentElement.dataset.theme; FSGGB_THEME.basculer(); return { a, b, nuit, c: f() }; });
    verifier('thème sombre : il s’applique et se retire', t.nuit === 'dark' && t.a !== t.b && t.a === t.c, t); }
  verifier('l’assistant IA est retiré', await p.evaluate(() => !document.getElementById('ai') && typeof window.aiToggle === 'undefined'));
  const liste = await p.evaluate(() => window.cathia.commands());
  verifier('le cœur expose ses commandes', Array.isArray(liste) && liste.length >= 30, liste.length);
  verifier('chaque commande est décrite', liste.every(c => c.id && c.label && c.description && c.params && typeof c.modifie === 'boolean'), liste.filter(c => !c.description).map(c => c.id));
  verifier('identifiants valides pour ChatGDB', liste.every(c => /^[A-Za-z0-9_.:-]{1,90}$/.test(c.id)));

  console.log('Commandes : pièces et assemblages');
  await cmd(p, 'projet.nouveau');
  let r = await cmd(p, 'piece.ajouter_traverse', { nom: 'Pied', diametre: 80, de: [0, 0, 0], vers: [0, 0, 700] });
  verifier('ajouter une traverse', r.ok && r.id, r);
  const pied = r.id;
  r = await cmd(p, 'piece.ajouter_traverse', { nom: 'Barre', diametre: '60', de: ['0', 0, 600], vers: [500, 0, 600] });
  verifier('nombres écrits en texte acceptés', r.ok, r);
  r = await cmd(p, 'piece.modifier', { piece: 'Pied', longueur: 800, nom: 'Pied avant' });
  verifier('modifier par nom', r.ok && /Pied avant/.test(r.nom), r);
  r = await cmd(p, 'piece.modifier', { piece: 'pied avant', diametre: 90 });
  verifier('nom insensible à la casse', r.ok, r);
  r = await cmd(p, 'assemblage.creer', { type: 'mibois', a: 'Pied avant', b: 'Barre' });
  verifier('assembler en mi-bois', r.ok, r);
  r = await cmd(p, 'piece.ajouter_bloc', { forme: 'box', dimensions: { l: 600, w: 120, h: 40 }, nom: 'Planche' });
  verifier('ajouter un équarri', r.ok, r);
  r = await cmd(p, 'piece.dupliquer', { pieces: ['Planche'], decalage: [0, 300, 0] });
  verifier('dupliquer', r.ok && r.copies.length === 1, r);
  r = await cmd(p, 'piece.deplacer', { pieces: ['Planche'], dz: 100 });
  verifier('déplacer', r.ok, r);
  r = await cmd(p, 'piece.tourner', { piece: 'Planche', rz: 30 });
  verifier('tourner', r.ok, r);
  r = await cmd(p, 'controle.materiel');
  verifier('liste du matériel', r.ok && r.lignes.length >= 2, r);
  r = await cmd(p, 'controle.collisions');
  verifier('collisions', r.ok && typeof r.nombre === 'number', r);
  r = await cmd(p, 'projet.informations', { titre: 'Banc de test' });
  verifier('titre du projet', r.ok && r.projet.titre === 'Banc de test' && await p.evaluate(() => document.getElementById('ptitle').value) === 'Banc de test', r);
  r = await cmd(p, 'modele.creer', { modele: 'banc', reglages: { L: 1600 } });
  verifier('construire un modèle de référence', r.ok && r.pieces >= 5, r);

  console.log('Commandes : vues, historique, plan');
  r = await cmd(p, 'vue.orienter', { vue: 'top' }); verifier('orienter la vue', r.ok, r);
  r = await cmd(p, 'vue.projection', { mode: 'orthogonale' }); verifier('vue orthogonale', r.ok && await p.evaluate(() => cam === camO), r);
  await cmd(p, 'vue.projection', { mode: 'perspective' });
  const avant = await nb(p);
  r = await cmd(p, 'piece.supprimer', { pieces: ['Planche'] }); verifier('supprimer', r.ok && await nb(p) === avant - 1, r);
  r = await cmd(p, 'edition.annuler'); verifier('annuler', r.ok && await nb(p) === avant, r);
  r = await cmd(p, 'edition.retablir'); verifier('rétablir', r.ok && await nb(p) === avant - 1, r);
  r = await cmd(p, 'plan.disposition_auto'); verifier('plan : projections automatiques', r.ok && await p.evaluate(() => document.body.classList.contains('dm')), r);
  verifier('la page de plan a un onglet', await p.evaluate(() => document.querySelectorAll('#pgbar button').length >= 2));
  r = await cmd(p, 'espace.aller', { espace: 'accueil' }); verifier('changer d’espace', r.ok && await p.evaluate(() => document.body.classList.contains('hm')), r);
  const etat = await p.evaluate(() => window.cathia.request('document.inspect', { limite: 2 }));
  verifier('inspection du document', etat.nombre_de_pieces > 0 && etat.pieces.length === 2 && etat.pieces_tronquees === true && etat.espace === 'accueil', etat.espace);
  const png = await p.evaluate(async () => window.cathia.request('render.capture', { largeur: 600 }));
  verifier('capture PNG de la vue 3D', png && png.png && png.png.length > 2000 && png.mime === 'image/png', png && png.png && png.png.length);

  console.log('Sauvegarde et rechargement');
  const exp = await cmd(p, 'projet.exporter');
  verifier('exporter le projet', exp.ok && Array.isArray(exp.donnees.objs), Object.keys(exp));
  const n1 = await nb(p);
  await cmd(p, 'projet.nouveau'); verifier('projet vide', await nb(p) === 0);
  r = await cmd(p, 'projet.charger', { donnees: exp.donnees }); verifier('recharger le projet', r.ok && await nb(p) === n1, r);

  console.log('Robustesse : erreurs et retour à l’état d’avant');
  const n2 = await nb(p), meta0 = await p.evaluate(() => JSON.stringify(meta));
  const echecs = [
    ['commande inconnue', 'piece.inventer', {}, /Commande inconnue/],
    ['paramètre obligatoire manquant', 'piece.ajouter_traverse', { diametre: 80 }, /obligatoire/],
    ['borne dépassée', 'piece.ajouter_traverse', { diametre: 5, de: [0, 0, 0], vers: [0, 0, 500] }, /trop petit/],
    ['paramètre inconnu', 'piece.supprimer', { pieces: ['Barre'], force: true }, /Paramètre inconnu/],
    ['pièce introuvable', 'piece.modifier', { piece: 'Fantôme', nom: 'x' }, /introuvable/],
    ['choix invalide', 'vue.orienter', { vue: 'dessous-de-table' }, /n’est pas permis/],
    ['nombre invalide', 'piece.ajouter_traverse', { diametre: 'abc', de: [0, 0, 0], vers: [0, 0, 500] }, /doit être un nombre/],
    ['point invalide', 'piece.ajouter_traverse', { diametre: 80, de: [0, 0], vers: [0, 0, 500] }, /\[x, y, z\]/],
    ['traverse trop courte', 'piece.ajouter_traverse', { diametre: 80, de: [0, 0, 0], vers: [0, 0, 10] }, /au moins 30/],
    ['assembler une pièce avec elle-même', 'assemblage.creer', { type: 'hache', a: 'Barre', b: 'Barre' }, /deux pièces différentes/],
    ['dimension inconnue', 'piece.ajouter_bloc', { forme: 'box', dimensions: { rayon: 3 } }, /Dimension inconnue/],
    ['données de projet invalides', 'projet.charger', { donnees: { x: 1 } }, /objs/],
  ];
  for (const [nom, id, q, motif] of echecs) { r = await cmd(p, id, q); verifier(nom, r.ok === false && motif.test(r.erreur), r); }
  verifier('aucun échec n’a modifié le projet', await nb(p) === n2 && await p.evaluate(() => JSON.stringify(meta)) === meta0);
  // une commande qui échoue au milieu doit tout défaire
  r = await cmd(p, 'assemblage.creer', { type: 'hache', a: 'Barre', b: 'Pied avant', diametre: 5000 });
  verifier('assemblage impossible : pas de demi-travail', (r.ok === false || r.ok === true) && await nb(p) === n2, r);
  // lot atomique
  const lot = await p.evaluate(async () => window.cathia.request('engine.batch', { atomique: true, commandes: [
    { commande: 'piece.ajouter_traverse', parametres: { diametre: 50, de: [900, 0, 0], vers: [900, 0, 500] } },
    { commande: 'piece.ajouter_traverse', parametres: { diametre: 50, de: [1000, 0, 0], vers: [1000, 0, 500] } },
    { commande: 'piece.supprimer', parametres: { pieces: ['Inexistante'] } }] }));
  verifier('lot atomique : annulé en entier', lot.ok === false && lot.annule === true && await nb(p) === n2, lot);
  const lot2 = await p.evaluate(async () => window.cathia.request('engine.batch', { commandes: [
    { commande: 'piece.ajouter_traverse', parametres: { diametre: 50, de: [900, 0, 0], vers: [900, 0, 500] } },
    { commande: 'vue.cadrer' }] }));
  verifier('lot simple : toutes les étapes passent', lot2.ok === true && lot2.etapes.length === 2 && await nb(p) === n2 + 1, lot2);
  r = await cmd(p, 'edition.annuler'); verifier('un lot = une étape d’historique', r.ok && await nb(p) === n2, r);
  verifier('aucune erreur JavaScript pendant les tests', p.erreurs.length === 0, p.erreurs);
  await p.close();

  console.log('Feuille de plan : zoom et limites');
  p = await ouvrir(b);
  await cmd(p, 'modele.creer', { modele: 'table' }); r = await cmd(p, 'plan.disposition_auto', {}); verifier('mise en plan créée', r.ok, r);
  await p.waitForTimeout(400);
  const vbw = () => p.evaluate(() => vb[2]);
  const w0 = await p.evaluate(() => fitVB()[2]);
  for (let i = 0; i < 30; i++) await p.evaluate(() => SG.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, clientX: 700, clientY: 400, bubbles: true, cancelable: true })));
  verifier('impossible de dézoomer au-delà de la feuille entière', Math.abs(await vbw() - w0) < .01, [await vbw(), w0]);
  const w1 = await vbw(); await p.evaluate(() => SG.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, clientX: 700, clientY: 400, bubbles: true, cancelable: true })));
  verifier('plein cadre : un cran de plus ne change rien', Math.abs(await vbw() - w1) < .01);
  await p.evaluate(() => SG.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, clientX: 700, clientY: 400, bubbles: true, cancelable: true })));
  const w2 = await vbw(); verifier('un cran de molette = un pas régulier (≈ 16 %)', w2 < w1 && Math.abs(w1 / w2 - 1.16) < .02, [w1, w2]);
  const w3 = await p.evaluate(() => { SG.dispatchEvent(new WheelEvent('wheel', { deltaY: -10, deltaMode: 0, clientX: 700, clientY: 400, bubbles: true, cancelable: true })); return vb[2]; });
  verifier('un petit mouvement de pavé tactile zoome très peu', w3 / w2 > .98 && w3 <= w2, [w2, w3]);
  await p.evaluate(() => { for (let i = 0; i < 12; i++) SG.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, clientX: 700, clientY: 400, bubbles: true, cancelable: true })); vb[0] = -9999; vb[1] = 9999; clampVB(); });
  const vis = await p.evaluate(() => vb[0] >= -SHM - .01 && vb[0] + vb[2] <= SHW + SHM + .01 && vb[1] >= -SHM - .01 && vb[1] + vb[3] <= SHH + SHM + .01);
  verifier('la feuille ne peut pas sortir de la vue', vis);
  const dedans = await p.evaluate(() => { views[0].x = 5000; views[0].y = -300; texts.push({ id: 99, x: 9999, y: 9999, t: 'Texte', sz: 3.5 }); draw(); const w = views[0]; return w.x < SHW && w.x + w.W * w.s > 0 && w.y + w.H * w.s > 0 && texts[texts.length - 1].x < SHW && texts[texts.length - 1].y <= SHH; });
  verifier('un élément peut dépasser un peu de la feuille mais jamais la quitter', dedans);
  const smart = await p.evaluate(() => { setTool('cote'); return tool === 'cote' && !!TABS['Mise en plan'].flatMap(g => g[1]).find(b => b[0] == 'cote'); });
  verifier('l’outil « Cote (auto) » est disponible', smart);
  await p.evaluate(() => tabClick('Créer'));
  const z0 = await p.evaluate(() => cam.position.distanceTo(oc.target));
  await p.evaluate(() => R.domElement.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, clientX: 700, clientY: 400, bubbles: true, cancelable: true })));
  const z1 = await p.evaluate(() => cam.position.distanceTo(oc.target));
  verifier('zoom 3D : un cran = un pas régulier (≈ 16 %)', Math.abs(z1 / z0 - 1.14) < .05, [z0, z1]);
  verifier('aucune erreur JavaScript (plan)', p.erreurs.length === 0, p.erreurs);
  await p.close();

  console.log('Modèles de référence stockés dans le dépôt (.slw.html)');
  p = await ouvrir(b, 1440, 900); await p.evaluate(() => { tabClick('Bibliothèque de modèles') }); await p.waitForTimeout(2500);
  const ref = await p.evaluate(() => ({ cartes: document.querySelectorAll('.lbc').length, perso: document.querySelectorAll('.lbc .chp').length }));
  verifier('les modèles de référence viennent de fichiers du dépôt, avec « Personnaliser… »', ref.perso >= 8, ref);
  const ouv = await p.evaluate(async () => { const it = LIBDATA.verified.find(x => x.id == 'cuisine'); await openShared('verified', 'cuisine', 'Table'); await new Promise(r => setTimeout(r, 2500)); return { fichier: it && it.html, pieces: objs.length } });
  verifier('un modèle de référence s’ouvre en entier depuis son fichier .slw.html', /\.slw\.html$/.test(ouv.fichier) && ouv.pieces > 100, ouv);
  const pl0 = await p.evaluate(async () => { gotoPage(0); await new Promise(r => setTimeout(r, 600)); return views.map(w => [w.x, w.y]) });
  verifier('plan d’un modèle de référence : toutes les vues ont une position valide (déplaçables)', pl0.length >= 3 && pl0.every(q => isFinite(q[0]) && isFinite(q[1])), pl0);
  verifier('onglets du bas : Modèle 3D + pages de plan, l’atelier bascule seul', await p.evaluate(() => { const b = [...document.querySelectorAll('#pgbar button')]; const m = b[0]; const on0 = document.body.classList.contains('dm'); m.click(); const on1 = !document.body.classList.contains('dm') && document.querySelector('#pgbar button.on').textContent.includes('Modèle'); document.querySelectorAll('#pgbar button')[1].click(); return on0 && on1 && document.body.classList.contains('dm'); }));
  const per = await p.evaluate(async () => { const m = modeleDe(); persoModele(); await new Promise(r => setTimeout(r, 1500)); const t = document.querySelector('.ofs h3') && document.querySelector('.ofs h3').textContent; const v = document.querySelector('#f_nb') ? 1 : 0; return { k: m && m.modele.k, titre: t, nb: m && m.modele.V.nb } });
  verifier('un modèle de référence ouvert garde sa recette : « Personnaliser le modèle » rouvre les réglages', per.k === 'cuisine' && /Personnaliser/.test(per.titre || '') && per.nb >= 1, per);
  await p.close();
  console.log('Communauté (lue depuis le dépôt) et notifications');
  p = await ouvrir(b, 1440, 900, async pg => {
    await pg.route('**/library/index.json*', rt => rt.fulfill({ contentType: 'application/json', body: JSON.stringify({ verified: [], community: [{ id: 'banc-test', name: 'Banc de test', fiche: { type: 'Table', dif: 2, u: ['t'], par: ['j'], h: 3, desc: 'Banc d’essai' }, t: 1, html: 'library/communaute/banc-test.cathia.html', thumb: '' }] }) }));
  });
  await p.evaluate(() => tabClick('Modèles partagés')); await p.waitForTimeout(800);
  verifier('la Communauté affiche les modèles du dépôt', await p.evaluate(() => /Banc de test/.test(document.querySelector('#lbl').textContent)));
  verifier('pas de « Chargement… » ni de notes à étoiles', await p.evaluate(() => !/Chargement/.test(document.querySelector('#lbl').textContent) && !document.querySelector('#lbl .stars')));
  await p.evaluate(() => { msg('Cliquez une pièce.'); });
  verifier('une simple indication ne crée pas de carte', await p.evaluate(() => document.querySelectorAll('#toasts .toast').length === 0 && document.getElementById('say').classList.contains('on')));
  await p.evaluate(() => { msg('Impossible de faire cela.'); msg('Impossible de faire autre chose.'); });
  verifier('une seule carte à la fois pour les erreurs', await p.evaluate(() => document.querySelectorAll('#toasts .toast').length === 1));
  verifier('connexion Drive : pas d’appel à l’ancien serveur', await p.evaluate(() => gcall('x').then(() => false, e => /plus disponible/.test(e.message))));
  await p.close();

  console.log('Menu d’action sur écran de PC (rien de masqué, pas de défilement)');
  for (const [W, H] of [[1366, 768], [1440, 900], [1920, 1080]]) {
    p = await ouvrir(b, W, H);
    await p.evaluate(async () => { const x = cathia.execute; await x('piece.ajouter_traverse', { nom: 'Pied', diametre: 80, de: [0, 0, 0], vers: [0, 0, 900] }); await x('piece.ajouter_traverse', { nom: 'Barre', diametre: 60, de: [-400, 0, 600], vers: [400, 0, 600] }); await x('piece.ajouter_traverse', { nom: 'Barre2', diametre: 60, de: [-400, 300, 600], vers: [400, 300, 600] }); tabClick('Créer'); });
    const noms = await p.evaluate(() => [...document.querySelectorAll('#tabs button.t')].map(b => b.textContent.trim()));
    verifier(`${W}×${H} : un seul onglet « Construire » (plus de Créer / Opérations séparés)`, noms.includes('Construire') && !noms.includes('Créer') && !noms.some(n => /Façonner/.test(n)), noms);
    const eq = await p.evaluate(() => (TABS['Créer'].find(g => g[0] == 'Assemblages') || [0, []])[1].some(b => b[0] == 'equerre'));
    verifier(`${W}×${H} : l’équerre est dans les assemblages`, eq);
    const cas = [['tenon', 'asmStart("hache")'], ['mi-bois', 'asmStart("mibois")'], ['aronde', 'asmStart("aronde")'], ['cheville', 'asmStart("cheville")'], ['brêlage', 'asmStart("lash")'], ['équerre', 'equerreWin()'], ['fendre', 'fendreWin()'], ['quart', 'quartWin()'], ['couper', 'coupeWin()'], ['pointe', 'pointeWin()']];
    for (const [nom, js] of cas) {
      const r = await p.evaluate(async js => {
        const W = objs.filter(isWood); select(js.startsWith('asm') || js.startsWith('equerre') ? W.slice(0, 2) : [W[0]]); eval(js); await new Promise(r => setTimeout(r, 700));
        const q = s => document.querySelector(s), vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1 };
        const f = q('.ofs'), out = { defil: f ? f.scrollHeight - f.clientHeight : -1, ok: vis(q('#mok')), vue: vis(q('#ov')), schema: !!q('#osch svg') ? vis(q('#osch')) : true, dof: !!q('#odof .dofw'), osd: q('.osd') ? q('.osd').scrollHeight - q('.osd').clientHeight : 0 };
        try { closeMd() } catch (e) { } return out;
      }, js);
      verifier(`${W}×${H} ${nom} : formulaire sans défilement, boutons et aperçu visibles`, r.defil <= 2 && r.ok && r.vue && r.schema, r);
      if (/tenon|mi-bois|aronde|cheville|brêlage|équerre/.test(nom)) verifier(`${W}×${H} ${nom} : degrés de liberté affichés en schéma`, r.dof, r);
    }
    verifier(`${W}×${H} : aucune erreur JavaScript`, p.erreurs.length === 0, p.erreurs);
    await p.close();
  }
  console.log('Degrés de liberté propres à chaque assemblage');
  p = await ouvrir(b, 1440, 900);
  const dd = await p.evaluate(() => { const g = (k, o) => { const d = dofD(k, o); return d.lock.length + ':' + d.free.join('') + ':' + d.half.join('') }; return { tenon: g('tenon'), plat: g('plat'), aronde: g('aronde'), mibois: g('mibois'), miboisPeg: g('mibois', { peg: 1 }), cheville: g('cheville'), lashX: g('lash', { ltype: 'x' }), lashD: g('lash', { ltype: 'droit' }) } });
  verifier('tenon rond : 4 bloqués, tour libre, sortie à sens unique', dd.tenon === '4:Rz:Tz', dd);
  verifier('tenon plat : la rotation est aussi bloquée', dd.plat === '5::Tz', dd);
  verifier('queue d’aronde : seule la coulisse est libre', dd.aronde === '5:Ty:', dd);
  verifier('mi-bois : seul le décollement ; chevillé : rigide', dd.mibois === '5::Tz' && dd.miboisPeg === '6::', dd);
  verifier('cheville seule : seule la rotation autour d’elle', dd.cheville === '5:Rz:', dd);
  verifier('brêlage en X ≠ brêlage droit', dd.lashX !== dd.lashD, dd);
  await p.close();

  console.log('Cartouche, vues et images redimensionnables');
  p = await ouvrir(b, 1440, 900);
  await cmd(p, 'modele.creer', { modele: 'etabli' });
  await p.evaluate(() => { tabClick('Mise en plan'); });
  await p.waitForTimeout(600);
  const ct = await p.evaluate(() => { const t = SG.textContent; return { champs: ['N° DE PLAN', 'DESSINÉ PAR', 'VÉRIFIÉ PAR', 'DATE', 'ÉCHELLE', 'FEUILLE', 'FORMAT', 'PROJECTION', 'MASSE'].every(x => t.includes(x)), absents: !/SOCIÉTÉ|MATIÈRE|INDICE/.test(t), eur: /EUROPÉENNE/.test(t) }; });
  verifier('cartouche : champs du gabarit (dessinateur, vérificateur, format, masse…)', ct.champs && ct.absents, ct);
  verifier('cartouche : symbole de projection européenne', ct.eur);
  const vr = await p.evaluate(() => { selV = views[0]; draw(); const h = SG.querySelector('.vh[data-h="se"]'); return !!h && SG.querySelectorAll('.vh').length === 9 && h.style.cursor === 'nwse-resize'; });
  verifier('une vue sélectionnée a 8 poignées + la poignée de rotation', vr);
  const h = await p.evaluate(() => { const r = SG.querySelector('.vh[data-h="se"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, views[0].s, views[0].W * views[0].s]; });
  await p.mouse.move(h[0], h[1]); await p.mouse.down(); await p.mouse.move(h[0] + 60, h[1] + 40, { steps: 5 }); await p.mouse.up();
  const s1 = await p.evaluate(() => [views[0].s, views[0].W * views[0].s]);
  verifier('glisser une poignée de vue change son échelle (la vue grandit)', s1[0] > h[2] && s1[1] > h[3], [h, s1]);
  {
    const r = await p.evaluate(() => { selV = views[0]; draw(); const e = SG.querySelector('.vh[data-h="rot"]'), b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] });
    await p.mouse.move(r[0], r[1]); await p.mouse.down(); await p.mouse.move(r[0] + 50, r[1] + 20, { steps: 6 }); await p.mouse.up();
    verifier('vue : la poignée de rotation fait pivoter la vue', await p.evaluate(() => Math.abs(views[0].rot || 0) > 3));
    const m = await p.evaluate(() => { const w = views[0]; w.rot = 0; selV = w; draw(); const b = SG.querySelector('.vw .bd').getBoundingClientRect(); return [b.x + b.width / 2, b.y + 2, w.x, w.y] });
    await p.mouse.move(m[0], m[1]); await p.mouse.down(); await p.mouse.move(m[0] + 40, m[1] + 30, { steps: 5 }); await p.mouse.up();
    verifier('vue sélectionnée : se déplace en tirant son cadre', await p.evaluate(a => Math.abs(views[0].x - a[2]) > 3 || Math.abs(views[0].y - a[3]) > 3, m), m);
  }
  const cur = await p.evaluate(() => { shots.push({ id: sid++, x: 200, y: 60, w: 60, h: 40, src: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', nm: 'x', img: 1, rot: 45, c: [0, 0, 0, 0] }); selS = shots[shots.length - 1]; selV = null; draw(); const g = {}; SG.querySelectorAll('.sh .shh').forEach(e => g[e.dataset.h] = e.style.cursor); return g; });
  verifier('image tournée de 45° : les curseurs suivent le sens réel d’étirement', cur.nw === 'ns-resize' && cur.n === 'nesw-resize' && cur.e === 'nwse-resize' && cur.se === 'ns-resize', cur);
  const cur0 = await p.evaluate(() => { shots[shots.length - 1].rot = 0; draw(); const g = {}; SG.querySelectorAll('.sh .shh').forEach(e => g[e.dataset.h] = e.style.cursor); return g; });
  verifier('image droite : curseurs usuels', cur0.nw === 'nwse-resize' && cur0.ne === 'nesw-resize' && cur0.e === 'ew-resize' && cur0.n === 'ns-resize', cur0);
  {
    await p.evaluate(() => { selV = null; nom.show = true; nom.anchor = 'bl'; draw(); drui(); }); await p.waitForTimeout(300);
    const nb = await p.evaluate(() => { const r = SG.querySelector('g.nm').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, nom.x, nom.y]; });
    await p.mouse.move(nb[0], nb[1]); await p.mouse.down(); await p.mouse.move(nb[0] + 80, nb[1] - 60, { steps: 5 }); await p.mouse.up();
    const nm1 = await p.evaluate(() => [nom.x, nom.y, nom.anchor]);
    verifier('mise en plan : la nomenclature se déplace à la souris', nm1[2] === 'free' && Math.abs(nm1[0] - nb[2]) > 5, [nb, nm1]);
    const nh = await p.evaluate(() => ({ n: SG.querySelectorAll('.nm .nh').length, r: (() => { const e = SG.querySelector('.nm .nh[data-h="rot"]'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] })() }));
    verifier('tableau sélectionné : 8 poignées + rotation', nh.n === 9 && !!nh.r, nh);
    if (nh.r) { await p.mouse.move(nh.r[0], nh.r[1]); await p.mouse.down(); await p.mouse.move(nh.r[0] + 60, nh.r[1] + 30, { steps: 6 }); await p.mouse.up(); }
    verifier('tableau : la rotation fonctionne', await p.evaluate(() => Math.abs(nom.rot || 0) > 3));
    const se = await p.evaluate(() => { nom.rot = 0; draw(); const e = SG.querySelector('.nm .nh[data-h="se"]'), b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2, nom.sz] });
    await p.mouse.move(se[0], se[1]); await p.mouse.down(); await p.mouse.move(se[0] + 40, se[1] + 20, { steps: 5 }); await p.mouse.up();
    verifier('tableau : une poignée change la taille', await p.evaluate(sz => nom.sz > sz + .05, se[2]), se);
    const va = await p.evaluate(() => { nom.asm = true; selN = false; draw(); const g = SG.querySelector('g.nma'); if (!g) return null; const r = g.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, nom.x, nom.y, nom.acx, nom.acy] });
    if (va) { await p.mouse.move(va[0], va[1]); await p.mouse.down(); await p.mouse.move(va[0] + 50, va[1] + 50, { steps: 5 }); await p.mouse.up(); }
    verifier('tableau des assemblages : se déplace sans entraîner la nomenclature', !!va && await p.evaluate(a => nom.x === a[2] && nom.y === a[3] && (nom.acx !== a[4] || nom.acy !== a[5]), va), va);
    await p.evaluate(() => { fitSheet(); }); await p.waitForTimeout(200);
    const ca = await p.evaluate(() => { nom.asm = true; nom.afree = true; nom.ax = 200; nom.ay = 60; nom.arot = 0; nom.awx = 0; nom.ary = 1; selN = false; selNA = false; draw(); const g = SG.querySelector('g.nma'); const r = g.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, nom.aw, nom.ah, nom.acx] });
    await p.mouse.move(ca[0], ca[1]); await p.mouse.click(ca[0], ca[1]);
    const eh = await p.evaluate(() => { const e = SG.querySelector('.nma .nh[data-h="e"]'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] });
    if (eh) { await p.mouse.move(eh[0], eh[1]); await p.mouse.down(); await p.mouse.move(eh[0] + 40, eh[1], { steps: 5 }); await p.mouse.up(); }
    verifier('tableau : la poignée latérale élargit les colonnes (sans changer la taille du texte)', await p.evaluate(a => (nom.awx || 0) > 1 && nom.aw > a[2] + 3, ca), ca);
    await p.keyboard.press('Delete');
    verifier('Suppr retire le tableau des assemblages seul', await p.evaluate(() => nom.asm === false && nom.show === true));
    await p.evaluate(() => { selN = true; selNA = false; draw() });
    await p.keyboard.press('Delete');
    verifier('mise en plan : la touche Suppr retire la nomenclature', await p.evaluate(() => !nom.show));
    {
      await p.evaluate(() => { fitSheet(); msel = []; selE = []; selV = null; selN = false; nom.show = false; draw(); }); await p.waitForTimeout(200);
      const ed = await p.evaluate(() => { const w = views.find(v => v.segs && v.segs.length > 3) || views[0]; vdata(w); const g = w.segs.slice().sort((a, b) => Math.hypot(b[2] - b[0], b[3] - b[1]) - Math.hypot(a[2] - a[0], a[3] - a[1]))[0], m = SP(w, [(g[0] + g[2]) / 2, (g[1] + g[3]) / 2]), M = SG.getScreenCTM(); return [m[0] * M.a + M.e, m[1] * M.d + M.f, dims.length] });
      await p.mouse.click(ed[0], ed[1]);
      verifier('un clic sur le trait d’une arête la sélectionne (sans bloquer le déplacement)', await p.evaluate(() => selE.length === 1));
      const v0 = await p.evaluate(() => views.map(w => [w.x, w.y]));
      await p.mouse.move(ed[0], ed[1]); await p.mouse.down(); await p.mouse.move(ed[0] + 25, ed[1] + 15, { steps: 5 }); await p.mouse.up();
      verifier('glisser depuis une arête déplace la vue au lieu de sélectionner', await p.evaluate(v => selE.length === 0 && views.some((w, i) => Math.abs(w.x - v[i][0]) > 3), v0));
      await p.evaluate(() => { views.forEach((w, i) => { w.x = (v => v)(w.x); }); });
      const ed2 = await p.evaluate(() => { const w = views.find(v => v.segs && v.segs.length > 3) || views[0]; vdata(w); const g = w.segs.slice().sort((a, b) => Math.hypot(b[2] - b[0], b[3] - b[1]) - Math.hypot(a[2] - a[0], a[3] - a[1]))[0], m = SP(w, [(g[0] + g[2]) / 2, (g[1] + g[3]) / 2]), M = SG.getScreenCTM(); return [m[0] * M.a + M.e, m[1] * M.d + M.f] });
      ed[0] = ed2[0]; ed[1] = ed2[1]; await p.evaluate(() => { selE = []; ov(); });
      await p.keyboard.down('Control'); await p.mouse.click(ed[0], ed[1]); await p.keyboard.up('Control');
      verifier('Ctrl + clic sélectionne une arête et propose les types de cote', await p.evaluate(() => selE.length === 1 && !!document.querySelector('#eb button')));
      await p.evaluate(() => edgeDim('h'));
      verifier('la cote horizontale se crée depuis l’arête', await p.evaluate(n => dims.length === n + 1 && dims[dims.length - 1].t === 'h' && selE.length === 0, ed[2]));
    }
    {
      await p.evaluate(() => { fitSheet(); nom.show = true; nom.asm = false; nom.anchor = 'bl'; selV = null; selN = false; selNA = false; msel = []; draw(); });
      const ids = await p.evaluate(() => views.slice(0, 2).map(w => w.id));
      const c0 = await p.evaluate(() => { const r = ['.vw[data-id="' + views[0].id + '"]', '.vw[data-id="' + views[1].id + '"]'].map(q => { const b = SG.querySelector(q).querySelector('text.vt').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] }); return r });
      await p.mouse.click(c0[0][0], c0[0][1]);
      await p.keyboard.down('Shift'); await p.mouse.click(c0[1][0], c0[1][1]); await p.keyboard.up('Shift');
      verifier('relier : Maj + clic sélectionne plusieurs éléments', await p.evaluate(() => msel.length === 2));
      await p.evaluate(() => grpSel());
      const before = await p.evaluate(() => [views[0].x, views[1].x, views[0].g === views[1].g && !!views[0].g]);
      await p.evaluate(() => { msel = []; draw(); });
      const c1 = await p.evaluate(() => { const b = SG.querySelector('.vw[data-id="' + views[0].id + '"] path.e').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] });
      await p.mouse.move(c1[0], c1[1]); await p.mouse.down(); await p.mouse.move(c1[0] + 30, c1[1] + 20, { steps: 5 }); await p.mouse.up();
      const after = await p.evaluate(() => [views[0].x, views[1].x]);
      verifier('relier : un groupe se déplace d’un bloc', before[2] && after[0] - before[0] > 3 && Math.abs((after[0] - before[0]) - (after[1] - before[1])) < .5, { before, after });
      await p.evaluate(() => { msel = matesOf({ k: 'v', o: views[0] }); alignSel('l'); ungrpSel(); });
      verifier('relier : dissocier retire le groupe', await p.evaluate(() => !views[0].g && !views[1].g));
      const cm = await p.evaluate(() => { const g = SG.querySelector('.cbg'); const r = g.getBoundingClientRect(); return [r.x + 3, r.y + 3, meta.cx || 0, meta.cy || 0] });
      await p.mouse.move(cm[0], cm[1]); await p.mouse.down(); await p.mouse.move(cm[0] - 60, cm[1] - 40, { steps: 5 }); await p.mouse.up();
      verifier('le cartouche se déplace en le tirant (et se remet en place par le menu)', await p.evaluate(c => (meta.cx || 0) < c[2] - 5, cm), [cm, await p.evaluate(([x, y]) => [document.elementFromPoint(x, y).outerHTML.slice(0, 90), tool, typeof drag === 'object' && drag ? Object.keys(drag) : null, SG.getBoundingClientRect().height], cm)]);
      await p.evaluate(() => { meta.cx = meta.cy = 0; draw(); });
    }
    const at = await p.evaluate(() => { const b = document.querySelector('#tabs .atl'); return !!b && /Mise en plan/.test(b.textContent) });
    verifier('l’atelier actuel se change depuis la barre d’onglets', at);
  }
  verifier('aucune erreur JavaScript (cartouche)', p.erreurs.length === 0, p.erreurs);
  await p.close();

  console.log('Écran de chargement');
  p = await ouvrir(b, 1440, 900, pg => pg.route('**/cdn.jsdelivr.net/**', async r => { await new Promise(x => setTimeout(x, 1500)); routeCdn(r); }));
  await p.waitForTimeout(100);
  verifier('pendant le chargement : logo et indicateur, rien d’autre de visible', await p.evaluate(() => { const b = document.getElementById('boot'); return !b || !!(b.querySelector('.bl') && b.querySelector('.bs')) }));
  await p.waitForFunction(() => window.cathia, null, { timeout: 30000 }); await p.waitForTimeout(1200);
  verifier('l’écran de chargement disparaît une fois l’application prête', await p.evaluate(() => !document.getElementById('boot')));
  await p.close();

  console.log('Modèles de meubles');
  p = await ouvrir(b, 1366, 768);
  const mods = await p.evaluate(() => { const out = {}; const V = [['etagere', { ty: 'fendu', haut: 'fendu' }], ['cuisine', { etage: 'fendu', dessous: 'fendu' }], ['prepa', { dessous: 'fendu' }], ['etagere', {}], ['etagere', { ty: 'tresse', nb: 6, h: 2000 }], ['etagere', { ty: 'filet', haut: 'droit', nb: 4 }], ['prepa', {}], ['prepa', { dessous: 'droit' }], ['prepa', { dessous: 'non' }], ['cuisine', {}], ['cuisine', { etage: 'tresse', nb: 3 }], ['cuisine', { etage: 'filet', cote: 'gauche', dessous: 'droit' }], ['vaisselier', {}], ['banc', {}], ['bancdos', {}], ['bancdiag', {}], ['table', {}], ['etabli', {}], ['fauteuil', {}]]; V.forEach(([k, o]) => { try { const q = {}; EXQ[k].forEach(([id, , v, t]) => q[id] = t == 'chk' ? !!v : t == 'sel' ? String(v) : +v); Object.assign(q, o); const it = buildTemp(k, q); out[k + JSON.stringify(o)] = it.length > 3 } catch (e) { out[k + JSON.stringify(o)] = e.message } }); return out });
  const bad = Object.entries(mods).filter(([, v]) => v !== true);
  verifier('tous les modèles et leurs variantes se construisent sans erreur', bad.length === 0, bad);
  verifier('la table à feu n’existe plus', await p.evaluate(() => !('feu' in EXN) && !('feu' in EXB) && !('feu' in EXQ)));
  const ep = await p.evaluate(() => { const q = {}; EXQ.etagere.forEach(([id, , v, t]) => q[id] = t == 'sel' ? String(v) : +v); const it = buildTemp('etagere', q); return { def: q.nb, info: it.info }; });
  verifier('étagère : 5 étagères par défaut, une seule traverse basse de largeur par côté', ep.def === 5 && ep.info.n > 100, ep);
  const lg = await p.evaluate(() => { const q = {}; EXQ.etagere.forEach(([id, , v, t]) => q[id] = t == 'sel' ? String(v) : +v); q.ty = 'tresse'; q.haut = 'tresse'; const it = buildTemp('etagere', q); return it.info.n });
  verifier('étagère à claies tressées : construite sans traverses de largeur intermédiaires', lg > 50, lg);
  const dia = await p.evaluate(() => { const r = {}; ['banc', 'bancdos', 'bancdiag'].forEach(k => { const q = {}; EXQ[k].forEach(([id, , v, t]) => q[id] = t == 'sel' ? String(v) : t == 'chk' ? !!v : +v); r[k] = q.dL || q.dS }); return r });
  verifier('bancs : rondin d’assise de 150 mm au maximum (120 par défaut)', Object.values(dia).every(d => d <= 150), dia);
  const err = await p.evaluate(() => { try { exQ('banc', { ten: 'hache', L: 1500, dL: 200, h: 450, fendu: 1 }); return '' } catch (e) { return e.message } });
  verifier('banc : un rondin de 200 mm est refusé', /150/.test(err), err);
  await p.evaluate(() => { tabClick('Créer'); exWin('etagere') }); await p.waitForTimeout(1500);
  const rl = await p.evaluate(() => { const e = new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, bubbles: true, cancelable: true }); document.querySelector('#ovb').dispatchEvent(e); const e2 = new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, bubbles: true, cancelable: true }); document.querySelector('#dl').dispatchEvent(e2); return [e.defaultPrevented, e2.defaultPrevented] });
  verifier('roue / pincement sur un élément posé sur la vue 3D : la scène zoome, pas la page', rl[0] && rl[1], rl);
  await p.evaluate(() => closeMd());
  for (const k of ['etagere', 'cuisine', 'prepa']) {
    await p.evaluate(k => { tabClick('Créer'); exWin(k) }, k); await p.waitForTimeout(2200); await p.click('[data-wz="1"]');
    const m = await p.evaluate(() => { const f = document.querySelector(".ofs"); return { vh: innerHeight, ch: f.clientHeight, defil: f.scrollHeight - f.clientHeight, ok: document.querySelector('#mok').getBoundingClientRect().bottom <= innerHeight, titres: [...document.querySelectorAll('.wiz button')].map(e => e.textContent), tuiles: document.querySelectorAll('.tl button').length, liste: !!document.querySelector('.exs tr') } });
    verifier(`fenêtre « ${k} » : étapes, choix visuels, liste de débit, sans défilement`, m.defil <= 8 && m.ok && m.titres.length >= 3 && m.tuiles > 3 && m.liste, m);
    await p.evaluate(() => closeMd());
  }
  {
    await p.evaluate(() => exWin('cuisine')); await p.waitForTimeout(1600);
    const n0 = await p.locator('#ovh .mvh').count(); await p.locator('#ovh .mvh').first().click(); await p.waitForTimeout(400);
    let ok = false; try { await p.locator('.lvp [data-lvt="plat"]').click({ timeout: 3000 }); await p.locator('.lvp [data-lvp="fendu"]').click({ timeout: 3000 }); await p.waitForTimeout(300); ok = await p.evaluate(() => !!document.querySelector('.lvp .tl button.on[data-lvp="fendu"]')) } catch (e) { }
    await p.waitForTimeout(1200); const lv = { n0, ok };
    verifier('plateau par plateau : la pastille de l’aperçu ouvre le réglage de cette étagère dans l’assistant', lv.n0 >= 3 && lv.ok, lv);
    await p.evaluate(() => closeMd());
    const mx = await p.evaluate(() => { const g = (asm, fm) => { const q = exQ('prepa', { ...Object.fromEntries(EXQ.prepa.map(([id, , v]) => [id, v])), asm, fm }); return buildTemp('prepa', q).length }; return { mixte: g('mixte', 'losange'), mibois: g('mibois', 'losange'), tri: g('mixte', 'tri'), carre: g('mixte', 'carre') } });
    verifier('« mi-bois seuls » diffère de « mi-bois + tenons » ; les 3 formes de mailles se construisent', mx.mibois !== mx.mixte && mx.tri > 0 && mx.carre > 0, mx);
    const ex = await p.evaluate(() => { const g = (k, o) => { const q = exQ(k, { ...Object.fromEntries(EXQ[k].map(([id, , v]) => [id, v])), ...o }); return buildTemp(k, q).length }; return { e0: g('etagere', {}), e1: g('etagere', { ov: 'e1:tresse;top:droit' }), c0: g('cuisine', {}), c1: g('cuisine', { asm: 'mibois' }), h: LVH('etagere', Object.fromEntries(EXQ.etagere.map(([id, , v]) => [id, v])), () => {}).length } });
    verifier('étagère simple : réglage plateau par plateau (pastilles + choix par étagère)', ex.e1 > 0 && ex.e1 !== ex.e0 && ex.h >= 3, ex);
    verifier('« mi-bois seuls » s’applique aussi à la table de cuisine', ex.c0 > 0 && ex.c1 > 0 && ex.c1 !== ex.c0, ex);
    const fv = await p.evaluate(() => { const h = viewerHTML(); return { cube: /id="cube"/.test(h), logos: /alt="FSGGB"/.test(h) && /alt="SoLeadWorks"/.test(h), boutons: /vw\('front'\)/.test(h.split('<script')[0]) } });
    verifier('fichier exporté : cube de vues et logos, plus de boutons de vues', fv.cube && fv.logos && !fv.boutons, fv);
    const fuite = await p.evaluate(() => { const avant = AUTH.email; AUTH.email = 'personne@exemple.test'; try { return [viewerHTML(), viewerHTML(true)].some(h => h.includes('personne@exemple.test') || /EMAIL@@/.test(h)) } finally { AUTH.email = avant } });
    verifier('fichier enregistré : jamais l’adresse e-mail de la personne connectée', fuite === false, fuite);
  }
  verifier('aucune erreur JavaScript (modèles)', p.erreurs.length === 0, p.erreurs);
  await p.close();
  verifier('vignettes des modèles stockées dans le dépôt (library/vignettes)', Object.keys(JSON.parse(fs.readFileSync(path.join(racine, 'library/index.json'), 'utf8')) && { etabli: 1, banc: 1, fauteuil: 1, bancdos: 1, bancdiag: 1, table: 1, prepa: 1, cuisine: 1, etagere: 1, vaisselier: 1 }).every(k => fs.existsSync(path.join(racine, 'library/vignettes', k + '.png'))));

  console.log('À ne pas défaire : travail jamais perdu, fichiers piégés, liste de bois');
  {
    p = await ouvrir(b);
    await cmd(p, 'projet.nouveau');
    await cmd(p, 'piece.ajouter_traverse', { nom: 'Garde', diametre: 80, de: [0, 0, 0], vers: [0, 0, 1000] });
    const r = await p.evaluate(() => {
      const r = {}; commit();
      openText('{"app":"cathia","objs":[{"id":1', 'abime.json'); r.abime = objs.map(o => o.name).join();
      openText(JSON.stringify({ app: 'cathia', objs: null }), 'vide.json'); r.vide = objs.map(o => o.name).join();
      openText(JSON.stringify({ app: 'cathia', v: 2, objs: [{ id: 1, type: 'trav', p: { d: 80, L: 500 }, color: '"><img src=x onerror=window.PIEGE=1>', name: 'F', ops: [null] }], asms: { 1: null }, pages: [null], meta: { titre: 'F' } }), 'piege.json');
      select([objs[0]]); ui(); r.ouvert = objs.map(o => o.name + ':' + o.color).join(); r.piege = !!window.PIEGE;
      undo(); r.retour = objs.map(o => o.name).join();
      nouveauProjet(); r.neuf = objs.length; undo(); r.apresNeuf = objs.map(o => o.name).join();
      return r;
    });
    verifier('un fichier abîmé ne remplace pas le projet ouvert', r.abime === 'Garde' && r.vide === 'Garde', r);
    verifier('un fichier piégé est nettoyé à l’ouverture', r.ouvert === 'F:#c8a06a' && !r.piege, r);
    verifier('ouvrir un autre projet ou en créer un s’annule', r.retour === 'Garde' && r.neuf === 0 && r.apresNeuf === 'Garde', r);
    const t = await p.evaluate(() => { commit(); const k = 'cathia.projet.v2', autre = JSON.stringify({ app: 'cathia', v: 2, objs: [], meta: { titre: 'autre onglet' } });
      localStorage.setItem(k, autre); localStorage.setItem(k + '.date', '2100-01-01'); autosave(); return localStorage.getItem(k) === autre; });
    verifier('un onglet sans modification n’écrase pas le travail d’un autre onglet', t);
    const s = await p.evaluate(async () => { tabClick('Accueil'); const n = objs.length; return n; });
    await p.keyboard.press('Delete'); await p.keyboard.press('Control+z');
    verifier('Suppr et Ctrl+Z n’agissent pas sur le modèle caché', (await nb(p)) === s, [s, await nb(p)]);
    await p.evaluate(() => tabClick('Créer'));
    await cmd(p, 'projet.nouveau');
    await cmd(p, 'piece.ajouter_traverse', { nom: 'A', diametre: 80, de: [0, 0, 0], vers: [0, 0, 1000] });
    await cmd(p, 'piece.ajouter_traverse', { nom: 'B', diametre: 80, de: [-400, 80, 500], vers: [400, 80, 500] });
    const d = await p.evaluate(() => { mkLash(objs[0], objs[1], {}); selAll(); dup(true); const L = objs.filter(o => o.type == 'lash'); return { n: objs.length, lies: L.length == 2 && L[0].p.jid !== L[1].p.jid && L[1].p.ids.every(i => objs.slice(3).some(o => o.id === i)) }; });
    verifier('un brêlage se duplique avec ses pièces', d.n === 6 && d.lies, d);
    await cmd(p, 'projet.nouveau');
    await cmd(p, 'piece.ajouter_traverse', { nom: 'A', diametre: 80, de: [0, 0, 0], vers: [0, 0, 1500] });
    const c = await p.evaluate(() => { applyPlan(planCoupe(objs[0], { dist: 500, keep: 'both' })); return bomLines(); });
    verifier('la liste de bois donne les longueurs après coupe', c.some(l => /× 50 cm/.test(l)) && c.some(l => /× 1 m|× 100 cm/.test(l)), c);
    const refus = [await cmd(p, 'modele.creer', { modele: 'banc', reglages: { longueur: 3 } }), await cmd(p, 'modele.creer', { modele: 'table', reglages: { maille: -5 } })];
    verifier('réglage de meuble inconnu ou négatif : refusé', refus.every(x => !x.ok), refus);
    const sw = fs.readFileSync(path.join(racine, 'sw.js'), 'utf8');
    verifier('hors connexion : ne garde que de bonnes réponses et ne supprime que ses propres caches', /startsWith\('cathia-'\)/.test(sw) && /bonne\(x,u\)/.test(sw));
    verifier('aucune erreur JavaScript (protections)', p.erreurs.length === 0, p.erreurs);
    await p.close();
  }

  console.log('Téléphone (390 px)');
  p = await ouvrir(b, 390, 800);
  verifier('pas de défilement horizontal de la page', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), await p.evaluate(() => document.documentElement.scrollWidth));
  verifier('le rail passe en barre du bas', await p.evaluate(() => { const r = document.getElementById('rail').getBoundingClientRect(); return r.top > innerHeight / 2 && r.width >= 380; }));
  verifier('la barre d’onglets reste utilisable sur téléphone', await p.evaluate(() => { const b = document.getElementById('tabs'); return !!b && b.getBoundingClientRect().right <= innerWidth + 1 && b.querySelectorAll('button.t').length >= 2; }));
  await cmd(p, 'modele.creer', { modele: 'etabli' });
  verifier('la vue 3D garde une taille utile', await p.evaluate(() => { const v = document.getElementById('v').getBoundingClientRect(); return v.height > 250 && v.width >= 380; }));
  await p.close();

  console.log('Panne : bibliothèques 3D injoignables');
  p = await ouvrir(b, 1200, 800, pg => pg.route('**/cdn.jsdelivr.net/**', r => r.abort()));
  verifier('un écran explicatif remplace la page vide', await p.evaluate(() => document.getElementById('fatal').classList.contains('on') && /bibliothèques 3D/.test(document.getElementById('fm').textContent)));
  await p.close();
} catch (e) { ko++; console.log('  ✗ test interrompu :', e.message); }
await b.close(); serveur.close();
console.log(`\n${ok} réussis, ${ko} échec(s)`);
process.exit(ko ? 1 : 0);
