"""Rehydrate the exact public-domain card source and locally hosted engine assets."""
import concurrent.futures,hashlib,io,json,pathlib,urllib.request,time
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parent
manifest_path=ROOT/'assets/asset-manifest.json'
manifest=json.loads(manifest_path.read_text())
REF='1017b5b692d0466567d530cf627d2bafc848ca62'
def get(url):
    error=None
    for _ in range(4):
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'BOBO-Tarot asset installer'})
            with urllib.request.urlopen(req,timeout=75) as r: return r.read()
        except Exception as exc: error=exc;time.sleep(2)
    raise RuntimeError(url) from error
def card(c):
    out=ROOT/c['local_path'];out.parent.mkdir(parents=True,exist_ok=True)
    if not out.exists():
        img=Image.open(io.BytesIO(get('https://raw.githubusercontent.com/mixvlad/TarotCards/'+REF+'/tarot/rider-waite/full/'+c['card']))).convert('RGB')
        assert img.size==(1086,1862), c['card']
        img.save(out,'WEBP',quality=88,method=4)
    assert Image.open(out).size==(1086,1862),c['card']
    c['sha256']=hashlib.sha256(out.read_bytes()).hexdigest()
def vendor(pair):
    name,url=pair;out=ROOT/'assets/vendor'/name;out.parent.mkdir(parents=True,exist_ok=True)
    if not out.exists(): out.write_bytes(get(url))
    assert out.stat().st_size>100,name
base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/'
assets={'three.module.js':'https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js','three-LICENSE.txt':'https://cdn.jsdelivr.net/npm/three@0.165.0/LICENSE','mediapipe-LICENSE.txt':'https://raw.githubusercontent.com/google-ai-edge/mediapipe/master/LICENSE','vision_bundle.mjs':base+'vision_bundle.mjs','hand_landmarker.task':'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'}
for f in ['vision_wasm_internal.js','vision_wasm_internal.wasm','vision_wasm_nosimd_internal.js','vision_wasm_nosimd_internal.wasm']:assets['wasm/'+f]=base+'wasm/'+f
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
    list(ex.map(card,manifest['cards']));list(ex.map(vendor,assets.items()))
manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
print('78 full cards and runtime assets available locally')
