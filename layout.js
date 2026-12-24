// A single ordered fan. The focus lens redistributes gaps without changing
// deck indices, crossing cards, or pushing the pack beyond the viewport.
export function celestialLayout(width,height,compact=false,focus=null){
  const scale=Math.min(compact?width*.215:1.72,height*.215,width*.24);
  const half=Math.max(.1,width/2-scale*.86);
  const baseline=i=>-half+2*half*i/77;
  const active=Number.isInteger(focus)&&focus>=0&&focus<78;
  const xs=Array.from({length:78},(_,i)=>baseline(i));
  if(active){
    const gap=i=>1+14*Math.exp(-Math.pow((i+.5-focus)/2.4,2));
    const left=Array.from({length:focus},(_,i)=>gap(i));
    const right=Array.from({length:77-focus},(_,i)=>gap(i+focus));
    const distribute=(start,weights,a,b)=>{
      const sum=weights.reduce((x,y)=>x+y,0);let cum=0;
      xs[start]=a;
      weights.forEach((w,k)=>{cum+=w;xs[start+k+1]=a+(b-a)*cum/sum});
    };
    distribute(0,left,-half,baseline(focus));
    distribute(focus,right,baseline(focus),half);
  }
  return xs.map((x,index)=>{
    const t=x/half,d=active?Math.abs(index-focus):99;
    const lift=active?Math.exp(-Math.pow(d/2.5,2)):0;
    return {index,x,y:-height*.105-t*t*Math.min(height*.115,1.25)+lift*scale*.22,
      z:(77-Math.abs(index-(active?focus:38.5)))*.135+index*.0002-5,
      rotation:-t*.48*(1-lift*.75),scale:scale*(1+lift*.12)};
  });
}
// Stable virtual lanes prevent the expanding card from trapping the pointer.
export function fanIndex(width,height,compact,x,y){
  const layout=celestialLayout(width,height,compact);
  const half=layout[77].x;
  const i=Math.max(0,Math.min(77,Math.round((x+half)/(2*half)*77)));
  const p=layout[i];
  return Math.abs(y-p.y)<=p.scale*1.12&&Math.abs(x)<=width*.5?i:null;
}

// The mobile viewport moves along one continuous fan.
export function phoneFan(w,h,ids,center,focus){
  const step=w/12, size=Math.min(w*.256,h*.226);
  return ids.map((id,i)=>{
    const d=i-center, k=i-focus;
    const x=step*d+(focus<0?0:step*1.42*Math.tanh(k/1.45));
    const t=Math.max(-1.6,Math.min(1.6,2*x/w));
    const lift=focus<0?0:Math.exp(-(k*k)/3);
    return {index:id,x,y:-.064*h-.14*w*t*t+lift*size*.41,
      z:4-Math.abs(focus<0?d:k)*.21+i*.0003,
      rotation:-.43*t*(1-lift),scale:size*(1+.11*lift)};
  });
}
export function spreadLayout(w,h,n,choice=false){
  const cols=n===4?2:n===5?3:n,rows=n>=4?2:1;
  const s=Math.min(w/(cols*1.26),h*(rows===2?.187:.35),3.7);
  const dx=s*1.27,dy=h*.217;
  const pts=Array.from({length:n},(_,i)=>[
    (i%cols-(cols-1)/2)*dx,rows===1?0:(i<cols?dy:-dy)-h*.017]);
  if(choice)pts.splice(0,5,[0,dy],[-dx,dy],[-dx,-dy],[dx,dy],[dx,-dy]);
  return {s,pts};
}
