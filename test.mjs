import {test} from 'node:test';import assert from 'node:assert/strict';import {cards,spreads,shuffleDeck,topic,synthesize} from './deck.js';import {existsSync} from 'node:fs';
import {dailyCard,dayKey,saveReading,readings} from './ritual.js';
test('daily card and local history',()=>{const memory=new Map();globalThis.localStorage={getItem:key=>memory.get(key),setItem:(key,value)=>memory.set(key,value)};const date=new Date(2026,11,23,12);assert.equal(dayKey(date),'2026-12-23');assert.deepEqual(dailyCard(date),dailyCard(date));assert.equal(saveReading({question:'測試',cards:[]}),true);assert.equal(readings()[0].question,'測試');delete globalThis.localStorage});
test('78 unique illustrated cards / every suit',()=>{assert.equal(cards.length,78);assert.equal(new Set(cards.map(c=>c.id)).size,78);for(const [s,n] of Object.entries({major:22,Wands:14,Cups:14,Swords:14,Pents:14}))assert.equal(cards.filter(c=>c.suit===s).length,n);for(const c of cards){assert(existsSync('assets/cards/'+c.image));assert(c.up&&c.down&&c.upText&&c.downText)}});
test('shuffled deck no duplicates; stable orientation',()=>{for(let i=0;i<100;i++){const d=shuffleDeck();assert.equal(new Set(d.map(x=>x.card.id)).size,78);assert(d.every(x=>typeof x.reverse==='boolean'))}});
test('six spreads with correct positions; summaries',()=>{assert.deepEqual(spreads.map(s=>s.slots.length),[1,3,4,5,4,3]);for(const s of spreads){assert.equal(s.prompts.length,s.slots.length);assert(synthesize(s,shuffleDeck().slice(0,s.slots.length),'事業').length>40)}assert.equal(topic('今天如何'), 'daily');assert.equal(topic('我要選擇A還是B'),'choice');assert.equal(topic('感情關係'),'bond')});
import {celestialLayout} from './layout.js';
test('all 78 deck positions fit on desktop and phone',()=>{for(const [w,h,compact] of [[19,10,false],[13,10,false],[8,13,true],[6.4,13,true],[4.8,13,true]]){const layout=celestialLayout(w,h,compact);assert.equal(layout.length,78);assert.equal(new Set(layout.map(x=>x.index)).size,78);for(const p of layout){assert(Math.abs(p.x)+p.scale*.5<w/2);assert(Math.abs(p.y)+p.scale*.857<h/2+.1)}assert.equal(new Set(layout.map(p=>p.y.toFixed(2))).size>3,true)}});
test('fish-eye is a stable ordered single arc; all focus lanes fit',()=>{
  for(const [w,h,c] of [[19,10,false],[13,10,false],[8,13,true],[6.4,13,true],[4.8,13,true]]){
    const base=celestialLayout(w,h,c);
    for(let f=0;f<78;f++){
      const lens=celestialLayout(w,h,c,f);
      assert.equal(lens.length,78);
      assert.equal(lens[f].x,base[f].x);
      assert(lens[f].y>base[f].y);
      assert(lens[f].scale>base[f].scale);
      assert(lens.every((p,i)=>!i||p.x>lens[i-1].x));
      assert(lens.every(p=>Math.abs(p.x)+p.scale*(Math.abs(Math.cos(p.rotation))*.5+Math.abs(Math.sin(p.rotation))*.857)<w/2));
      assert(lens[Math.min(f+1,77)].x-lens[Math.max(f-1,0)].x>base[Math.min(f+1,77)].x-base[Math.max(f-1,0)].x);
    }
  }
});
import {phoneFan,spreadLayout} from './layout.js';
test('mobile arc reaches every card, including both endpoints',()=>{
  const ids=cards.map((_,i)=>i);
  for(const f of ids){
    const fan=phoneFan(8,13,ids,f,f);
    assert.equal(fan[f].x,0);
    assert(fan.every((p,i)=>!i||p.x>fan[i-1].x));
    assert(fan.filter(p=>Math.abs(p.x)<4).length<=13);
  }
});
test('portrait and landscape reveal cards plus captions fit without overlap',()=>{
  for(const w of [4.8,6.4,8,13,19,28])for(const n of [1,3,4,5]){
    const h=w<12?13:10,{s,pts}=spreadLayout(w,h,n,n===5);
    for(const [i,[x,y]] of pts.entries()){
      assert(Math.abs(x)+s*.51<w/2);
      assert(Math.abs(y)+s*.857+h*.06<h/2);
      for(const [a,b] of pts.slice(0,i))assert(Math.abs(a-x)>1.05*s||Math.abs(b-y)>1.714*s+h*.06)
    }
  }
});
import {interpret} from './deck.js';
const draw=(...ids)=>ids.map(id=>({card:cards.find(c=>c.id===id),reverse:false}));
test('156 distinct meanings, every spread and orientation',()=>{
 assert.equal(new Set(cards.flatMap(c=>[c.upText,c.downText])).size,156);
 for(const s of spreads)for(let n=0;n<78;n++)for(const reverse of [true,false]){
  const r=interpret(s,s.slots.map((_,i)=>({card:cards[(n+i)%78],reverse})),n%2?'':'一場展覽');
  assert.equal(r.lines.length,s.slots.length);
  assert(!/undefined|null|NaN/.test([r.summary,...r.lines].join('')));
 }
});
test('same hand responds to questions, position, orientation and card changes',()=>{
 const read=(q,hand=draw('Cups5','Swords1','m9','m6'))=>synthesize(spreads[2],hand,q);
 assert.match(read('他还喜欢我吗'),/心意|好感|喜歡/);
 assert.match(read('還能復合嗎'),/復合/);
 assert.match(read('最近会回老家武汉发展吗'),/武汉/);
 assert.match(read('最近会换工作吗'),/換工作|離職/);
 assert.match(read(''),/蒙住雙眼/);
 const hand=draw('Cups5','Swords1','m9','m6');
 hand[0].reverse=true;
 assert.doesNotMatch(read('',hand),/蒙住雙眼/);
 assert.notEqual(read('',hand),read('',hand.reverse()));
 assert.notEqual(read(''),read('',draw('m0','m1','m2','m3')));
 assert.match(synthesize(spreads[3],draw('m1','m2','m3','m4','m5'),'留在上海还是回武汉发展？'),/「留在上海」.*[\s\S]*「回武汉发展」/);
});
test('a fixed five-card draw changes both options with the question',()=>{
 const h=draw('m10','m15','Pents1','Wands5','Cups12');
 h.forEach((v,i)=>v.reverse=i%2===0);
 const readings=['留在上海还是回武汉','留在原公司还是跳槽','复合还是放下','考研还是工作'].map(q=>synthesize(spreads[3],h,q).split('\n\n'));
 for(const i of [1,2])assert.equal(new Set(readings.map(r=>r[i].split('\n')[1])).size,4);
 assert.match(readings[0][1],/留下來/);
 assert.match(readings[3][1],/深造/);
 assert.match(readings[3][2],/新的角色/);
 assert.doesNotMatch(JSON.stringify(readings),/房租|學費|下班|主管|履歷/);
});
test('former relationship: distinct roles, no invented dispute, advice changes the ending',()=>{
 const h=draw('m8','Pents3','m16','Pents9');h[1].reverse=true;
 const read=q=>interpret(spreads[2],h,q);
 const q='我和前一段关系的人，还会有更多可能吗？';
 const r=read(q);
 assert.match(r.summary,/復合/);
 assert.doesNotMatch(JSON.stringify(r),/爭執|行事曆|老習慣/);
 assert.equal(new Set(r.lines).size,4);
 assert.match(read('我和前任還能復合嗎').summary,/復合/);
 assert.match(read('前任还喜欢我吗').summary,/喜歡/);
 const endings=new Set();
 for(const card of cards.slice(0,78).filter(c=>!h.slice(0,3).some(x=>x.card.id===c.id)))for(const reverse of [true,false]){
  h[3]={card,reverse};endings.add(read(q).summary.split('\n\n').at(-1))
 }
 assert.equal(endings.size,150);
});
test('daily advice changes with card and orientation',()=>{
 const all=cards.flatMap(card=>[true,false].map(reverse=>interpret(spreads[0],[{card,reverse}],'今天如何').summary.split('\n').at(-1)));
 assert.equal(new Set(all).size,156);
});
test('all 468 authored daily contexts are distinct',()=>{
 const cells=new Set();
 for(const card of cards)for(const reverse of [true,false])for(const question of ['感情','工作','財運']){
  const result=interpret(spreads[0],[{card,reverse}],question);
  const value=result.summary.match(/若今天有一刻讓你想到「(.+?)」/)?.[1];
  assert(value&&!value.includes('undefined'));cells.add(value)
 }
 assert.equal(cells.size,468)
});
test('every card and orientation in every position across seven contexts',()=>{
 for(const s of spreads)for(const q of ['感情','換工作','財運','考試','朋友','焦慮','留在上海还是回武汉']){
  for(let k=0;k<78;k++)for(const reverse of [true,false]){
   const h=s.slots.map((_,i)=>({card:cards[(k+i)%78],reverse:i%2?!reverse:reverse}));
   const r=interpret(s,h,q);
   assert.equal(r.lines.length,h.length);
   assert(!/undefined|null|NaN|適應新城市.*房租/.test(r.summary.split('「回武汉」')[0]+r.lines.slice(0,3).join('')));
   assert(!JSON.stringify(r).includes('undefined'));
  }
 }
});
test('same cards vary by domain, slot, direction and neighbour',()=>{
 const h=draw('m8','Pents3','m16');h[1].reverse=true;
 const read=q=>interpret(spreads[1],h,q);
 const money=read('財運');
 assert.match(money.summary,/支出限制開始鬆動/);
 assert.doesNotMatch(money.summary,/臨時多出|帳單|繳款日/);
 assert.match(read('工作').summary,/願意讓出熟悉的角色/);
 assert.match(read('感情').summary,/鬆開對關係的掌控/);
 h[1].reverse=false;
 assert.match(read('財運').summary,/保留現金緩衝/);
 const orig=read('工作');
 h[2]=draw('m17')[0];
 assert.notEqual(orig.summary.split('\n\n').at(-1),read('工作').summary.split('\n\n').at(-1));
 h.reverse();assert.notEqual(orig.lines[0],read('工作').lines[2]);
});
test('silent questions retain a distinct voice for every spread',()=>{
 const h=draw('m8','Pents3','m16','Pents9','Cups5');h[1].reverse=true;
 const voices=spreads.map(s=>interpret(s,h.slice(0,s.slots.length),'').summary);
 const signals=[/今天/,/往後|接下來|眼前/,/對方|兩個人/,/第一條路.*[\s\S]*第二條路/,/工作|經驗/,/願望|自己/];
 voices.forEach((v,i)=>assert.match(v,signals[i]));
 assert.equal(new Set(voices).size,6);
 assert.doesNotMatch(voices.join(''),/履歷|約會|爭執|回覆|前任|復合|房租|學費|行事曆|繳款/);
});
