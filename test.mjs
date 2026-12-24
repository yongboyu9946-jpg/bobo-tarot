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
