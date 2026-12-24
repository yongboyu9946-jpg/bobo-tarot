import {cards} from './deck.js?v=2.2.0';

const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
export function dayKey(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
export function dailyCard(date=new Date()){
  const day=dayKey(date),saved=read('bobo.daily',null);
  if(saved?.day===day&&cards.some(c=>c.id===saved.id))return {day,card:cards.find(c=>c.id===saved.id),reverse:!!saved.reverse};
  // Stable per browser and day.
  let seed=read('bobo.daily.seed',null);if(seed===null){seed=globalThis.crypto?.randomUUID?.()||Math.random().toString(36);write('bobo.daily.seed',seed)}let hash=2166136261;for(const ch of seed+':'+day){hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0}
  const card=cards[hash%cards.length],reverse=!!(hash&128);write('bobo.daily',{day,id:card.id,reverse});return {day,card,reverse};
}
export function saveReading(record){return write('bobo.readings.v1',[record,...read('bobo.readings.v1',[])].slice(0,100))}
export const readings=()=>read('bobo.readings.v1',[]);

// Recorded, generated cardstock effects. No continuously synthesized tones.
let active=false,clips={};
export async function setAudio(on){
  active=on;
  if(typeof Audio==='undefined')return;
  if(!on){Object.values(clips).forEach(a=>{a.pause();a.currentTime=0});return}
  for(const [key,file] of Object.entries({shuffle:'paper',draw:'paper',flip:'flip'})){
    clips[key]??=new Audio(new URL('./assets/audio/'+file+'.mp3',import.meta.url));
    clips[key].preload='auto';clips[key].volume=key==='flip'?.65:.82;
    clips[key].playbackRate=key==='shuffle'?.85:1;
  }
}
export function chime(effect='draw'){
  if(!active)return;
  const clip=clips[effect];if(!clip)return;
  try{clip.currentTime=0;clip.play().catch(()=>{})}catch{}
}
