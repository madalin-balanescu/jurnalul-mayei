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
html=read('index.html').replace('<link rel="stylesheet" href="aventura.css">','<style>'+read('aventura.css')+'</style>')
for font in (docs/'fonts').iterdir():
    if font.suffix in ('.woff2','.ttf'):
        name='fonts/'+font.name
        html=html.replace(name,data(name,'font/'+font.suffix[1:]))
html=html.replace('media/1.webp',data('media/1.webp','image/webp'))
assets={f'media/{i}.{ext}':data(f'media/{i}.{ext}',mime) for i in [1,2,3,'logic','feelings'] for ext,mime in [('webp','image/webp')]}
import json
html=html.replace('<script src="exercitii.js"></script>', '<script>const resources='+json.dumps(assets)+'\n'+read('exercitii.js')+'</script>')
for name in ['program.js','adaptare.js','aventura.js','mentor.js','activitati.js']:
    source=read(name)
    html=html.replace('<script src="'+name+'"></script>','<script>'+source+'</script>')
html=html.replace('<button id="cloud"','<button hidden id="cloud"').replace('<script type="module" src="./backup30.js"></script>','')
html=re.sub(r'async function refresh\(\).*?</script>','</script>',html,flags=re.S)
html=re.sub(r"if\('serviceWorker'.*?\$\('lesson'\).addEventListener","$('lesson').addEventListener",html,flags=re.S)
html=re.sub(r"\nrefresh\(\).*?\$\('cloud'\).onclick","\n$('cloud').onclick",html,flags=re.S)
pdf=read('export.js').replace('./pdf-lib.js',data('pdf-lib.js','text/javascript')).replace('./coperta.png',data('coperta.png','image/png'))
html=html.replace("import('./export.js')","import('data:text/javascript;base64,"+b64encode(pdf.encode()).decode()+"')")
for license_name in ['fonts/LICENSE','fonts/PlaywriteRO-OFL.txt','pdf-lib-LICENSE.txt']:
    html+='\n<!-- '+read(license_name).replace('--','- -')+' -->'
(root.parent/'Jurnalul-Mayei-Interactiv.html').write_text(html)
