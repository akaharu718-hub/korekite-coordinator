/**
 * コレキテ無料版 v3
 * 外部AI不要
 * 気温・天気・色彩理論によるコーディネート
 */

type Item = {
  id: string;
  name: string;
  category: string;
  color: string;
  note: string;
  sleeve: string;
  thickness: string;
  rainProtection: string;
};

type Color = {
  h: number;
  s: number;
  l: number;
};

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });

const palette: Record<string, Color> = {
  ブラック: { h: 0, s: 0, l: 10 },
  黒: { h: 0, s: 0, l: 10 },
  ホワイト: { h: 0, s: 0, l: 95 },
  白: { h: 0, s: 0, l: 95 },
  グレー: { h: 0, s: 0, l: 50 },
  灰: { h: 0, s: 0, l: 50 },
  ベージュ: { h: 40, s: 20, l: 80 },
  ネイビー: { h: 225, s: 50, l: 25 },
  紺: { h: 225, s: 50, l: 25 },
  水色: { h: 205, s: 65, l: 80 },
  ブルー: { h: 215, s: 75, l: 55 },
  青: { h: 215, s: 75, l: 55 },
  レッド: { h: 0, s: 80, l: 55 },
  赤: { h: 0, s: 80, l: 55 },
  オレンジ: { h: 30, s: 85, l: 65 },
  橙: { h: 30, s: 85, l: 65 },
  黄: { h: 55, s: 80, l: 85 },
  グリーン: { h: 130, s: 65, l: 45 },
  緑: { h: 130, s: 65, l: 45 },
  青緑: { h: 180, s: 70, l: 53 },
  紫: { h: 275, s: 65, l: 55 },
  ピンク: { h: 335, s: 65, l: 78 },
  ブラウン: { h: 28, s: 45, l: 35 },
  茶: { h: 28, s: 45, l: 35 },
  カーキ: { h: 75, s: 35, l: 44 },
};

function getColor(text: string): Color | null {
  const key = Object.keys(palette)
    .sort((a, b) => b.length - a.length)
    .find((k) => text.includes(k));

  if (!key) return null;

  const color = { ...palette[key] };

  if (/くすみ|淡い|薄い/.test(text)) color.s = Math.min(color.s, 30);
  if (/鮮やか/.test(text)) color.s = Math.max(color.s, 85);
  if (/明るい/.test(text)) color.l = Math.max(color.l, 75);
  if (/暗い/.test(text)) color.l = Math.min(color.l, 30);

  return color;
}

function hueDistance(a: Color, b: Color): number {
  const difference = Math.abs(a.h - b.h);
  return Math.min(difference, 360 - difference);
}

function colorScore(a: Item, b: Item, mood: string): number {
  const x = getColor(a.color);
  const y = getColor(b.color);

  if (!x || !y) return 8;

  const neutral = x.s < 12 || y.s < 12;
  const distance = hueDistance(x, y);
  const lightDiff = Math.abs(x.l - y.l);
  const saturationDiff = Math.abs(x.s - y.s);

  let score = 0;

  // 色相調和
  if (neutral) score += 25;
  else if (distance < 20) score += 24;
  else if (distance < 60) score += 22;
  else if (distance >= 150) score += 20;
  else score += 12;

  // 明度差とトーン
  if (lightDiff >= 20) score += 8;
  if (saturationDiff < 25) score += 8;

  // 気分による調整
  if (mood === "爽やか") {
    score += (x.l + y.l) / 15;
  } else if (mood === "落ち着いた") {
    score += (200 - x.s - y.s) / 15;
  } else if (mood === "個性的") {
    if (!neutral) score += distance / 10;
  } else if (mood === "シンプル") {
    if (neutral) score += 12;
  }

  return score;
}

function itemText(item: Item): string {
  return `${item.name} ${item.note}`;
}

function shortSleeve(item: Item): boolean {
  return (
    item.sleeve === "半袖" ||
    item.sleeve === "袖なし" ||
    /半袖|ノースリーブ|タンクトップ|袖なし/.test(itemText(item))
  );
}

function thickItem(item: Item): boolean {
  return (
    item.thickness === "厚手" ||
    /厚手|裏起毛|フリース|ウール|ダウン|セーター/.test(itemText(item))
  );
}

function thinItem(item: Item): boolean {
  return (
    item.thickness === "薄手" ||
    /薄手|シアー|リネン|麻/.test(itemText(item))
  );
}

function rainScore(item: Item): number {
  if (
    item.rainProtection === "防水" ||
    /防水|レイン|ゴアテックス/.test(itemText(item))
  ) return 30;

  if (
    item.rainProtection === "撥水" ||
    /撥水/.test(itemText(item))
  ) return 15;

  return 0;
}

