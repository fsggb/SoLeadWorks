// build : src/shell.html + src/style.css + scripts -> index.html (JS minifié sans commentaires, // protégés)
// Ordre des scripts : l'interface d'abord (elle ne dépend de rien au chargement), puis le moteur, les compléments, le cloud, et le cœur en dernier.
const fs=require('fs'),cp=require('child_process'),path=require('path');
const d=__dirname,rd=f=>fs.readFileSync(path.join(d,'src',f),'utf8');
const css=(rd('couleurs.css')+rd('style.css')).replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s*\n\s*/g,'\n').trim();
const logo=(/const LOGO_SW='([^']+)'/.exec(rd('logo.js'))||[])[1]||'';
const shell=rd('shell.html').replace('/*@STYLE@*/',()=>css).replace('@LOGO@',()=>logo).replace('/*@THEME@*/',()=>rd('theme.js').replace(/^\s*\/\/.*\n/gm,''));
const FILES=['logo.js','ui.js','app.js','extra.js','cloud.js','core.js'];
const r=cp.spawnSync('npx',['-y','esbuild','--minify-whitespace','--charset=utf8','--log-level=warning'],{input:Buffer.concat(FILES.map(f=>Buffer.from(rd(f)+'\n'))),shell:true,maxBuffer:1<<28});
if(r.status!==0){console.error(String(r.stderr));process.exit(1)}
let js=String(r.stdout).replace(/:\/\//g,':\\/\\/').replace(/<\/script/gi,'<\\/script');
if(/\/\*/.test(js))console.warn('ATTENTION : séquence /* restante dans le JS');
fs.writeFileSync(path.join(d,'index.html'),shell+js+'\n</script>\n<script src="/intranet/scouthub-client.js" data-app="CathIA"></script>\n</body></html>\n');
fs.writeFileSync(path.join(d,'.chk.js'),js);
cp.execSync('node --check .chk.js',{cwd:d,stdio:'inherit'});fs.unlinkSync(path.join(d,'.chk.js'));
console.log('index.html',(fs.statSync(path.join(d,'index.html')).size/1024|0)+' Ko');
