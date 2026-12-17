/** コレキテ無料版。外部AIを呼ばず、配色と気分のルールで服を選択します。 */
type Item = { id: string; name: string; category: string; color: string; note?: string };
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
const palette: Record<string, [number,number,number]> = {
  '黒':[0,0,10], 'ブラック':[0,0,10], '白':[0,0,95], 'ホワイト':[0,0,95], 'グレー':[0,0,50], '灰':[0,0,50], 'ベージュ':[40,20,80],
  'ネイビー':[225,50,25], '紺':[225,50,25], '青':[215,75,55], 'ブルー':[215,75,55], '水色':[205,65,80],
  '赤':[0,80,55], 'レッド':[0,80,55], 'オレンジ':[30,85,65], '橙':[30,85,65], '黄':[55,80,85],
  '緑':[130,65,45], 'グリーン':[130,65,45], '青緑':[180,70,53], '紫':[275,65,55], 'ピンク':[335,65,78],
  '茶':[28,45,35], 'ブラウン':[28,45,35], 'カーキ':[75,35,44]
};
function describe(c: string): [number,number,number] | null {
 const names = Object.keys(palette).sort((a,b)=>b.length-a.length);
 const key = names.find(n => c.includes(n));
 if (!key) return null;
 const [h,s,l] = palette[key];
 return [h, /くすみ|淡い|薄い/.test(c) ? Math.min(s,30) : /鮮やか/.test(c) ? Math.max(s,85) : s, /明るい/.test(c) ? Math.max(l,75) : /暗い/.test(c) ? Math.min(l,30) : l];
}
function pairScore(a:Item,b:Item,mood:string):number {
 const x=describe(a.color),y=describe(b.color);
 if(!x||!y) return 0;
 const d=Math.min(Math.abs(x[0]-y[0]),360-Math.abs(x[0]-y[0]));
 const neutral=x[1]<12 || y[1]<12;
 let score=neutral?20:d<28?17:d<75?15:d>145?16:9;
 const light=(x[2]+y[2])/2; const vivid=(x[1]+y[1])/2;
 if(mood==='爽やか') score+=light/8;
 else if(mood==='落ち着いた') score+=(100-vivid)/9;
 else if(mood==='個性的') score+=d/12+vivid/18;
 else score+=Math.abs(x[2]-y[2])/14;
 return score;
}
export default { async fetch(request:Request) {
 if(request.method !== 'POST') return json({error:'POSTのみ利用可'},405);
 try {
  const body=await request.json();
  if(!Array.isArray(body.clothes)||body.clothes.length===0||body.clothes.length>100) return json({error:'服を1〜100着登録してください'},400);
  const items:Item[]=body.clothes.filter((x:unknown)=>x&&typeof x==='object').map((x:any)=>({id:String(x.id||''),name:String(x.name||''),category:String(x.category||''),color:String(x.color||'不明'),note:String(x.note||'')}));
  if(!items.length) return json({error:'服の登録データがありません'},400);
  const tops=items.filter(x=>x.category==='トップス'), bottoms=items.filter(x=>x.category==='ボトムス');
  const mood=String(body.mood||'おまかせ');
  let top:Item|undefined, bottom:Item|undefined, best=-Infinity;
  if(tops.length&&bottoms.length){for(const t of tops) for(const b of bottoms){const s=pairScore(t,b,mood); if(s>best){best=s;top=t;bottom=b;}}}
  else {top=tops[0]||items[0];bottom=bottoms.find(b=>b.id!==top?.id);}
  const ids=[top?.id,bottom?.id].filter((id):id is string=>Boolean(id));
  const temp=typeof body.temperature==='number'?body.temperature:null;
  const outer=items.find(x=>x.category==='アウター');
  if(temp!==null&&temp<13&&outer&&!ids.includes(outer.id))ids.push(outer.id);
  const shoes=items.find(x=>x.category==='靴');if(shoes&&!ids.includes(shoes.id))ids.push(shoes.id);
  const choices=ids.map(id=>items.find(x=>x.id===id)?.name).filter(Boolean).join('・');
  const reason=`${mood}な気分に合わせて、登録した服から配色のまとまり・コントラストを目安に「${choices}」を選びました。色名による簡易判定なので、好みに合わせて調整してね。`;
  return json({ids,reason});
 }catch{return json({error:'登録情報を読み取れませんでした'},400)}
}};