function suitable(item: Item, temp: number | null): boolean {
  if (temp === null) return true;

  if (item.category === "トップス") {
    if (temp < 13 && shortSleeve(item)) return false;
    if (temp < 5 && thinItem(item) && !thickItem(item)) return false;
    if (temp >= 28 && thickItem(item)) return false;
  }

  return true;
}

function temperatureScore(item: Item, temp: number | null): number {
  if (temp === null) return 0;

  let score = 0;

  if (temp < 10) {
    if (thickItem(item)) score += 25;
    if (thinItem(item)) score -= 15;
  } else if (temp < 18) {
    if (thickItem(item)) score += 12;
  } else if (temp >= 25) {
    if (thinItem(item)) score += 20;
    if (thickItem(item)) score -= 25;
    if (shortSleeve(item)) score += 15;
  }

  return score;
}

function pairScore(
  top: Item,
  bottom: Item,
  mood: string,
  temp: number | null,
  weather: string
): number {
  const raining = /雨|雪|rain|snow/i.test(weather);

  return (
    colorScore(top, bottom, mood) +
    temperatureScore(top, temp) +
    temperatureScore(bottom, temp) +
    (raining ? rainScore(top) + rainScore(bottom) : 0)
  );
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") {
      return json({ error: "POSTのみ利用できます" }, 405);
    }

    try {
      const body: any = await request.json();

      if (
        !Array.isArray(body.clothes) ||
        body.clothes.length < 1 ||
        body.clothes.length > 100
      ) {
        return json({ error: "服を1〜100着登録してください" }, 400);
      }

      const items: Item[] = body.clothes
        .filter((x: unknown) =>
          x !== null && typeof x === "object" && !Array.isArray(x)
        )
        .map((x: any) => ({
          id: String(x.id || ""),
          name: String(x.name || ""),
          category: String(x.category || ""),
          color: String(x.color || "不明"),
          note: String(x.note || ""),
          sleeve: String(x.sleeve || "不明"),
          thickness: String(x.thickness || "不明"),
          rainProtection: String(x.rainProtection || "不明"),
        }));

      if (!items.length) {
        return json({ error: "服のデータがありません" }, 400);
      }

      const temp =
        typeof body.temperature === "number" &&
        Number.isFinite(body.temperature)
          ? body.temperature
          : null;

      const weather = String(body.weather || "不明");
      const mood = String(body.mood || "おまかせ");
      const raining = /雨|雪|rain|snow/i.test(weather);

      const tops = items.filter(
        (x) => x.category === "トップス" && suitable(x, temp)
      );
      const bottoms = items.filter((x) => x.category === "ボトムス");

      if (!tops.length) {
        return json({
          ids: [],
          reason: "気温に適したトップスが登録されていません。長袖などを登録してください。",
        });
      }

      if (!bottoms.length) {
        return json({
          ids: [],
          reason: "ボトムスが登録されていません。ボトムスを登録してください。",
        });
      }

      let bestTop = tops[0];
      let bestBottom = bottoms[0];
      let bestScore = -Infinity;

      for (const top of tops) {
        for (const bottom of bottoms) {
          const score = pairScore(top, bottom, mood, temp, weather);
          if (score > bestScore) {
            bestScore = score;
            bestTop = top;
            bestBottom = bottom;
          }
        }
      }

      const selected: Item[] = [bestTop, bestBottom];

      // アウター
      const outers = items.filter((x) => x.category === "アウター");

      if (outers.length && ((temp !== null && temp < 16) || raining)) {
        const outer = outers
          .slice()
          .sort((a, b) => {
            const score = (item: Item) =>
              temperatureScore(item, temp) +
              (raining ? rainScore(item) : 0) +
              colorScore(item, bestTop, mood) * 0.3 +
              colorScore(item, bestBottom, mood) * 0.2;

            return score(b) - score(a);
          })[0];

        selected.push(outer);
      }

      // 靴
      const shoes = items.filter((x) => x.category === "靴");

      if (shoes.length) {
        const shoe = shoes
          .slice()
          .sort((a, b) => {
            const score = (item: Item) =>
              (raining ? rainScore(item) : 0) +
              colorScore(item, bestBottom, mood) * 0.4;

            return score(b) - score(a);
          })[0];

        selected.push(shoe);
      }

      const ids = [...new Set(selected.map((x) => x.id))];

      const names = selected.map((x) => x.name).join("・");

      const temperatureReason =
        temp === null
          ? "気温情報がないため、"
          : `気温${temp}℃を考慮し、`;

      const weatherReason = raining
        ? "雨や雪への対応も考慮しました。"
        : "";

      const reason =
        `${temperatureReason}${mood}の気分に合わせて、` +
        `色相・明度・彩度の調和を評価し、` +
        `「${names}」を選びました。` +
        weatherReason +
        "服の登録情報に基づく簡易判定です。";

      return json({ ids, reason });
    } catch {
      return json({ error: "登録情報を読み取れませんでした" }, 400);
    }
  },
};