import {cards} from './deck.js?v=2.1.1';

const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
export function dayKey(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
export function dailyCard(date=new Date()){
  const day=dayKey(date),saved=read('bobo.daily',null);
  if(saved?.day===day&&cards.some(c=>c.id===saved.id))return {day,card:cards.find(c=>c.id===saved.id),reverse:!!saved.reverse};
  // Stable for the date even when browser storage is unavailable.
  let hash=2166136261;for(const ch of day){hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0}
  const card=cards[hash%cards.length],reverse=!!(hash&128);write('bobo.daily',{day,id:card.id,reverse});return {day,card,reverse};
}
export function saveReading(record){return write('bobo.readings.v1',[record,...read('bobo.readings.v1',[])].slice(0,100))}
export const readings=()=>read('bobo.readings.v1',[]);

// Original synthesized ambient soundscape, entirely local; no media download.
let audio,master,ambient=[],active=false;
export async function setAudio(on){
  active=on;
  if(!on){if(master&&audio)master.gain.setTargetAtTime(0,audio.currentTime,.25);return}
  try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    await audio.resume();
    if(!master){
      master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
      for(const [frequency,volume] of [[55,.13],[82.407,.07],[110,.045],[164.814,.035],[220,.018],[329.63,.012]]){
        const osc=audio.createOscillator(),gain=audio.createGain(),lfo=audio.createOscillator(),depth=audio.createGain();
        osc.type='sine';osc.frequency.value=frequency;gain.gain.value=volume;lfo.frequency.value=.043+frequency/14000;depth.gain.value=volume*.45;
        lfo.connect(depth).connect(gain.gain);osc.connect(gain).connect(master);osc.start();lfo.start();ambient.push(osc,lfo);
      }
    }
    master.gain.setTargetAtTime(active?.22:0,audio.currentTime,.45);
  }catch{}
}
export function chime(freq=370){
  if(!active||!audio||!master)return;
  const now=audio.currentTime;
  for(const [ratio,volume] of [[1,.085],[1.5,.035],[2,.02]]){
    const osc=audio.createOscillator(),gain=audio.createGain();osc.frequency.value=freq*ratio;
    gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.025);gain.gain.exponentialRampToValueAtTime(.001,now+.65);
    osc.connect(gain).connect(master);osc.start();osc.stop(now+.7);
  }
}
