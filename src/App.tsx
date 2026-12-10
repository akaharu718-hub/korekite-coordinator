import { useEffect, useState } from "react";

type Clothing = {
  name: string;
  category: string;
  image: string;
};

function App() {
  const [clothes, setClothes] = useState<Clothing[]>([]);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("トップス");
  const [image, setImage] = useState("");

  const [weather, setWeather] = useState("取得中...");
  const [temperature, setTemperature] = useState<number | null>(null);
  const [locationStatus, setLocationStatus] =
    useState("位置情報取得中...");

  const [outfit, setOutfit] = useState<Clothing[]>([]);
  const [reason, setReason] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("clothes");

    if (saved) {
      setClothes(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "clothes",
      JSON.stringify(clothes)
    );
  }, [clothes]);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          setLocationStatus("📍現在地取得成功");

          const lat = position.coords.latitude;
          const lon = position.coords.longitude;

          const res = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`
          );

          const data = await res.json();

          const temp =
            data.current.temperature_2m;

          setTemperature(temp);

          const code =
            data.current.weather_code;

          if (code === 0) {
            setWeather("晴れ");
          } else if (code <= 3) {
            setWeather("曇り");
          } else {
            setWeather("雨");
          }
        } catch {
          setWeather("取得失敗");
        }
      },
      () => {
        setLocationStatus(
          "位置情報を許可してください"
        );
      }
    );
  }, []);

  const handleImage = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onloadend = () => {
      setImage(reader.result as string);
    };

    reader.readAsDataURL(file);
  };

  const addClothes = () => {
    if (!name) return;

    setClothes([
      ...clothes,
      {
        name,
        category,
        image,
      },
    ]);

    setName("");
    setCategory("トップス");
    setImage("");
  };

  const deleteClothes = (
    index: number
  ) => {
    const updated = clothes.filter(
      (_, i) => i !== index
    );

    setClothes(updated);
  };

  const generateOutfit = () => {
    const tops = clothes.filter(
      (c) => c.category === "トップス"
    );

    const bottoms = clothes.filter(
      (c) => c.category === "ボトムス"
    );

    const shoes = clothes.filter(
      (c) => c.category === "靴"
    );

    const outers = clothes.filter(
      (c) => c.category === "アウター"
    );

    const result: Clothing[] = [];

    if (tops.length) {
      result.push(
        tops[Math.floor(Math.random() * tops.length)]
      );
    }

    if (bottoms.length) {
      result.push(
        bottoms[
          Math.floor(
            Math.random() * bottoms.length
          )
        ]
      );
    }

    if (shoes.length) {
      result.push(
        shoes[
          Math.floor(
            Math.random() * shoes.length
          )
        ]
      );
    }

    let message = "";

    if (
      temperature !== null &&
      temperature < 12 &&
      outers.length
    ) {
      result.push(
        outers[
          Math.floor(
            Math.random() * outers.length
          )
        ]
      );

      message =
        "気温が低いのでアウターを追加しました。";
    }

    if (weather === "雨") {
      message +=
        " 雨予報なので足元に注意してください。";
    }

    if (!message) {
      message =
        "今日の天気に合わせたおすすめコーデです。";
    }

    setReason(message);
    setOutfit(result);
  };

  return (
    <div
      style={{
        padding: "20px",
        maxWidth: "800px",
        margin: "0 auto",
      }}
    >
      <h1>
        👕 コレ着て！コーディネーター
      </h1>

      <h2>今日の天気</h2>

      <p>{locationStatus}</p>

      <p>☁️ 天気: {weather}</p>

      <p>
        🌡️ 気温:
        {temperature !== null
          ? `${temperature}℃`
          : "--"}
      </p>

      <hr />

      <h2>服を登録</h2>

      <input
        type="text"
        placeholder="服の名前"
        value={name}
        onChange={(e) =>
          setName(e.target.value)
        }
      />

      <br />
      <br />

      <select
        value={category}
        onChange={(e) =>
          setCategory(e.target.value)
        }
      >
        <option>トップス</option>
        <option>ボトムス</option>
        <option>アウター</option>
        <option>靴</option>
        <option>小物</option>
      </select>

      <br />
      <br />

      <input
        type="file"
        accept="image/*"
        onChange={handleImage}
      />

      <br />
      <br />

      {image && (
        <img
          src={image}
          alt="プレビュー"
          width={250}
        />
      )}

      <br />
      <br />

      <button onClick={addClothes}>
        服を登録
      </button>

      <hr />

      <button
        onClick={generateOutfit}
      >
        🎯 今日のおすすめコーデ
      </button>

      {outfit.length > 0 && (
        <>
          <h2>おすすめコーデ</h2>

          {outfit.map((item, index) => (
            <p key={index}>
              {item.category}：
              {item.name}
            </p>
          ))}

          <p>
            <strong>理由：</strong>
            {reason}
          </p>
        </>
      )}

      <hr />

      <h2>登録した服</h2>

      {clothes.map((item, index) => (
        <div
          key={index}
          style={{
            border: "1px solid #444",
            padding: "10px",
            marginBottom: "15px",
            borderRadius: "10px",
          }}
        >
          {item.image && (
            <img
              src={item.image}
              alt={item.name}
              width={180}
            />
          )}

          <h3>{item.name}</h3>

          <p>
            カテゴリ：
            {item.category}
          </p>

          <button
            onClick={() =>
              deleteClothes(index)
            }
          >
            🗑️ 削除
          </button>
        </div>
      ))}
    </div>
  );
}

export default App;