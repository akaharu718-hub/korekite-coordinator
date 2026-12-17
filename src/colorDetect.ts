/** 端末内で画像の大まかな代表色を推定。外部API不要。 */
type RGB = [number, number, number];
const COLORS: Array<[string, RGB]> = [
  ['黒',[24,24,28]], ['白',[241,241,237]], ['グレー',[135,138,140]],
  ['ベージュ',[201,181,143]], ['茶',[118,78,51]], ['紺',[31,47,85]],
  ['青',[43,109,203]], ['水色',[116,186,224]], ['赤',[206,49,58]],
  ['オレンジ',[235,126,49]], ['黄',[233,203,63]], ['緑',[50,139,83]],
  ['青緑',[34,147,147]], ['紫',[136,76,160]], ['ピンク',[218,132,170]],
  ['カーキ',[111,117,75]]
];
const distance = (a: RGB,b: RGB) => Math.sqrt(a.reduce((sum,x,i) => sum+(x-b[i])**2,0));
function nearest(rgb: RGB): string {
  let best = COLORS[0][0], min=Infinity;
  for (const [name,color] of COLORS) {
    const d=distance(rgb,color);
    if (d<min) {min=d;best=name;}
  }
  return best;
}
/** 中央部分を優先して色を推定。背景が多い場合は利用者が修正してください。 */
export async function detectClothingColor(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('画像ファイルを選んでください');
  const url=URL.createObjectURL(file);
  try {
    const img=new Image();
    img.src=url;
    await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=80;canvas.height=80;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx) throw new Error('画像解析が使えません');
    ctx.drawImage(img,0,0,80,80);
    const pixels=ctx.getImageData(0,0,80,80).data;
    const votes=new Map<string,number>();
    for(let y=12;y<68;y+=2) for(let x=12;x<68;x+=2){
      const i=(y*80+x)*4;
      if(pixels[i+3]<160) continue;
      const color=nearest([pixels[i],pixels[i+1],pixels[i+2]]);
      // 中心の重みを高め、周辺背景の影響を下げる
      const weight=(x>=24&&x<56&&y>=20&&y<60)?2:1;
      votes.set(color,(votes.get(color)||0)+weight);
    }
    if(!votes.size) return '不明';
    return [...votes.entries()].sort((a,b)=>b[1]-a[1])[0][0];
  } finally {URL.revokeObjectURL(url);}
}
