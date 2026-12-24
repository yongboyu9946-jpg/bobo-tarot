import * as THREE from './assets/vendor/three.module.js';
import {cards,spreads,shuffleDeck,topic,interpret} from './deck.js?v=2.2.2';
import {celestialLayout,fanIndex,phoneFan,spreadLayout} from './layout.js?v=2.2.2';
import {dailyCard,saveReading,readings,setAudio,chime} from './ritual.js?v=2.2.2';
const $=id=>document.getElementById(id), q=$('question');let spread=spreads[1],deck=[],selected=[],stage='setup',sceneReady=false,sound=false,ctx=null,gesture=false,gestureStarting=false,stream=null,detector=null,gestureModelPromise=null,gestureRAF=0,hover=null,world,camera,renderer,deckGroup,slotGroup,ghostGroup,stars,backTex,edge,slotMeshes=[],deckMeshes=[],W=10,H=8,raf=0,gestureToken=0;
let ready=false,shuffleToken=0,retiring=false,compact=false,focusIndex=null;
const ray=new THREE.Raycaster(), mouse=new THREE.Vector2(), loader=new THREE.TextureLoader(),textures=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function tone(effect="draw"){chime(effect)}
$('soundBtn').onclick=async()=>{sound=!sound;await setAudio(sound);$('soundBtn').textContent='音效：'+(sound?'開':'關');$('soundBtn').setAttribute('aria-pressed',sound);tone("draw")};
function choose(id){spread=spreads.find(x=>x.id===id);renderChoices()}
function renderChoices(){$('spreadChoices').replaceChildren(...spreads.map(s=>{let b=document.createElement('button');b.className='spread-option';b.setAttribute('aria-pressed',s===spread);b.innerHTML='<span class="spread-icon">'+s.icon+'</span><span><strong>'+s.name+'</strong><small>'+s.desc+'</small></span>';b.onclick=()=>choose(s.id);return b}))}
renderChoices();q.oninput=()=>{$('recommend').textContent=q.value.trim()?'建議牌陣：'+spreads.find(s=>s.id===topic(q.value)).name+'（你也可自由選擇）':''};
function canvasBack(){
  const c=document.createElement('canvas');c.width=900;c.height=1542;
  const g=c.getContext('2d');g.translate(450,771);
  const ink=g.createLinearGradient(-450,-771,450,771);
  ink.addColorStop(0,'#24334c');ink.addColorStop(.53,'#101b31');ink.addColorStop(1,'#19273e');
  g.fillStyle=ink;g.fillRect(-450,-771,900,1542);
  const gold=g.createLinearGradient(-330,-500,320,500);
  ['#ae9265','#f6e5b7','#c8a46c','#f4dba5'].forEach((v,i)=>gold.addColorStop(i/3,v));
  g.strokeStyle=gold;g.fillStyle=gold;g.lineWidth=6;
  g.strokeRect(-419,-740,838,1480);
  function star(x,y,r){g.beginPath();g.moveTo(x,y-r);
    for(let i=0;i<4;i++){g.save();g.translate(x,y);g.rotate(i*Math.PI/2);g.quadraticCurveTo(0,0,r,0);g.restore()}g.fill()}
  g.lineWidth=4;g.beginPath();g.arc(0,0,155,0,Math.PI*2);g.stroke();
  g.save();g.scale(.68,1);star(0,0,232);g.restore();
  for(const sign of [-1,1]){star(0,sign*630,27);g.beginPath();g.arc(0,sign*310,8,0,Math.PI*2);g.fill()}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex;
}
function texture(card){if(!textures.has(card.id)){let t=loader.load('assets/cards/'+card.image);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();textures.set(card.id,t)}return textures.get(card.id)}
function makeCard(entry,show=false){let front=new THREE.MeshBasicMaterial({map:show?texture(entry.card):backTex}),back=new THREE.MeshBasicMaterial({map:backTex});let geom=new THREE.BoxGeometry(1,1.714,.055);let m=new THREE.Mesh(geom,[edge,edge,edge,edge,front,back]);m.userData={entry,target:new THREE.Vector3(),rot:new THREE.Euler(),s:1,kind:'deck'};return m}
function initScene(){if(sceneReady)return true;try{renderer=new THREE.WebGLRenderer({canvas:$('world'),antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?2:1.8));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;world=new THREE.Scene();renderer.setClearColor(0x090e20,0);world.background=null;camera=new THREE.OrthographicCamera(-5,5,4,-4,.1,100);camera.position.set(0,0,18);world.add(new THREE.AmbientLight(0xffeed4,1.25));let light=new THREE.DirectionalLight(0xffe6b6,1.15);light.position.set(-4,5,12);world.add(light);let side=new THREE.DirectionalLight(0x8599ed,.7);side.position.set(5,-2,6);world.add(side);edge=new THREE.MeshStandardMaterial({color:0xbda16d,roughness:.4,metalness:.45});backTex=canvasBack();
deckGroup=new THREE.Group();slotGroup=new THREE.Group();ghostGroup=new THREE.Group();world.add(deckGroup,slotGroup,ghostGroup);
let points=[];for(let i=0;i<100;i++)points.push((Math.random()-.5)*40,(Math.random()-.5)*25,-2-Math.random()*12);let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));stars=new THREE.Points(geo,new THREE.PointsMaterial({color:0xbdc8e5,size:.025,transparent:true,opacity:.4}));world.add(stars);
new ResizeObserver(resize).observe($('scene'));sceneReady=true;resize();let lastFrame=0;function animate(now=0){raf=requestAnimationFrame(animate);if(reduced&&now-lastFrame<70&&now)return;let delta=Math.min(100,now-lastFrame||16);lastFrame=now;if($('reading').hidden)return;let v=reduced?1:1-Math.exp(-delta/115);for(let m of [...deckMeshes,...slotMeshes]){let u=m.userData;if(!u.target)continue;let bob=reduced||u.kind==='slot'?0:Math.sin(performance.now()*.0012+(u.index??u.slot??0)*.73)*.048;let y=u.target.y+bob;m.position.x+=(u.target.x-m.position.x)*v;m.position.y+=(y-m.position.y)*v;m.position.z+=(u.target.z+(hover===m&&u.kind!=="deck"?1.0:0)-m.position.z)*v;m.rotation.x+=(u.rot.x-m.rotation.x)*v;m.rotation.y+=(u.rot.y-m.rotation.y)*v;m.rotation.z+=(u.rot.z-m.rotation.z)*v;let s=u.s;m.scale.setScalar(m.scale.x+(s-m.scale.x)*v)}if(!reduced)stars.rotation.z+=.00012;renderer.render(world,camera)}animate();return true}catch(e){console.warn('WebGL unavailable',e);$('accessiblePanel').open=true;$('sceneHint').textContent='3D 不可用：請使用下方編號選牌';return false}}
function resize(){if(!sceneReady)return;let r=$('scene').getBoundingClientRect();if(r.width<1||r.height<1)return;compact=r.width<700||r.width/r.height<1.1;H=compact?13:10;W=H*r.width/r.height;camera.left=-W/2;camera.right=W/2;camera.top=H/2;camera.bottom=-H/2;camera.updateProjectionMatrix();renderer.setSize(r.width,r.height,false);if(ready)layoutDeck();layoutSlots()}
let center=39, fan=[];
function layoutDeck(){
  if(!sceneReady||stage!=='draw'||retiring)return;
  const ids=deckMeshes.map(m=>m.userData.index);
  center=Math.max(0,Math.min(ids.length-1,center));
  fan=compact?phoneFan(W,H,ids,center,ids.indexOf(focusIndex)):celestialLayout(W,H,false,focusIndex);
  deckMeshes.forEach((m,i)=>{
    const p=fan[compact?i:ids[i]],u=m.userData;
    m.visible=!compact||Math.abs(p.x)<W*.56;
    if(!m.visible||u.offscreen){m.position.set(p.x,p.y,p.z);m.scale.setScalar(p.scale);m.rotation.z=p.rotation}
    u.offscreen=!m.visible;u.target.set(p.x,p.y,p.z);u.rot.set(0,0,p.rotation);u.s=p.scale;
  });
  $('scene').dataset.rows='1';
}
function positions(){
  const n=spread.slots.length;
  if(stage!=='draw')return spreadLayout(W,H,n,spread.id==='choice');
  const s=Math.min(1.12,W*.79/n);
  return {s,pts:spread.slots.map((_,i)=>[(i-(n-1)/2)*s*1.21,H*.28])};
}
function captions(){
  const full=stage==='reveal'||stage==='results';
  $('slotLabels').hidden=full;
  const layer=$('positions');layer.replaceChildren();
  if(!full||!sceneReady)return;
  const {s,pts}=positions();
  pts.forEach(([x,y],i)=>{
    const tag=document.createElement('span');tag.textContent=spread.slots[i];
    tag.style.left=(50+x/W*100)+'%';tag.style.top=(50-(y-s*.857)/H*100)+'%';
    layer.append(tag)
  });
}
function layoutSlots(){captions();if(!sceneReady)return;let {s,pts}=positions();while(ghostGroup.children.length){let g=ghostGroup.children[0];ghostGroup.remove(g);g.geometry.dispose();g.material.dispose()}if(stage==='draw'){for(let i=selected.length;i<pts.length;i++){let p=pts[i],dot=new THREE.Mesh(new THREE.RingGeometry(.055,.077,32),new THREE.MeshBasicMaterial({color:0xe8c989,transparent:true,opacity:.8}));dot.position.set(p[0],p[1],.2);ghostGroup.add(dot)}}slotMeshes.forEach((m,i)=>{let p=pts[i];if(!p)return;m.userData.target.set(p[0],p[1],1);m.userData.rot.set(0,selected[i]?.revealed?Math.PI:0,0);m.userData.s=s})}
function clearGroup(g,arr){for(let m of arr){g.remove(m);m.geometry.dispose();if(m.material){for(let mat of m.material)if(mat!==edge)mat.dispose()}}arr.length=0}
function shuffleRitual(){center=39;fan=[];captions();let token=++shuffleToken;ready=false;retiring=false;hover=null;focusIndex=null;$('scene').dataset.focus='';deck=shuffleDeck();$('sceneHint').textContent='星辰正在洗牌，請靜候片刻…';$('shuffle').disabled=true;if(sceneReady){clearGroup(deckGroup,deckMeshes);for(let i=0;i<78;i++){let m=makeCard(deck[i]),a=(i*2.399963)%(Math.PI*2)-Math.PI; m.userData.index=i;if(compact)m.visible=Math.abs(i-38.5)<8;m.position.set(Math.cos(a)*.9,Math.sin(a)*.9,-1+i*.008);m.rotation.z=a;m.scale.setScalar(.12);m.userData.target.set(Math.cos(a)*1.45,Math.sin(a)*1.45,-1+i*.01);m.userData.rot.set(0,0,a);m.userData.s=.36;deckGroup.add(m);deckMeshes.push(m)}}$('scene').dataset.deckCount='78';renderDeckButtons();updateProgress();tone("shuffle");setTimeout(()=>{if(token!==shuffleToken||stage!=='draw')return;layoutDeck();setTimeout(()=>{if(token!==shuffleToken||stage!=='draw')return;ready=true;renderDeckButtons();$('shuffle').disabled=false;$('sceneHint').textContent=sceneReady?(compact?'左右滑動瀏覽 78 張牌，輕點選牌。':'滑動探索牌組，點擊或捏合你感應到的牌。'):'請使用下方編號選牌';},reduced?0:530)},reduced?0:650)}
function renderDeckButtons(){$('accessibleDeck').replaceChildren(...Array.from({length:78},(_,i)=>{let b=document.createElement('button');b.textContent=String(i+1).padStart(2,'0');b.setAttribute('aria-label','選擇第 '+(i+1)+' 張牌');b.disabled=!ready||stage!=='draw'||selected.some(x=>x.index===i);b.onclick=()=>draw(i);return b}))}
function updateProgress(){$('pageText').textContent=(78-selected.length)+' 張 · 完整牌組';$('scene').dataset.deckCount=String(78-selected.length);$('progress').textContent=stage==='draw'?selected.length+' / '+spread.slots.length+' 已選':selected.filter(x=>x.revealed).length+' / '+spread.slots.length+' 已揭示';$('slotLabels').replaceChildren(...spread.slots.map((p,i)=>{let d=document.createElement('span');d.className='slot-label'+(selected[i]?' active':'');d.textContent=p+(selected[i]&&!selected[i].revealed?' · 已選':'');return d}))}
function start(){selected=[];stage='draw';document.body.classList.add('in-reading');$('setup').hidden=true;$('reading').hidden=false;$('results').hidden=true;$('deckControls').hidden=false;$('accessiblePanel').hidden=false;$('accessiblePanel').open=false;$('accessibleDeck').hidden=false;$('revealControls').hidden=true;$('spreadName').textContent=spread.desc;$('stageTitle').textContent=spread.name+' · 憑直覺選牌';initScene();if(!compact)prepareGestureModel().catch(()=>{});if(sceneReady){clearGroup(slotGroup,slotMeshes);resize()}shuffleRitual();window.scrollTo(0,0)}
function flash(){let el=$('ritualFlash');el.classList.remove('pulse');void el.offsetWidth;el.classList.add('pulse')}
function draw(i){if(!ready||!deck[i]||stage!=='draw'||selected.some(d=>d.index===i)||selected.length>=spread.slots.length)return;let entry=deck[i],m=deckMeshes.find(x=>x.userData.index===i);selected.push({...entry,index:i,revealed:false});if(sceneReady){let clone=makeCard(entry,true);clone.userData.kind='slot';clone.userData.slot=selected.length-1;if(entry.reverse){
  const uv=clone.geometry.attributes.uv;
  for(let j=20;j<24;j++)uv.setXY(j,1-uv.getX(j),1-uv.getY(j));
  uv.needsUpdate=true;
}
clone.material[5].map=texture(entry.card);clone.material[4].map=backTex;clone.position.copy(m?.position||new THREE.Vector3(0,-2,0));clone.scale.setScalar(m?.scale.x||.4);slotGroup.add(clone);slotMeshes.push(clone);if(m){deckGroup.remove(m);deckMeshes=deckMeshes.filter(x=>x!==m);m.geometry.dispose();m.material.filter(x=>x!==edge).forEach(x=>x.dispose())}focusIndex=null;hover=null;$('scene').dataset.focus='';layoutDeck();layoutSlots()}flash();tone("draw");updateProgress();renderDeckButtons();if(selected.length===spread.slots.length){stage='reveal';$('deckControls').hidden=true;$('accessiblePanel').hidden=true;$('revealControls').hidden=false;$('stageTitle').textContent='揭示你的牌陣';$('sceneHint').textContent='點擊或捏合卡牌逐張翻開';if(sceneReady){retiring=true;let token=shuffleToken;deckMeshes.forEach(m=>{let u=m.userData;u.target.x*=2;u.target.y-=3;u.target.z=-3;u.s=.02;u.rot.z+=.5});layoutSlots();setTimeout(()=>{if(token===shuffleToken){clearGroup(deckGroup,deckMeshes);retiring=false;$('scene').dataset.deckCount='0'}},reduced?0:650)}hover=null}}
function reveal(i){if(stage!=='reveal'||!selected[i]||selected[i].revealed)return;selected[i].revealed=true;layoutSlots();updateProgress();flash();tone("flip");if(selected.every(x=>x.revealed)){stage='results';$('revealControls').hidden=true;$('stageTitle').textContent='解讀你的牌陣';$('sceneHint').textContent='輕觸已揭示卡牌可查看詳情';let token=shuffleToken;setTimeout(()=>{if(token===shuffleToken&&stage==='results')displayResults()},reduced?0:800)}}
function showDetails(c){$('detailName').textContent=c.name;let img=document.createElement('img');img.src='assets/cards/'+c.image;img.alt=c.name;let t=document.createElement('div');t.innerHTML='<h3>正位 · '+c.up+'</h3><p>'+c.upText+'</p><h3>逆位 · '+c.down+'</h3><p>'+c.downText+'</p><p class="hint">'+c.theme+'</p>';$('detailBody').replaceChildren(img,t);$('detail').showModal()}
function displayResults(){$('results').hidden=false;$('resultCards').dataset.count=selected.length;$('asked').textContent=q.value.trim()?'你的問題：'+q.value.trim():'本次未填寫具體問題。';const reading=interpret(spread,selected,q.value);$('summary').style.whiteSpace='pre-line';$('summary').textContent=reading.summary;$('resultCards').replaceChildren(...selected.map((d,i)=>{let c=d.card,el=document.createElement('article');el.className='result-card';let img=document.createElement('img');img.src='assets/cards/'+c.image;img.alt=c.name+' '+(d.reverse?'逆位':'正位');if(d.reverse)img.className='reverse';img.tabIndex=0;img.onclick=()=>showDetails(c);img.onkeydown=e=>{if(e.key==='Enter')showDetails(c)};let label=document.createElement('div');label.className='position';label.textContent=spread.slots[i];let h=document.createElement('h3');h.textContent=c.name+' · '+(d.reverse?'逆位':'正位');let p=document.createElement('p');p.textContent=(d.reverse?c.down:c.up)+'。'+(d.reverse?c.downText:c.upText);let contextual=document.createElement('p');contextual.textContent=reading.lines[i];contextual.hidden=!reading.lines[i];if(spread.id==='daily'||(reading.guideInSummary&&i===3))p.textContent=(d.reverse?c.downText:c.upText).split('。')[0]+'。';el.append(img,label,h,p,contextual);return el}));saveReading({date:new Date().toISOString(),question:q.value.trim(),spread:spread.name,cards:selected.map(d=>({id:d.card.id,reverse:d.reverse})),reflection:$('summary').textContent});$('results').scrollIntoView({behavior:reduced?'instant':'smooth',block:'start'})}
function hit(x,y){if(!sceneReady)return null;let r=$('world').getBoundingClientRect();mouse.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);ray.setFromCamera(mouse,camera);return ray.intersectObjects(stage==='draw'?deckMeshes:slotMeshes,false)[0]?.object||null}
function activate(m){if(!m)return;if(stage==='draw')draw(m.userData.index);else if(stage==='reveal')reveal(m.userData.slot);else if(stage==='results')showDetails(selected[m.userData.slot].card)}
function focusAt(x,y){
  if(stage!=='draw')return hit(x,y);
  if(!ready||!sceneReady)return null;
  const r=$('world').getBoundingClientRect();
  const X=((x-r.left)/r.width-.5)*W,Y=(.5-(y-r.top)/r.height)*H;
  let i=null;
  if(compact){
    if(gesture&& !pointer && Y<.15*H){
      center=Math.round(Math.max(0,Math.min(1,X/W+.5))*(deckMeshes.length-1));
      i=deckMeshes[center]?.userData.index??null;
    }else{
      const near=fan.filter(p=>Math.abs(X-p.x)<=p.scale*.59&&Math.abs(Y-p.y)<=p.scale*.96)
        .sort((a,b)=>Math.abs(a.x-X)-Math.abs(b.x-X))[0];
      i=near?.index??null;
    }
  }else i=fanIndex(W,H,false,X,Y);
  // Skip already drawn cards; preserve every other card's virtual lane.
  if(i!==null&&!deckMeshes.some(m=>m.userData.index===i))i=null;
  if(i!==focusIndex){focusIndex=i;layoutDeck();$('scene').dataset.focus=i===null?'':String(i)}
  return deckMeshes.find(m=>m.userData.index===i)||null;
}
function clearFocus(){hover=null;if(focusIndex!==null){focusIndex=null;layoutDeck();$('scene').dataset.focus=''}}
let pointer=null;
const tapSlop=9;
$('world').addEventListener('pointerdown',e=>{
  if((pointer&&pointer.id!==e.pointerId)||e.button!==0)return;
  hover=focusAt(e.clientX,e.clientY);
  pointer={center,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,stage,
    lockCard:stage==='draw'&&e.pointerType!=='mouse',card:hover};
  if(e.pointerType!=='mouse')$('world').setPointerCapture(e.pointerId);
});
$('world').addEventListener('pointermove',e=>{
  if(pointer){
    if(pointer.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>tapSlop)pointer.moved=true;
    // Virtual card lanes on phones are narrower than normal finger jitter.
    if(pointer.lockCard&&!pointer.moved)return;
    if(compact&&stage==='draw'&&pointer.moved&&pointer.card){
      const dx=(e.clientX-pointer.x)/$('world').clientWidth;
      center=pointer.center-dx*12;focusIndex=null;layoutDeck();
      const index=Math.round(center);
      hover=deckMeshes[index];focusIndex=hover?.userData.index??null;
      $('scene').dataset.focus=String(focusIndex);layoutDeck();return;
    }
  }
  hover=focusAt(e.clientX,e.clientY);
  $('world').style.cursor=hover?'pointer':'default';
});
$('world').addEventListener('pointerup',e=>{
  if(pointer?.id!==e.pointerId)return;
  const press=pointer;
  pointer=null;
  if(press.stage!==stage)return;
  const moved=press.moved||Math.hypot(e.clientX-press.x,e.clientY-press.y)>tapSlop;
  if(moved&&compact&&stage==='draw'){center=Math.round(center);clearFocus();layoutDeck();return}
  if(!moved&&press.lockCard){
    if(press.card)activate(press.card);
    return;
  }
  hover=focusAt(e.clientX,e.clientY);
  if(!moved)activate(hover);
});
$('world').addEventListener('pointercancel',e=>{if(pointer?.id===e.pointerId){pointer=null;clearFocus()}});
$('world').addEventListener('pointerleave',()=>{if(!pointer)clearFocus()});
$('shuffle').onclick=()=>{if(selected.length){$('sceneHint').textContent='已選牌：請先返回開始新一輪';return}shuffleRitual()};
$('revealAll').onclick=()=>{let i=selected.findIndex(x=>!x.revealed);if(i>=0)reveal(i)};$('begin').onclick=beginRitual;$('backBtn').onclick=()=>{started=false;syncMusic();stopGesture();shuffleToken++;ready=false;document.body.classList.remove('in-reading');stage='setup';$('reading').hidden=true;$('setup').hidden=false;window.scrollTo(0,0)};$('again').onclick=$('backBtn').onclick;
function renderCatalog(){let s=$('filter').value,k=$('search').value.toLowerCase().trim();$('catalogGrid').replaceChildren(...cards.filter(c=>(s==='all'||c.suit===s)&&(!k||[c.name,c.english,c.up,c.down].some(v=>v.toLowerCase().includes(k)))).map(c=>{let b=document.createElement('button');b.className='catalog-card';let i=document.createElement('img');i.loading='lazy';i.src='assets/cards/'+c.image;i.alt=c.name;b.append(i,c.name);b.onclick=()=>showDetails(c);return b}))}
$('libraryBtn').onclick=()=>{renderCatalog();$('catalog').showModal()};$('filter').onchange=renderCatalog;$('search').oninput=renderCatalog;$('creditsBtn').onclick=()=>$('credits').showModal();document.querySelectorAll('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
function gestureButton(label,loading=false){$('gestureBtn').textContent=label;$('gestureBtn').classList.toggle('gesture-loading',loading)}
async function prepareGestureModel(){
  if(detector)return detector;
  if(gestureModelPromise)return gestureModelPromise;
  if(!gestureStarting)gestureButton('手勢準備中',true);
  gestureModelPromise=(async()=>{
    const {FilesetResolver,HandLandmarker}=await import('./assets/vendor/vision_bundle.mjs');
    const vision=await FilesetResolver.forVisionTasks('./assets/vendor/wasm');
    const options={baseOptions:{modelAssetPath:'./assets/vendor/hand_landmarker.task',delegate:'GPU'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55};
    try{detector=await HandLandmarker.createFromOptions(vision,options)}catch{options.baseOptions.delegate='CPU';detector=await HandLandmarker.createFromOptions(vision,options)}
    if(!gesture&&!gestureStarting)gestureButton('啟用手勢 · 已就緒');
    return detector;
  })().catch(error=>{gestureModelPromise=null;if(!gesture&&!gestureStarting)gestureButton('啟用手勢');throw error});
  return gestureModelPromise;
}
function stopMedia(media){media?.getTracks().forEach(track=>track.stop())}
function stopGesture(){
  gesture=false;gestureStarting=false;gestureToken++;
  cancelAnimationFrame(gestureRAF);
  stopMedia(stream);stream=null;
  $('camera').srcObject=null;
  $('cameraBox').hidden=true;$('cursor').hidden=true;$('gestureHelp').hidden=true;
  $('gestureBtn').setAttribute('aria-pressed','false');
  gestureButton(detector?'啟用手勢 · 已就緒':'啟用手勢');clearFocus();
}
async function enableGesture(){
  const token=++gestureToken;
  const current=()=>token===gestureToken&&!document.hidden&&stage!=='setup';
  gestureStarting=true;
  try{
    if(!current())return stopGesture();
    if(!navigator.mediaDevices?.getUserMedia)throw Error('需要 HTTPS 與相機');
    gestureButton('正在開啟 · 點擊取消',true);
    const cameraPromise=navigator.mediaDevices.getUserMedia({
      video:{width:{ideal:480},height:{ideal:360},facingMode:'user'},audio:false
    }).then(media=>{
      // Claim ownership immediately, or stop a permission grant that arrived after cancellation.
      if(!current()){stopMedia(media);return;}
      stream=media;
    });
    await Promise.all([cameraPromise,prepareGestureModel()]);
    if(!current()){if(token===gestureToken)stopGesture();return;}
    const video=$('camera');video.srcObject=stream;
    await video.play();
    if(!current()){if(token===gestureToken)stopGesture();return;}
    gestureStarting=false;gesture=true;$('cameraBox').hidden=false;
    gestureButton('關閉手勢');$('gestureBtn').setAttribute('aria-pressed','true');
    $('gestureHelp').hidden=false;$('cameraStatus').textContent='等待手部';
    gestureLoop();
  }catch(e){
    if(token!==gestureToken)return;
    stopGesture();$('sceneHint').textContent='相機或模型不可用，仍可滑鼠/觸控選牌';
    console.warn(e);
  }
}
function gestureLoop(){let last=0,lastVideo=-1,px=.5,py=.5,pinched=false,hasHand=false,candidate=null,candidateSince=0,lastAction=0;function tick(now){if(!gesture)return;gestureRAF=requestAnimationFrame(tick);let v=$('camera');if(now-last<50||v.readyState<2||lastVideo===v.currentTime)return;last=now;lastVideo=v.currentTime;let res;try{res=detector.detectForVideo(v,now)}catch(e){stopGesture();$('sceneHint').textContent='手勢辨識中斷，請重啟或使用觸控';return}let h=res.landmarks?.[0];if(!h){candidate=null;hasHand=false;pinched=false;clearFocus();$('cursor').hidden=true;$('cameraStatus').textContent='請將手放入畫面';return}let r=$('scene').getBoundingClientRect();let x=Math.max(0,Math.min(1,(1-h[8].x-.1)/.8)),y=Math.max(0,Math.min(1,(h[8].y-.1)/.8));px=hasHand?px*.55+x*.45:x;py=hasHand?py*.55+y*.45:y;let absx=r.left+px*r.width,absy=r.top+py*r.height;$('cursor').hidden=false;$('cursor').style.left=px*r.width+'px';$('cursor').style.top=py*r.height+'px';hover=focusAt(absx,absy);if(hover!==candidate){candidate=hover;candidateSince=now;}let distance=(a,b)=>Math.hypot(h[a].x-h[b].x,h[a].y-h[b].y),ratio=distance(4,8)/Math.max(.035,distance(0,9));let closed=ratio<(pinched?.42:.29);$('cursor').classList.toggle('pinch',closed);$('cameraStatus').textContent=closed?'捏合':'手部已辨識';if(hasHand&&closed&&!pinched&&hover&&now-candidateSince>180&&now-lastAction>650){activate(hover);lastAction=now}pinched=closed;hasHand=true}gestureRAF=requestAnimationFrame(tick)}
$('gestureBtn').onclick=()=>gesture||gestureStarting?stopGesture():enableGesture();document.addEventListener('visibilitychange',()=>{if(document.hidden&&(gesture||gestureStarting))stopGesture()});window.addEventListener('pagehide',stopGesture);
const warmGesture=()=>prepareGestureModel().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
if(innerWidth>800){if('requestIdleCallback'in window)requestIdleCallback(warmGesture,{timeout:1800});else setTimeout(warmGesture,900)}

let ritualTimer,breathTimer;
function finishRitual(){
  if(!$('ritual').open)return;
  clearTimeout(ritualTimer);clearTimeout(breathTimer);$('ritual').close();start();tone("draw");
}
const bg=new Audio('assets/audio/night.mp3');bg.loop=true;bg.preload='none';
let musicOn=true,started=false;
function syncMusic(){
  $('music').textContent=musicOn?'音樂：開':'音樂：關';
  $('music').setAttribute('aria-pressed',musicOn);
  if(musicOn&&started&&!document.hidden)bg.play().catch(()=>{if(!bg.paused||document.hidden)return;musicOn=false;syncMusic()});
  else bg.pause();
}
$('music').onclick=()=>{musicOn=!musicOn;started=true;syncMusic()};
document.addEventListener('visibilitychange',syncMusic);
function beginRitual(){
  started=true;syncMusic();
  $('breathText').textContent='慢慢吸氣，默念你的問題。';
  $('ritual').showModal();tone("shuffle");
  breathTimer=setTimeout(()=>{$('breathText').textContent='緩緩吐氣，放下心中的喧囂。'},4000);
  ritualTimer=setTimeout(finishRitual,8000);
}
$('skipRitual').onclick=finishRitual;
$('ritual').addEventListener('cancel',event=>{event.preventDefault();finishRitual()});
function readingCard(c,reverse){
  const image=document.createElement('img');image.src='assets/cards/'+c.image;image.alt=c.name;image.className='record-card'+(reverse?' reverse':'');
  const label=document.createElement('p');label.textContent=c.name+' · '+(reverse?'逆位':'正位');
  const wrap=document.createElement('button');wrap.className='record-thumb';wrap.append(image,label);wrap.onclick=()=>showDetails(c);return wrap;
}
$('dailyBtn').onclick=()=>{
  const {day,card,reverse}=dailyCard();const date=document.createElement('p');date.className='hint';date.textContent=day+' · 今日唯一的指引牌';
  const description=document.createElement('p');description.textContent=(reverse?card.down:card.up)+'。'+(reverse?card.downText:card.upText);
  $('dailyBody').replaceChildren(date,readingCard(card,reverse),description);$('daily').showModal();
};
$('historyBtn').onclick=()=>{
  const records=readings();const body=$('historyBody');body.replaceChildren();
  if(!records.length){body.textContent='尚無占卜紀錄。完成第一次占卜後，結果將出現在這裡。'}
  for(const record of records){
    const article=document.createElement('article');article.className='history-entry';
    const date=document.createElement('p');date.className='hint';date.textContent=new Date(record.date).toLocaleString('zh-Hant');
    const heading=document.createElement('h3');heading.textContent=record.spread;
    const question=document.createElement('p');question.textContent=record.question||'未填寫問題';
    const row=document.createElement('div');row.className='record-row';
    for(const entry of record.cards){const card=cards.find(c=>c.id===entry.id);if(card)row.append(readingCard(card,entry.reverse))}
    const reflection=document.createElement('p');reflection.textContent=record.reflection;article.append(date,heading,question,row,reflection);body.append(article);
  }
  $('history').showModal();
};
const siteQR=["00000000000000000000000000000000000000000", "00000000000000000000000000000000000000000", "00000000000000000000000000000000000000000", "00000000000000000000000000000000000000000", "00001111111010110001111000010011111110000", "00001000001001101000010100101010000010000", "00001011101001110101100011100010111010000", "00001011101010111010011110111010111010000", "00001011101011011110011111010010111010000", "00001000001011010100111101100010000010000", "00001111111010101010101010101011111110000", "00000000000011011011110001001000000000000", "00001000101111010000010111111111110010000", "00001110000001010111100011110100011100000", "00001011011010110001110000011110010100000", "00001111110100111011011111001110000100000", "00000010011000110110001110001110110100000", "00000110000010011100100101010101010000000", "00000000011000010000110101110111001100000", "00000010010111010000010111000111110000000", "00000000011110110011110001101010100100000", "00000010000001101101111011110000011100000", "00001001101010000101001000010111010100000", "00000011110011000011100010101101000010000", "00000100001001101011100100110010110000000", "00001110110000100010001110010001010100000", "00000010101111001011001011011010001100000", "00000001110010100101111001010100000010000", "00001100011001000100011101001111100000000", "00000000000011110101101010101000101100000", "00001111111010000111010011101010110000000", "00001000001001011110011001001000100010000", "00001011101011101100001010001111110110000", "00001011101001110110110101110011101100000", "00001011101001101000101101101011111000000", "00001000001001101000010111011100000000000", "00001111111011000111010001011110000010000", "00000000000000000000000000000000000000000", "00000000000000000000000000000000000000000", "00000000000000000000000000000000000000000", "00000000000000000000000000000000000000000"];
// Precomputed QR for https://yongboyu9946-jpg.github.io/bobo-tarot/ only.
async function makePoster(question,spreadName,hand,summary){
 const load=async src=>{const i=new Image();i.src=src;await i.decode();return i};
 const [sky,...faces]=await Promise.all([load('assets/art/milky-way.webp'),...hand.map(x=>load('assets/cards/'+x.card.image))]);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 const font=size=>size+'px "Songti TC","Noto Serif CJK TC",serif';
 const wrap=(value,size)=>{
  ctx.font=font(size);
  return value.split('\n').flatMap(p=>{
   let rows=[],line='';
   for(const ch of p){
    if(ctx.measureText(line+ch).width>924&&!/[。？！、，」）]/.test(ch)){rows.push(line);line=''}
    line+=ch;
   }
   return rows.concat(line)
  })
 };
 const title=wrap(question.replace(/\s+/g,' ').trim()||'此刻的指引',46),body=wrap(summary.replace(/\n{3,}/g,'\n\n'),34);
 const start=628+title.length*68;
 canvas.width=1080;canvas.height=Math.max(1600,start+body.reduce((v,t)=>v+(t?55:24),0)+380);
 const H=canvas.height;
 ctx.fillStyle='#090a19';ctx.fillRect(0,0,1080,H);
 ctx.drawImage(sky,0,0,1080,780);
 const g=ctx.createLinearGradient(0,0,0,780);
 g.addColorStop(0,'#08091bb0');g.addColorStop(.45,'#08091b42');g.addColorStop(1,'#090a19');
 ctx.fillStyle=g;ctx.fillRect(0,0,1080,781);
 for(let i=0;i<360;i++){ctx.fillStyle=i%5?'#fff9e738':'#fff9e79c';ctx.beginPath();ctx.arc(Math.random()*1080,Math.random()*H,Math.random()*2,0,7);ctx.fill()}
 const gold='#edce90',ink='#fff6e5';
 function write(str,x,y,size,color=ink,align='center'){
  ctx.textAlign=align;ctx.fillStyle=color;ctx.font=font(size);ctx.fillText(str,x,y)
 }
 ctx.strokeStyle='#e3c4877a';ctx.lineWidth=2;ctx.strokeRect(28,28,1024,H-56);
 write('✦   B O B O   T A R O T   ✦',540,99,28,gold);
 write('BOBO的塔羅指引',540,176,56);
 write(spreadName+'   ·   '+new Date().toLocaleDateString('zh-TW'),540,232,28,gold);
 const step=Math.min(218,948/hand.length);
 hand.forEach(({card,reverse},i)=>{
  const x=540+(i-(hand.length-1)/2)*step;
  ctx.save();ctx.translate(x,414);if(reverse)ctx.rotate(Math.PI);
  ctx.drawImage(faces[i],-82,-140,164,280);ctx.restore();
  write(card.name+(reverse?' 逆':' 正'),x,596,25)
 });
 let y=680;
 for(const t of title){write(t,76,y,46,gold,'left');y+=68}
 y+=12;
 for(const t of body){write(t,76,y,34,ink,'left');y+=t?55:24}
 ctx.fillStyle='#edce9066';ctx.fillRect(76,H-288,928,2);
 write('掃碼，抽一組自己的牌',76,H-172,37,gold,'left');
 write('僅供自我探索   ·   星空影像 ESO / S. Brunier',76,H-105,23,ink,'left');
 const scale=5,n=siteQR.length*scale;
 ctx.fillStyle='white';ctx.fillRect(1004-n,H-261,n,n);ctx.fillStyle='#090a19';
 siteQR.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')ctx.fillRect(1004-n+i*scale,H-261+j*scale,scale,scale)}));
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'))
}
$('save').onclick=async()=>{
 const modal=$('poster'),hint=$('posterHint'),preview=$('posterImage'),send=$('sendPoster'),download=$('downloadPoster');
 if($('save').disabled)return;
 $('save').disabled=true;
 hint.textContent='正在製作分享圖…';preview.hidden=send.hidden=download.hidden=true;
 modal.showModal();modal.scrollTop=0;
 try{
  const blob=await makePoster(q.value,spread.name,selected,$('summary').textContent);
  if(!modal.open)return;
  const url=URL.createObjectURL(blob);
  preview.src=url;preview.hidden=download.hidden=false;
  hint.textContent='圖中含有你的問題與解讀。可長按圖片儲存，二維碼只連到首頁。';
  download.onclick=()=>{const a=document.createElement('a');a.href=url;a.download='BOBO-Tarot.png';document.body.append(a);a.click();a.remove()};
  modal.onclose=()=>{URL.revokeObjectURL(url);preview.removeAttribute('src');send.onclick=download.onclick=null};
  const data={files:[new File([blob],'BOBO-Tarot.png',{type:'image/png'})]};
  if(navigator.canShare?.(data)&&navigator.share){
   send.hidden=false;
   send.onclick=async()=>{try{await navigator.share(data)}catch(e){if(e.name!=='AbortError')hint.textContent='請長按圖片儲存，或下載後分享。'}}
  }
 }catch(e){hint.textContent='圖片製作失敗，請關閉後重試。';console.error(e)}
 finally{$('save').disabled=false}
};
