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
      z:active?1.1*Math.exp(-d/3)+index*.002:(1-Math.abs(t))*.4+index*.002,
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
