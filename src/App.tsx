import { useEffect, useState } from "react";
import type { ChangeEvent, CSSProperties } from "react";
import { detectClothingColor } from "./colorDetect";

type Clothing = {
  id: string;
  name: string;
  category: string;
  image: string;
  color: string;
  note: string;
  sleeve: string;
  thickness: string;
  rainProtection: string;
  length: string;
  shoeType: string;
  accessoryType: string;
};

type Candidate = {
  ids: string[];
  reason: string;
  style: string;
  score: number;
};

type Favorite = {
  key: string;
  ids: string[];
  savedAt: string;
};

type Ratings = Record<string, number>;

const categories = [
  "トップス",
  "ボトムス",
  "アウター",
  "靴",
  "小物",
];

const moods = [
  "おまかせ",
  "爽やか",
  "落ち着いた",
  "個性的",
  "シンプル",
];

const panel: CSSProperties = {
  padding: 20,
  border: "1px solid #ddd",
  borderRadius: 14,
  marginBottom: 20,
  background: "#fff",
};

const buttonStyle: CSSProperties = {
  padding: "12px 20px",
  borderRadius: 10,
  border: "none",
  background: "#2563eb",
  color: "white",
  cursor: "pointer",
  fontWeight: "bold",
  marginRight: 8,
  marginBottom: 8,
};

const inputStyle: CSSProperties = {
  padding: 10,
  width: "100%",
  maxWidth: 400,
  borderRadius: 8,
  border: "1px solid #ccc",
  boxSizing: "border-box",
};

function emptyForm(): Clothing {
  return {
    id: "",
    name: "",
    category: "トップス",
    image: "",
    color: "",
    note: "",
    sleeve: "不明",
    thickness: "普通",
    rainProtection: "通常",
    length: "不明",
    shoeType: "不明",
    accessoryType: "不明",
  };
}

function normalize(item: any): Clothing {
  return {
    id: String(item.id || crypto.randomUUID()),
    name: String(item.name || "名前なし"),
    category: String(item.category || "トップス"),
    image: String(item.image || ""),
    color: String(item.color || "不明"),
    note: String(item.note || ""),
    sleeve: String(item.sleeve || "不明"),
    thickness: String(item.thickness || "不明"),
    rainProtection: String(item.rainProtection || "不明"),
    length: String(item.length || "不明"),
    shoeType: String(item.shoeType || "不明"),
    accessoryType: String(item.accessoryType || "不明"),
  };
}

function loadClothes(): Clothing[] {
  try {
    const stored = JSON.parse(
      localStorage.getItem("clothes") || "[]"
    );

    if (!Array.isArray(stored)) return [];

    return stored
      .filter((x) => x && typeof x === "object")
      .map(normalize);
  } catch {
    return [];
  }
}

function loadFavorites(): Favorite[] {
  try {
    const data = JSON.parse(
      localStorage.getItem("korekite_favorites_v5") || "[]"
    );

    if (!Array.isArray(data)) return [];

    return data.filter(
      (x) =>
        x &&
        typeof x.key === "string" &&
        Array.isArray(x.ids) &&
        x.ids.every((id: unknown) => typeof id === "string") &&
        typeof x.savedAt === "string"
    );
  } catch {
    return [];
  }
}

function loadRatings(): Ratings {
  try {
    const data = JSON.parse(
      localStorage.getItem("korekite_ratings_v5") || "{}"
    );

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return {};
    }

    const result: Ratings = {};

    for (const [key, value] of Object.entries(data)) {
      if (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value >= -1 &&
        value <= 1
      ) {
        result[key] = value;
      }
    }

    return result;
  } catch {
    return {};
  }
}

function outfitKey(ids: string[]): string {
  return [...ids].sort().join("|");
}

function weatherFromCode(code: number): string {
  if (code === 0) return "晴れ";
  if ([1, 2, 3].includes(code)) return "曇り";
  if ([45, 48].includes(code)) return "霧";

  if (
    [
      51, 53, 55, 56, 57,
      61, 63, 65, 66, 67,
      80, 81, 82, 95, 96, 99,
    ].includes(code)
  ) return "雨";

  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return "雪";
  }

  return "不明";
}

