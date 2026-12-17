import { useEffect, useState } from "react";
import type { ChangeEvent, CSSProperties } from "react";

type Clothing = { id: string; name: string; category: string; image: string; color: string; note: string };
const categories = ["トップス", "ボトムス", "アウター", "靴", "小物"];
const moods = ["おまかせ", "爽やか", "落ち着いた", "個性的"];
const panel: CSSProperties = { padding: 16, border: "1px solid #ddd", borderRadius: 12, marginBottom: 16 };
function loadClothes(): Clothing[] {
  try {
    const stored = JSON.parse(localStorage.getItem("clothes") || "[]");
    return Array.isArray(stored) ? stored.map((x: any) => ({ id: String(x.id || crypto.randomUUID()), name: String(x.name || "名前なし"), category: String(x.category || "トップス"), image: String(x.image || ""), color: String(x.color || "不明"), note: String(x.note || "") })) : [];
  } catch { return []; }
}
export default function App() {
  const [clothes, setClothes] = useState<Clothing[]>(loadClothes);
  const [name, setName] = useState(""); const [category, setCategory] = useState("トップス");
  const [image, setImage] = useState(""); const [color, setColor] = useState(""); const [note, setNote] = useState("");
  const [mood, setMood] = useState("おまかせ"); const [weather, setWeather] = useState("取得中");
  const [temperature, setTemperature] = useState<number | null>(null);
  const [locationStatus, setLocationStatus] = useState("位置情報を確認中");
  const [outfitIds, setOutfitIds] = useState<string[]>([]); const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  useEffect(() => { try { localStorage.setItem("clothes", JSON.stringify(clothes)); } catch { setMessage("写真の保存容量が足りません。画像を減らしてください。"); } }, [clothes]);
  useEffect(() => {
    if (!navigator.geolocation) { setLocationStatus("位置情報は利用できません"); setWeather("不明"); return; }
    navigator.geolocation.getCurrentPosition(async p => { try {
      setLocationStatus("現在地を取得しました");
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&current=temperature_2m,weather_code`;
      const r = await fetch(url); if (!r.ok) throw Error("weather"); const d = await r.json();
      setTemperature(d.current.temperature_2m);
      const code = d.current.weather_code;
      setWeather(code === 0 ? "晴れ" : code <= 3 ? "曇り" : [51,53,55,61,63,65,80,81,82].includes(code) ? "雨" : [71,73,75,85,86].includes(code) ? "雪" : "その他");
    } catch { setWeather("不明"); setLocationStatus("天気を取得できませんでした"); } }, () => { setLocationStatus("位置情報が許可されていません"); setWeather("不明"); }, { timeout: 10000 });
  }, []);
  function handleImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    if (!file.type.startsWith("image/")) { setMessage("画像ファイルを選んでください"); return; }
    if (file.size > 1_500_000) { setMessage("画像は1.5MB以下にしてください"); return; }
    const reader = new FileReader(); reader.onload = () => setImage(String(reader.result)); reader.readAsDataURL(file); setMessage("");
  }
  function addClothes() {
    if (!name.trim()) { setMessage("服の名前を入力してください"); return; }
    setClothes(prev => [...prev, { id: crypto.randomUUID(), name: name.trim(), category, image, color: color.trim() || "不明", note: note.trim() }]);
    setName(""); setCategory("トップス"); setImage(""); setColor(""); setNote(""); setOutfitIds([]); setMessage("登録しました！");
  }
  async function generateOutfit() {
    if (!clothes.length) { setMessage("先に服を登録してください"); return; }
    setBusy(true); setMessage(""); setOutfitIds([]); setReason("");
    try {
      const r = await fetch("/api/outfit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clothes: clothes.map(({ id,name,category,color,note }) => ({ id,name,category,color,note })), mood, weather, temperature }) });
      const data = await r.json(); if (!r.ok) throw Error(data.error || "AIの処理に失敗しました");
      setOutfitIds(data.ids); setReason(data.reason);
    } catch (e) { setMessage(e instanceof Error ? e.message : "通信エラーが発生しました"); }
    finally { setBusy(false); }
  }
  const outfit = outfitIds.map(id => clothes.find(c => c.id === id)).filter((c): c is Clothing => Boolean(c));
  return <main style={{ maxWidth: 840, margin: "0 auto", padding: 20, fontFamily: "system-ui, sans-serif", lineHeight: 1.6 }}>
    <h1>👕 コレ着て！コーディネーター AI版</h1>
    <section style={panel}><h2>🌤 今日の天気</h2><p>{locationStatus} ／ {weather} ／ {temperature === null ? "気温不明" : `${temperature}℃`}</p></section>
    <section style={panel}><h2>服を登録</h2>
      <label>服の名前<br/><input value={name} onChange={e => setName(e.target.value)} placeholder="例：ネイビーのシャツ" style={{ padding: 8, width: "90%" }}/></label><br/>
      <label>カテゴリー<br/><select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></label><br/>
      <label>主な色（AIの判断材料）<br/><input value={color} onChange={e => setColor(e.target.value)} placeholder="例：紺、明るい青、くすみ赤" style={{ padding: 8, width: "90%" }}/></label><br/>
      <label>特徴（任意）<br/><input value={note} onChange={e => setNote(e.target.value)} placeholder="例：ゆったり、無地、厚手" style={{ padding: 8, width: "90%" }}/></label><br/>
      <label>写真（任意／1.5MB以下）<br/><input type="file" accept="image/*" onChange={handleImage}/></label><br/>
      {image && <img src={image} alt="登録プレビュー" style={{ maxWidth: 180, margin: 8 }}/>}<br/>
      <button type="button" onClick={addClothes}>服を登録</button>
    </section>
    <section style={panel}><h2>🎯 今日のAIおすすめコーデ</h2><label>今日の気分：<select value={mood} onChange={e => setMood(e.target.value)}>{moods.map(m => <option key={m}>{m}</option>)}</select></label><p><button type="button" disabled={busy} onClick={generateOutfit}>{busy ? "AIが考えています..." : "AIでコーデを提案"}</button></p>
      {outfit.length > 0 && <><h3>おすすめコーデ</h3><div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>{outfit.map(c => <div key={c.id} style={{ width: 160, border: "1px solid #ddd", borderRadius: 8, padding: 8 }}>{c.image && <img src={c.image} alt={c.name} style={{ width: "100%" }}/>}<strong>{c.name}</strong><div>{c.category} ／ {c.color}</div></div>)}</div><p><strong>AIの理由：</strong>{reason}</p></>}
    </section>
    {message && <p role="status" aria-live="polite" style={{ color: "#a12424" }}>{message}</p>}
    <section style={panel}><h2>登録した服（{clothes.length}着）</h2><div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>{clothes.map(c => <div key={c.id} style={{ width: 175, border: "1px solid #ccc", padding: 9, borderRadius: 8 }}>{c.image && <img src={c.image} alt={c.name} style={{ width: "100%" }}/>}<h3 style={{ margin: "6px 0" }}>{c.name}</h3><div>{c.category} ／ {c.color}</div><div>{c.note}</div><button type="button" onClick={() => { setClothes(p => p.filter(x => x.id !== c.id)); setOutfitIds([]); }}>🗑️ 削除</button></div>)}</div></section>
    <p style={{ fontSize: 13 }}>服の情報はこのブラウザー内に保存されます。AIへの送信時は服の名前・色・特徴を送りますが、写真は送信しません。</p>
  </main>;
}