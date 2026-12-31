"""Bundle the tablet activities for a single-file local preview."""
from base64 import b64encode
from pathlib import Path
import re
root=Path(__file__).resolve().parent
docs=root/'docs'
def data(name,mime):
    return 'data:'+mime+';base64,'+b64encode((docs/name).read_bytes()).decode()
def read(name):
    return (docs/name).read_text()
html=re.sub(r'\?v=\d+"','"',read('index.html')).replace('<link rel="stylesheet" href="aventura.css">','<style>'+read('aventura.css')+'</style>')
for font in (docs/'fonts').iterdir():
    if font.suffix in ('.woff2','.ttf'):
        name='fonts/'+font.name
        html=html.replace(name,data(name,'font/'+font.suffix[1:]))
html=html.replace('media/1.webp',data('media/1.webp','image/webp'))
assets={p.relative_to(docs).as_posix():data(p.relative_to(docs),'image/webp') for p in (docs/'media/scenes').glob('*.webp')}
assert len(assets)==120
import json
html=html.replace('<script src="exercitii.js"></script>', '<script>const resources='+json.dumps(assets)+'\n'+read('exercitii.js')+'</script>')
for name in ['program.js','adaptare.js','aventura.js','caiet.js','mentor.js','bani.js','observatii.js','raport.js','parinte.js','cifre.js','recunoastere.js','statistici.js','memorie.js','liber.js','mira.js','pareri.js','progres.js','misiuni.js','jocuri.js','insula.js','lume.js','activitati.js']:
    source=read(name)
    if name=='liber.js':
        assets={p.name:b64encode(p.read_bytes()).decode() for p in (docs/'ocr').iterdir() if p.suffix!='.txt'}
        # A data URI has no base path. The WASM bytes are already supplied inline.
        glue='ort-wasm-simd-threaded.mjs'
        assets[glue]=b64encode(read('ocr/'+glue).replace('import.meta.url','location.href').encode()).decode()
        source='window.ocrAssets='+json.dumps(assets)+';\n'+source
    html=html.replace('<script src="'+name+'"></script>','<script>'+source+'</script>')
html=re.sub(r'<script type="module">if\(!trial\)import.*?</script>', '', html)
html=re.sub(r'async function refresh\(\).*?</script>','</script>',html,flags=re.S)
html=re.sub(r"if\('serviceWorker'.*?\$\('lesson'\).addEventListener","$('lesson').addEventListener",html,flags=re.S)
html=re.sub(r"\nrefresh\(\).*?\$\('cloud'\).onclick","\n$('cloud').onclick",html,flags=re.S)
pdf=read('export.js').replace('./pdf-lib.js',data('pdf-lib.js','text/javascript')).replace('./coperta.png',data('coperta.png','image/png'))
html=html.replace("import('./export.js')","import('data:text/javascript;base64,"+b64encode(pdf.encode()).decode()+"')")
for license_name in [*(p.relative_to(docs).as_posix() for p in (docs/'ocr').glob('*.txt')),'fonts/LICENSE','fonts/PlaywriteRO-OFL.txt','pdf-lib-LICENSE.txt']:
    html+='\n<!-- '+read(license_name).replace('--','- -')+' -->'
(root.parent/'Jurnalul-Mayei-Interactiv.html').write_text(html)