function cleanForCategory(item: Clothing): Clothing {
  const result = { ...item };

  if (!["トップス", "アウター"].includes(result.category)) {
    result.sleeve = "該当なし";
  }

  if (
    !["トップス", "ボトムス", "アウター"].includes(
      result.category
    )
  ) {
    result.thickness = "不明";
  }

  if (result.category !== "ボトムス") {
    result.length = "該当なし";
  }

  if (result.category !== "靴") {
    result.shoeType = "該当なし";
  }

  if (result.category !== "小物") {
    result.accessoryType = "該当なし";
  }

  if (!["アウター", "靴"].includes(result.category)) {
    result.rainProtection = "不明";
  }

  return result;
}

export default function App() {
  const [clothes, setClothes] =
    useState<Clothing[]>(loadClothes);

  const [form, setForm] =
    useState<Clothing>(emptyForm);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [favorites, setFavorites] =
    useState<Favorite[]>(loadFavorites);

  const [ratings, setRatings] =
    useState<Ratings>(loadRatings);

  const [candidates, setCandidates] =
    useState<Candidate[]>([]);

  const [candidateIndex, setCandidateIndex] = useState(0);

  const [mood, setMood] = useState("おまかせ");
  const [weather, setWeather] = useState("取得中");
  const [temperature, setTemperature] =
    useState<number | null>(null);

  const [locationStatus, setLocationStatus] =
    useState("位置情報を確認中");

  const [busy, setBusy] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [message, setMessage] = useState("");

  const [favoriteView, setFavoriteView] =
    useState<Favorite | null>(null);

  const current = candidates[candidateIndex] || null;

  const displayedIds =
    favoriteView?.ids || current?.ids || [];

  const outfit = displayedIds
    .map((id) => clothes.find((x) => x.id === id))
    .filter((x): x is Clothing => Boolean(x));

  const currentKey =
    displayedIds.length ? outfitKey(displayedIds) : "";

  const isFavorite = favorites.some(
    (x) => x.key === currentKey
  );

  const currentRating = ratings[currentKey] || 0;

  function updateForm(key: keyof Clothing, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function resetSuggestions() {
    setCandidates([]);
    setCandidateIndex(0);
    setFavoriteView(null);
  }

  useEffect(() => {
    try {
      localStorage.setItem("clothes", JSON.stringify(clothes));
    } catch {
      setMessage("服の保存容量が足りません。画像を減らしてください。");
    }
  }, [clothes]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "korekite_favorites_v5",
        JSON.stringify(favorites)
      );
    } catch {
      setMessage("お気に入りを保存できませんでした。");
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "korekite_ratings_v5",
        JSON.stringify(ratings)
      );
    } catch {
      setMessage("評価を保存できませんでした。");
    }
  }, [ratings]);

  useEffect(() => {
    if (!navigator.geolocation) {
      setWeather("不明");
      setLocationStatus("位置情報を利用できません");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;

          const url =
            "https://api.open-meteo.com/v1/forecast?" +
            `latitude=${lat}&longitude=${lon}` +
            "&current=temperature_2m,weather_code";

          const response = await fetch(url);

          if (!response.ok) {
            throw new Error("天気取得エラー");
          }

          const data = await response.json();
          const temp = Number(data?.current?.temperature_2m);
          const code = Number(data?.current?.weather_code);

          if (!Number.isFinite(temp)) {
            throw new Error("気温データ不正");
          }

          setTemperature(temp);
          setWeather(weatherFromCode(code));
          setLocationStatus("現在地の天気を取得しました");
        } catch {
          setTemperature(null);
          setWeather("不明");
          setLocationStatus("天気を取得できませんでした");
        }
      },
      () => {
        setTemperature(null);
        setWeather("不明");
        setLocationStatus("位置情報が許可されていません");
      },
      { timeout: 10000 }
    );
  }, []);

  async function handleImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("画像ファイルを選んでください");
      return;
    }

    if (file.size > 1_500_000) {
      setMessage("画像は1.5MB以下にしてください");
      return;
    }

    setAnalyzing(true);
    setMessage("写真を解析しています...");

    try {
      const detectedColor =
        await detectClothingColor(file);

      const imageData = await new Promise<string>(
        (resolve, reject) => {
          const reader = new FileReader();

          reader.onload = () =>
            resolve(String(reader.result));

          reader.onerror = () =>
            reject(new Error("画像読み込みエラー"));

          reader.readAsDataURL(file);
        }
      );

      setForm((prev) => ({
        ...prev,
        image: imageData,
        color: detectedColor,
      }));

      setMessage(`🎨 推定カラー：${detectedColor}`);
    } catch {
      setMessage("画像を解析できませんでした");
    } finally {
      setAnalyzing(false);
      e.target.value = "";
    }
  }

  function saveClothing() {
    if (!form.name.trim()) {
      setMessage("服の名前を入力してください");
      return;
    }

    if (analyzing) {
      setMessage("写真の解析が終わってから保存してください");
      return;
    }

    if (!editingId && clothes.length >= 100) {
      setMessage("無料版では100着まで登録できます");
      return;
    }

    const item = cleanForCategory({
      ...form,
      id: editingId || crypto.randomUUID(),
      name: form.name.trim(),
      color: form.color.trim() || "不明",
      note: form.note.trim(),
    });

    if (editingId) {
      setClothes((prev) =>
        prev.map((x) => x.id === editingId ? item : x)
      );
      setMessage("✅ 服の情報を更新しました！");
    } else {
      setClothes((prev) => [...prev, item]);
      setMessage("✅ 服を登録しました！");
    }

    setEditingId(null);
    setForm(emptyForm());
    resetSuggestions();
  }

  function startEditing(item: Clothing) {
    setEditingId(item.id);
    setForm({ ...item });
    setMessage("服を編集中です");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditing() {
    setEditingId(null);
    setForm(emptyForm());
    setMessage("編集をキャンセルしました");
  }

  function deleteClothing(id: string) {
    if (!window.confirm("この服を削除しますか？")) {
      return;
    }

    setClothes((prev) => prev.filter((x) => x.id !== id));

    setFavorites((prev) =>
      prev.filter((x) => !x.ids.includes(id))
    );

    setRatings((prev) => {
      const next = { ...prev };

      for (const key of Object.keys(next)) {
        if (key.split("|").includes(id)) {
          delete next[key];
        }
      }

      return next;
    });

    if (editingId === id) {
      setEditingId(null);
      setForm(emptyForm());
    }

    resetSuggestions();
    setMessage("服を削除しました");
  }

  async function generateOutfit() {
    if (!clothes.length) {
      setMessage("先に服を登録してください");
      return;
    }

    if (weather === "取得中") {
      setMessage("天気の取得が終わってから提案してください");
      return;
    }

    setBusy(true);
    setMessage("");
    resetSuggestions();

    try {
      const response = await fetch("/api/outfit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clothes: clothes.map(({ image, ...item }) => item),
          mood,
          weather,
          temperature,
          ratings,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "コーデ提案に失敗しました"
        );
      }

      const results: Candidate[] =
        Array.isArray(data.candidates)
          ? data.candidates.filter(
              (x: unknown): x is Candidate => {
                if (!x || typeof x !== "object") return false;
                const candidate = x as Candidate;
                return (
                  Array.isArray(candidate.ids) &&
                  candidate.ids.every(
                    (id) => typeof id === "string"
                  ) &&
                  typeof candidate.reason === "string"
                );
              }
            )
          : [];

      setCandidates(results);
      setCandidateIndex(0);

      if (!results.length) {
        setMessage("提案できる組み合わせがありません");
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "通信エラーが発生しました"
      );
    } finally {
      setBusy(false);
    }
  }

  function nextOutfit() {
    if (candidates.length < 2) {
      setMessage("別の候補がありません");
      return;
    }

    setFavoriteView(null);
    setCandidateIndex(
      (prev) => (prev + 1) % candidates.length
    );
    setMessage("🔄 別のコーデを表示しました");
  }

  function toggleFavorite() {
    if (!currentKey) return;

    if (isFavorite) {
      setFavorites((prev) =>
        prev.filter((x) => x.key !== currentKey)
      );
      setMessage("お気に入りから削除しました");
    } else {
      setFavorites((prev) => [
        ...prev,
        {
          key: currentKey,
          ids: [...displayedIds],
          savedAt: new Date().toISOString(),
        },
      ]);
      setMessage("⭐ お気に入りに保存しました！");
    }
  }

  function rateOutfit(value: number) {
    if (!currentKey) return;

    setRatings((prev) => ({
      ...prev,
      [currentKey]: value,
    }));

    setMessage(
      value === 1
        ? "❤️ 好みを記録しました！次回の提案に反映します。"
        : value === -1
          ? "👎 評価を記録しました。次回の提案に反映します。"
          : "評価をリセットしました"
    );
  }

  function showFavorite(favorite: Favorite) {
    setFavoriteView(favorite);
    setMessage("⭐ 保存したコーデを表示しています");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function removeFavorite(key: string) {
    setFavorites((prev) =>
      prev.filter((x) => x.key !== key)
    );

    if (favoriteView?.key === key) {
      setFavoriteView(null);
    }

    setMessage("お気に入りから削除しました");
  }

  function selectField(
    label: string,
    key: keyof Clothing,
    options: string[]
  ) {
    return (
      <label style={{ display: "block", marginBottom: 16 }}>
        {label}
        <br />
        <select
          value={String(form[key])}
          onChange={(e) => updateForm(key, e.target.value)}
          style={inputStyle}
        >
          {!options.includes(String(form[key])) && (
            <option value={String(form[key])}>
              {String(form[key])}
            </option>
          )}
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
    );
  }

  function clothingCard(item: Clothing, editable = false) {
    return (
      <div
        key={item.id}
        style={{
          width: 180,
          padding: 12,
          border: "1px solid #ddd",
          borderRadius: 12,
          background: "#fff",
        }}
      >
        {item.image && (
          <img
            src={item.image}
            alt={item.name}
            style={{
              width: "100%",
              borderRadius: 10,
            }}
          />
        )}

        <h3>{item.name}</h3>

        <p>
          {item.category}
          <br />
          🎨 {item.color}
        </p>

        {editable && (
          <>
            <p>{item.note}</p>

            <p style={{ fontSize: 13 }}>
              {["トップス", "アウター"].includes(item.category) && (
                <>
                  袖丈：{item.sleeve}
                  <br />
                </>
              )}

              {["トップス", "ボトムス", "アウター"].includes(
                item.category
              ) && (
                <>
                  厚さ：{item.thickness}
                  <br />
                </>
              )}

              {item.category === "ボトムス" && (
                <>
                  丈：{item.length}
                  <br />
                </>
              )}

              {item.category === "靴" && (
                <>
                  種類：{item.shoeType}
                  <br />
                </>
              )}

              {["靴", "アウター"].includes(item.category) && (
                <>
                  雨対応：{item.rainProtection}
                  <br />
                </>
              )}

              {item.category === "小物" && (
                <>
                  種類：{item.accessoryType}
                </>
              )}
            </p>

            <button
              type="button"
              onClick={() => startEditing(item)}
              style={{
                ...buttonStyle,
                background: "#dbeafe",
                color: "#1d4ed8",
              }}
            >
              ✏️ 編集
            </button>

            <button
              type="button"
              onClick={() => deleteClothing(item.id)}
              style={{
                ...buttonStyle,
                background: "#fee2e2",
                color: "#b91c1c",
              }}
            >
              🗑 削除
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <main
      style={{
        maxWidth: 900,
        margin: "0 auto",
        padding: 20,
        fontFamily: "system-ui, sans-serif",
        lineHeight: 1.7,
        background: "#f8fafc",
        minHeight: "100vh",
        color: "#111827",
      }}
    >
      <header style={{ textAlign: "center" }}>
        <h1>👕 コレ着て！コーディネーター</h1>
        <p>色彩理論 × 気分 × 天気 × 好み</p>
        <p>無料版 v5</p>
      </header>

      <section style={panel}>
        <h2>🌤 今日の天気</h2>
        <p>{locationStatus}</p>
        <p>
          天気：{weather}
          <br />
          気温：
          {temperature === null ? "不明" : `${temperature}℃`}
        </p>
      </section>

      <section style={panel}>
        <h2>
          {editingId ? "✏️ 服を編集" : "📸 服を登録"}
        </h2>

        <label>
          服の名前
          <br />
          <input
            value={form.name}
            onChange={(e) => updateForm("name", e.target.value)}
            placeholder="例：青いパーカー"
            style={inputStyle}
          />
        </label>

        <br /><br />

        {selectField("カテゴリー", "category", categories)}

        <label>
          写真を選択・変更
          <br />
          <input
            type="file"
            accept="image/*"
            onChange={handleImage}
            disabled={analyzing}
          />
        </label>

        <p style={{ fontSize: 13 }}>
          写真からメインカラーを自動推定します。
        </p>

        {form.image && (
          <div style={{ marginTop: 12 }}>
            <img
              src={form.image}
              alt="登録する服"
              style={{
                width: 180,
                maxWidth: "100%",
                borderRadius: 12,
                display: "block",
              }}
            />

            <button
              type="button"
              onClick={() => updateForm("image", "")}
              style={{ marginTop: 8 }}
            >
              写真を削除
            </button>
          </div>
        )}

        {analyzing && <p>🎨 写真を解析中...</p>}

        <br />

        <label>
          🎨 メインカラー
          <br />
          <input
            value={form.color}
            onChange={(e) => updateForm("color", e.target.value)}
            placeholder="例：ネイビー"
            style={inputStyle}
          />
        </label>

        <br /><br />

        <label>
          服の特徴
          <br />
          <input
            value={form.note}
            onChange={(e) => updateForm("note", e.target.value)}
            placeholder="例：無地、裏起毛、ゆったり"
            style={inputStyle}
          />
        </label>

        <br /><br />

        {["トップス", "アウター"].includes(form.category) &&
          selectField("👕 袖丈", "sleeve", [
            "不明", "半袖", "長袖", "七分袖", "袖なし",
          ])}

        {["トップス", "ボトムス", "アウター"].includes(
          form.category
        ) &&
          selectField("🧶 生地の厚さ", "thickness", [
            "不明", "薄手", "普通", "厚手",
          ])}

        {form.category === "ボトムス" &&
          selectField("👖 丈の長さ", "length", [
            "不明", "ショート丈", "七分丈", "ロング丈",
          ])}

        {form.category === "靴" &&
          selectField("👟 靴の種類", "shoeType", [
            "不明", "スニーカー", "ブーツ", "サンダル",
            "革靴", "パンプス", "その他",
          ])}

        {form.category === "小物" &&
          selectField("👜 小物の種類", "accessoryType", [
            "不明", "バッグ", "帽子", "マフラー",
            "手袋", "アクセサリー", "その他",
          ])}

        {["アウター", "靴"].includes(form.category) &&
          selectField("☔ 雨への対応", "rainProtection", [
            "不明", "通常", "撥水", "防水",
          ])}

        <button
          type="button"
          style={buttonStyle}
          onClick={saveClothing}
          disabled={analyzing}
        >
          {editingId ? "💾 変更を保存" : "＋ 服を登録する"}
        </button>

        {editingId && (
          <button
            type="button"
            onClick={cancelEditing}
            style={{
              ...buttonStyle,
              background: "#64748b",
            }}
          >
            キャンセル
          </button>
        )}
      </section>

      <section style={panel}>
        <h2>✨ 今日のおすすめコーデ</h2>

        <label>
          今日の気分
          <br />
          <select
            value={mood}
            onChange={(e) => {
              setMood(e.target.value);
              resetSuggestions();
            }}
            style={inputStyle}
          >
            {moods.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>

        <br /><br />

        <button
          type="button"
          style={buttonStyle}
          onClick={generateOutfit}
          disabled={busy}
        >
          {busy
            ? "コーデを考えています..."
            : "🎯 コーデを提案！"}
        </button>

        {current && !favoriteView && (
          <p>
            候補 {candidateIndex + 1} / {candidates.length}
          </p>
        )}

        {outfit.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <h3>👕 おすすめの組み合わせ</h3>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 16,
              }}
            >
              {outfit.map((item) => clothingCard(item))}
            </div>

            <div
              style={{
                background: "#eff6ff",
                padding: 16,
                borderRadius: 12,
                marginTop: 20,
              }}
            >
              <h3>💡 おすすめの理由</h3>
              <p>
                {favoriteView
                  ? "以前お気に入りに保存したコーデです。"
                  : current?.reason || ""}
              </p>
            </div>

            <div style={{ marginTop: 20 }}>
              <button
                type="button"
                style={buttonStyle}
                onClick={nextOutfit}
                disabled={candidates.length < 2}
              >
                🔄 別のコーデを提案
              </button>

              <button
                type="button"
                style={{
                  ...buttonStyle,
                  background: isFavorite ? "#d97706" : "#eab308",
                  color: "#111827",
                }}
                onClick={toggleFavorite}
              >
                {isFavorite
                  ? "⭐ お気に入り解除"
                  : "☆ お気に入りに保存"}
              </button>
            </div>

            <div style={{ marginTop: 16 }}>
              <h3>🧠 このコーデは好き？</h3>

              <button
                type="button"
                style={{
                  ...buttonStyle,
                  background:
                    currentRating === 1 ? "#dc2626" : "#fca5a5",
                  color: "#111827",
                }}
                onClick={() => rateOutfit(1)}
              >
                ❤️ 好き
              </button>

              <button
                type="button"
                style={{
                  ...buttonStyle,
                  background:
                    currentRating === -1 ? "#475569" : "#cbd5e1",
                  color: "#111827",
                }}
                onClick={() => rateOutfit(-1)}
              >
                👎 好みじゃない
              </button>

              <button
                type="button"
                style={{
                  ...buttonStyle,
                  background: "#e5e7eb",
                  color: "#111827",
                }}
                onClick={() => rateOutfit(0)}
              >
                評価をリセット
              </button>

              <p style={{ fontSize: 13 }}>
                評価は次回「コーデを提案！」を押したときに反映されます。
              </p>
            </div>
          </div>
        )}
      </section>

      {message && (
        <p role="status" aria-live="polite">
          {message}
        </p>
      )}

      <section style={panel}>
        <h2>⭐ お気に入りコーデ（{favorites.length}件）</h2>

        {favorites.length === 0 && (
          <p>お気に入りはまだありません。</p>
        )}

        {favorites.map((favorite) => {
          const items = favorite.ids
            .map((id) => clothes.find((x) => x.id === id))
            .filter((x): x is Clothing => Boolean(x));

          return (
            <div
              key={favorite.key}
              style={{
                padding: 14,
                border: "1px solid #ddd",
                borderRadius: 12,
                marginBottom: 12,
              }}
            >
              <strong>
                {items.map((x) => x.name).join("・")}
              </strong>

              <p style={{ fontSize: 13 }}>
                保存日：
                {new Date(favorite.savedAt).toLocaleDateString("ja-JP")}
              </p>

              <button
                type="button"
                style={buttonStyle}
                onClick={() => showFavorite(favorite)}
              >
                👕 表示する
              </button>

              <button
                type="button"
                style={{
                  ...buttonStyle,
                  background: "#fee2e2",
                  color: "#b91c1c",
                }}
                onClick={() => removeFavorite(favorite.key)}
              >
                🗑 削除
              </button>
            </div>
          );
        })}
      </section>

      <section style={panel}>
        <h2>🧥 マイクローゼット（{clothes.length}着）</h2>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          {clothes.map((item) => clothingCard(item, true))}
        </div>
      </section>

      <footer
        style={{
          textAlign: "center",
          fontSize: 13,
          color: "#64748b",
        }}
      >
        <p>
          コレキテ 無料版 v5
          <br />
          色彩理論 × 気分 × 天気 × 好み
        </p>
        <p>
          外部AIを使わず、登録情報と評価履歴から提案します。
        </p>
      </footer>
    </main>
  );
}