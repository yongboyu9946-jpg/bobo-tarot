// The original deck index owns a stable position throughout a draw.
export function celestialLayout(width,height,compact=false){
  const rows=compact?6:3,cols=78/rows,top=height*.16,bottom=-height*(compact?.39:.35);
  const step=Math.min(width*(compact?.82:.89)/(cols-1),compact?.69:.83);
  const rowGap=(top-bottom)/(rows-1);
  const scale=Math.min(compact?.78:1.12,step*1.64,rowGap/1.95);
  return Array.from({length:78},(_,index)=>{
    const row=Math.floor(index/cols),col=index%cols,t=(col-(cols-1)/2)/((cols-1)/2);
    return {index,x:(col-(cols-1)/2)*step,y:top-row*rowGap-t*t*(compact?.10:.27),z:col*.014+row*.006,rotation:-t*(compact?.10:.19),scale};
  });
}
