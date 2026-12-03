from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import hashlib,json
root=Path(__file__).resolve().parents[1]
destination=root.parent/'deliverables'
destination.mkdir(exist_ok=True)
folders=['src','contracts','tests','scripts','dist','evidence','submission']
singles=['THIRD_PARTY_NOTICES.txt','SOURCE_PROVENANCE.md','README.md','package.json','package-lock.json','.gitignore','START_DEMO.cmd','media/Guardrail-demo-ko.mp4','media/scenes.json','media/video-manifest.json']
files=[root/f for f in singles if (root/f).is_file()]
for folder in folders:
    files.extend(p for p in (root/folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts)
archive=destination/'Guardrail-submission-local.zip'
with ZipFile(archive,'w',ZIP_DEFLATED,compresslevel=6) as z:
    for file in sorted(set(files)):z.write(file,'Guardrail/'+file.relative_to(root).as_posix())
manifest={'archive':archive.name,'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'bytes':archive.stat().st_size,'files':len(set(files)),'externalUpload':False}
(destination/'package-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print(json.dumps(manifest,indent=2))
