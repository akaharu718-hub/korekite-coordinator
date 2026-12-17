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
};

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
};

const inputStyle: CSSProperties = {
  padding: 10,
  width: "100%",
  maxWidth: 400,
  borderRadius: 8,
  border: "1px solid #ccc",
  boxSizing: "border-box",
};

function loadClothes(): Clothing[] {
  try {
    const stored = JSON.parse(
      localStorage.getItem("clothes") || "[]"
    );

    if (!Array.isArray(stored)) return [];

    return stored.map((item) => ({
      id: String(item.id || crypto.randomUUID()),
      name: String(item.name || "名前なし"),
      category: String(item.category || "トップス"),
      image: String(item.image || ""),
      color: String(item.color || "不明"),
      note: String(item.note || ""),
    }));
  } catch {
    return [];
  }
}

export default function App() {
  const [clothes, setClothes] =
    useState<Clothing[]>(loadClothes);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("トップス");
  const [image, setImage] = useState("");
  const [color, setColor] = useState("");
  const [note, setNote] = useState("");

  const [mood, setMood] = useState("おまかせ");

  const [weather, setWeather] = useState("取得中");
  const [temperature, setTemperature] =
    useState<number | null>(null);

  const [locationStatus, setLocationStatus] =
    useState("位置情報を確認中");

  const [outfitIds, setOutfitIds] =
    useState<string[]>([]);

  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [message, setMessage] = useState("");

  // 服のデータを保存
  useEffect(() => {
    try {
      localStorage.setItem(
        "clothes",
        JSON.stringify(clothes)
      );
    } catch {
      setMessage(
        "保存容量が足りません。画像を減らしてください。"
      );
    }
  }, [clothes]);

  // 現在地から天気を取得
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationStatus("位置情報を利用できません");
      setWeather("不明");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;

          const url =
            `https://api.open-meteo.com/v1/forecast?` +
            `latitude=${lat}&longitude=${lon}` +
            `&current=temperature_2m,weather_code`;

          const response = await fetch(url);

          if (!response.ok) {
            throw new Error("天気取得エラー");
          }

          const data = await response.json();

          setTemperature(
            data.current.temperature_2m
          );

          const code = data.current.weather_code;

          if (code === 0) {
            setWeather("晴れ");
          } else if (code <= 3) {
            setWeather("曇り");
          } else if (
            [51, 53, 55, 61, 63, 65, 80, 81, 82]
              .includes(code)
          ) {
            setWeather("雨");
          } else if (
            [71, 73, 75, 85, 86].includes(code)
          ) {
            setWeather("雪");
          } else {
            setWeather("その他");
          }

          setLocationStatus("現在地を取得しました");
        } catch {
          setWeather("不明");
          setLocationStatus(
            "天気を取得できませんでした"
          );
        }
      },
      () => {
        setWeather("不明");
        setLocationStatus(
          "位置情報が許可されていません"
        );
      },
      { timeout: 10000 }
    );
  }, []);

  // 写真を読み込み、色を自動判定
  async function handleImage(
    e: ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("画像ファイルを選んでください");
      return;
    }

    if (file.size > 1_500_000) {
      setMessage(
        "画像は1.5MB以下にしてください"
      );
      return;
    }

    setAnalyzing(true);
    setMessage("写真の色を解析しています...");

    try {
      const detectedColor =
        await detectClothingColor(file);

      setColor(detectedColor);

      const reader = new FileReader();

      reader.onload = () => {
        setImage(String(reader.result));
      };

      reader.readAsDataURL(file);

      setMessage(
        `🎨 推定カラー：${detectedColor}（手動変更できます）`
      );
    } catch {
      setMessage(
        "色を判定できませんでした。手動入力してください。"
      );
    } finally {
      setAnalyzing(false);
    }
  }

  // 服を登録
  function addClothes() {
    if (!name.trim()) {
      setMessage("服の名前を入力してください");
      return;
    }

    if (analyzing) {
      setMessage("色の判定が完了してから登録してください");
      return;
    }

    const newClothing: Clothing = {
      id: crypto.randomUUID(),
      name: name.trim(),
      category,
      image,
      color: color.trim() || "不明",
      note: note.trim(),
    };

    setClothes((prev) => [
      ...prev,
      newClothing,
    ]);

    setName("");
    setCategory("トップス");
    setImage("");
    setColor("");
    setNote("");
    setOutfitIds([]);

    setMessage("✅ 服を登録しました！");
  }

  // コーデを提案
  async function generateOutfit() {
    if (clothes.length === 0) {
      setMessage(
        "先に服を登録してください"
      );
      return;
    }

    setBusy(true);
    setMessage("");
    setOutfitIds([]);
    setReason("");

    try {
      const response = await fetch(
        "/api/outfit",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            clothes: clothes.map(
              ({
                id,
                name,
                category,
                color,
                note,
              }) => ({
                id,
                name,
                category,
                color,
                note,
              })
            ),
            mood,
            weather,
            temperature,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "コーデ提案に失敗しました"
        );
      }

      setOutfitIds(data.ids);
      setReason(data.reason);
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

  // 服を削除
  function deleteClothing(id: string) {
    setClothes((prev) =>
      prev.filter((item) => item.id !== id)
    );

    setOutfitIds([]);

    setMessage("服を削除しました");
  }

  const outfit = outfitIds
    .map((id) =>
      clothes.find((item) => item.id === id)
    )
    .filter(
      (item): item is Clothing =>
        Boolean(item)
    );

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
        <p>
          色彩理論で考える
          あなたのコーディネーター
        </p>
      </header>

      {/* 天気 */}
      <section style={panel}>
        <h2>🌤 今日の天気</h2>

        <p>{locationStatus}</p>

        <p>
          天気：{weather}
          <br />
          気温：
          {temperature === null
            ? "不明"
            : `${temperature}℃`}
        </p>
      </section>

      {/* 服の登録 */}
      <section style={panel}>
        <h2>📸 服を登録</h2>

        <label>
          服の名前
          <br />
          <input
            value={name}
            onChange={(e) =>
              setName(e.target.value)
            }
            placeholder="例：青いパーカー"
            style={inputStyle}
          />
        </label>

        <br />
        <br />

        <label>
          カテゴリー
          <br />
          <select
            value={category}
            onChange={(e) =>
              setCategory(e.target.value)
            }
            style={inputStyle}
          >
            {categories.map((item) => (
              <option key={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <br />
        <br />

        <label>
          写真を選択
          <br />
          <input
            type="file"
            accept="image/*"
            onChange={handleImage}
          />
        </label>

        <p style={{ fontSize: 13 }}>
          写真からメインカラーを自動推定します。
        </p>

        {image && (
          <img
            src={image}
            alt="登録する服"
            style={{
              width: 180,
              maxWidth: "100%",
              borderRadius: 12,
              display: "block",
              marginBottom: 16,
            }}
          />
        )}

        {analyzing && (
          <p>🎨 色を解析中...</p>
        )}

        <label>
          🎨 メインカラー
          <br />
          <input
            value={color}
            onChange={(e) =>
              setColor(e.target.value)
            }
            placeholder="例：青"
            style={inputStyle}
          />
        </label>

        <p style={{ fontSize: 13 }}>
          判定が間違っていたら修正できます。
        </p>

        <label>
          服の特徴
          <br />
          <input
            value={note}
            onChange={(e) =>
              setNote(e.target.value)
            }
            placeholder="例：無地、厚手、ゆったり"
            style={inputStyle}
          />
        </label>

        <br />
        <br />

        <button
          type="button"
          style={buttonStyle}
          onClick={addClothes}
          disabled={analyzing}
        >
          ＋ 服を登録する
        </button>
      </section>

      {/* コーデ提案 */}
      <section style={panel}>
        <h2>✨ 今日のおすすめコーデ</h2>

        <label>
          今日の気分
          <br />
          <select
            value={mood}
            onChange={(e) =>
              setMood(e.target.value)
            }
            style={inputStyle}
          >
            {moods.map((item) => (
              <option key={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <br />
        <br />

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

        {outfit.length > 0 && (
          <div style={{ marginTop: 25 }}>
            <h3>👕 おすすめの組み合わせ</h3>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 16,
              }}
            >
              {outfit.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: 12,
                    width: 180,
                    borderRadius: 12,
                    border: "1px solid #ddd",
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

                  <strong>{item.name}</strong>

                  <p>
                    {item.category}
                    <br />
                    🎨 {item.color}
                  </p>
                </div>
              ))}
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
              <p>{reason}</p>
            </div>
          </div>
        )}
      </section>

      {/* メッセージ */}
      {message && (
        <p role="status" aria-live="polite">
          {message}
        </p>
      )}

      {/* クローゼット */}
      <section style={panel}>
        <h2>
          🧥 マイクローゼット
          （{clothes.length}着）
        </h2>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          {clothes.map((item) => (
            <div
              key={item.id}
              style={{
                width: 180,
                padding: 12,
                border: "1px solid #ddd",
                borderRadius: 12,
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

              <p>{item.note}</p>

              <button
                type="button"
                onClick={() =>
                  deleteClothing(item.id)
                }
                style={{
                  padding: "8px 12px",
                  color: "#b91c1c",
                  borderRadius: 8,
                  border: "1px solid #fecaca",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                🗑 削除
              </button>
            </div>
          ))}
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
          コレキテ 無料版
          <br />
          色彩理論 × 気分 × 天気
        </p>
        <p>
          写真の色判定は簡易的な推定です。
          服が写真の中央にあると判定しやすくなります。
        </p>
      </footer>
    </main>
  );
}