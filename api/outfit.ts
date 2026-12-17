/**
 * コレキテ無料版 v4
 * 外部AI不要
 * 色彩理論・気温・天気・服の特徴に対応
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
  length: string;
  shoeType: string;
  accessoryType: string;
};

type Color = {
  h: number;
  s: number;
  l: number;
};

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
    },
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
  黄色: { h: 55, s: 80, l: 85 },
  黄: { h: 55, s: 80, l: 85 },
  グリーン: { h: 130, s: 65, l: 45 },
  緑: { h: 130, s: 65, l: 45 },
  青緑: { h: 180, s: 70, l: 53 },
  パープル: { h: 275, s: 65, l: 55 },
  紫: { h: 275, s: 65, l: 55 },
  ピンク: { h: 335, s: 65, l: 78 },
  ブラウン: { h: 28, s: 45, l: 35 },
  茶: { h: 28, s: 45, l: 35 },
  カーキ: { h: 75, s: 35, l: 44 },
};

const colorNames = Object.keys(palette).sort(
  (a, b) => b.length - a.length
);

function getColor(text: string): Color | null {
  const key = colorNames.find((name) =>
    text.includes(name)
  );

  if (!key) return null;

  const color = { ...palette[key] };

  if (/くすみ|淡い|薄い/.test(text)) {
    color.s = Math.min(color.s, 30);
  }

  if (/鮮やか/.test(text)) {
    color.s = Math.max(color.s, 85);
  }

  if (/明るい/.test(text)) {
    color.l = Math.max(color.l, 75);
  }

  if (/暗い/.test(text)) {
    color.l = Math.min(color.l, 30);
  }

  return color;
}

function hueDistance(a: Color, b: Color): number {
  const diff = Math.abs(a.h - b.h);
  return Math.min(diff, 360 - diff);
}

function colorScore(
  a: Item,
  b: Item,
  mood: string
): number {
  const x = getColor(a.color);
  const y = getColor(b.color);

  if (!x || !y) return 8;

  const neutral = x.s < 12 || y.s < 12;
  const distance = hueDistance(x, y);

  const lightDiff = Math.abs(x.l - y.l);
  const saturationDiff = Math.abs(x.s - y.s);

  let score = 0;

  // 色相調和
  if (neutral) {
    score += 25;
  } else if (distance < 20) {
    // 同系色
    score += 24;
  } else if (distance < 60) {
    // 類似色
    score += 22;
  } else if (distance >= 150) {
    // 補色
    score += 20;
  } else {
    score += 12;
  }

  // 明度のコントラスト
  if (lightDiff >= 20) {
    score += 8;
  }

  // トーンの統一
  if (saturationDiff < 25) {
    score += 8;
  }

  // 気分
  if (mood === "爽やか") {
    score += (x.l + y.l) / 15;
  }

  if (mood === "落ち着いた") {
    score += (200 - x.s - y.s) / 15;
  }

  if (mood === "個性的" && !neutral) {
    score += distance / 10;
  }

  if (mood === "シンプル" && neutral) {
    score += 12;
  }

  return score;
}

function itemText(item: Item): string {
  return `${item.name} ${item.note}`;
}

function isShortSleeve(item: Item): boolean {
  return (
    item.sleeve === "半袖" ||
    item.sleeve === "袖なし" ||
    /半袖|ノースリーブ|タンクトップ/.test(
      itemText(item)
    )
  );
}

function isThick(item: Item): boolean {
  return (
    item.thickness === "厚手" ||
    /厚手|裏起毛|フリース|ウール|ダウン/.test(
      itemText(item)
    )
  );
}

function isThin(item: Item): boolean {
  return (
    item.thickness === "薄手" ||
    /薄手|シアー|リネン/.test(itemText(item))
  );
}

function isShortBottom(item: Item): boolean {
  return (
    item.length === "ショート丈" ||
    /短パン|ショートパンツ|ハーフパンツ/.test(
      itemText(item)
    )
  );
}

function isSandal(item: Item): boolean {
  return (
    item.shoeType === "サンダル" ||
    /サンダル|ビーチサンダル/.test(
      itemText(item)
    )
  );
}

function rainScore(item: Item): number {
  if (
    item.rainProtection === "防水" ||
    /防水|レイン|ゴアテックス/.test(
      itemText(item)
    )
  ) {
    return 30;
  }

  if (
    item.rainProtection === "撥水" ||
    /撥水/.test(itemText(item))
  ) {
    return 15;
  }

  return 0;
}

function suitable(
  item: Item,
  temp: number | null
): boolean {
  if (temp === null) return true;

  if (item.category === "トップス") {
    if (temp < 13 && isShortSleeve(item)) {
      return false;
    }

    if (
      temp < 5 &&
      isThin(item) &&
      !isThick(item)
    ) {
      return false;
    }

    if (temp >= 28 && isThick(item)) {
      return false;
    }
  }

  if (item.category === "ボトムス") {
    if (temp < 13 && isShortBottom(item)) {
      return false;
    }
  }

  if (item.category === "靴") {
    if (temp < 13 && isSandal(item)) {
      return false;
    }
  }

  return true;
}

function temperatureScore(
  item: Item,
  temp: number | null
): number {
  if (temp === null) return 0;

  let score = 0;

  if (temp < 10) {
    if (isThick(item)) score += 25;
    if (isThin(item)) score -= 15;
  } else if (temp < 18) {
    if (isThick(item)) score += 12;
  } else if (temp >= 25) {
    if (isThin(item)) score += 20;
    if (isThick(item)) score -= 25;
    if (isShortSleeve(item)) score += 15;
    if (isShortBottom(item)) score += 10;
    if (isSandal(item)) score += 8;
  }

  return score;
}

function fullOutfitColorScore(
  selected: Item[],
  mood: string
): number {
  let total = 0;
  let count = 0;

  for (let i = 0; i < selected.length; i++) {
    for (let j = i + 1; j < selected.length; j++) {
      total += colorScore(
        selected[i],
        selected[j],
        mood
      );
      count++;
    }
  }

  if (!count) return 0;

  return total / count;
}

function totalScore(
  selected: Item[],
  mood: string,
  temp: number | null,
  weather: string
): number {
  const raining = /雨|雪/i.test(weather);

  let score = fullOutfitColorScore(
    selected,
    mood
  );

  for (const item of selected) {
    score += temperatureScore(item, temp);

    if (raining) {
      score += rainScore(item);
    }
  }

  return score;
}

function bestCombination(
  tops: Item[],
  bottoms: Item[],
  outers: Item[],
  shoes: Item[],
  mood: string,
  temp: number | null,
  weather: string
): Item[] {
  const raining = /雨|雪/i.test(weather);

  const needOuter =
    (temp !== null && temp < 16) ||
    raining;

  const outerOptions: (Item | null)[] =
    needOuter && outers.length
      ? outers
      : [null];

  const shoeOptions: (Item | null)[] =
    shoes.length ? shoes : [null];

  let best: Item[] = [];
  let bestScore = -Infinity;

  for (const top of tops) {
    for (const bottom of bottoms) {
      for (const outer of outerOptions) {
        for (const shoe of shoeOptions) {
          const selected = [
            top,
            bottom,
            outer,
            shoe,
          ].filter(
            (x): x is Item => x !== null
          );

          const score = totalScore(
            selected,
            mood,
            temp,
            weather
          );

          if (score > bestScore) {
            bestScore = score;
            best = selected;
          }
        }
      }
    }
  }

  return best;
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") {
      return json(
        { error: "POSTのみ利用できます" },
        405
      );
    }

    try {
      const body: any = await request.json();

      if (
        !Array.isArray(body.clothes) ||
        body.clothes.length < 1 ||
        body.clothes.length > 100
      ) {
        return json(
          { error: "服を1〜100着登録してください" },
          400
        );
      }

      const items: Item[] = body.clothes
        .filter(
          (x: unknown) =>
            x !== null &&
            typeof x === "object" &&
            !Array.isArray(x)
        )
        .map((x: any) => ({
          id: String(x.id || ""),
          name: String(x.name || ""),
          category: String(x.category || ""),
          color: String(x.color || "不明"),
          note: String(x.note || ""),
          sleeve: String(x.sleeve || "不明"),
          thickness: String(x.thickness || "不明"),
          rainProtection: String(
            x.rainProtection || "不明"
          ),
          length: String(x.length || "不明"),
          shoeType: String(x.shoeType || "不明"),
          accessoryType: String(
            x.accessoryType || "不明"
          ),
        }));

      const temp =
        typeof body.temperature === "number" &&
        Number.isFinite(body.temperature)
          ? body.temperature
          : null;

      const weather = String(
        body.weather || "不明"
      );

      const mood = String(
        body.mood || "おまかせ"
      );

      const tops = items.filter(
        (x) =>
          x.category === "トップス" &&
          suitable(x, temp)
      );

      const bottoms = items.filter(
        (x) =>
          x.category === "ボトムス" &&
          suitable(x, temp)
      );

      const outers = items.filter(
        (x) =>
          x.category === "アウター" &&
          suitable(x, temp)
      );

      const shoes = items.filter(
        (x) =>
          x.category === "靴" &&
          suitable(x, temp)
      );

      if (!tops.length) {
        return json({
          ids: [],
          reason:
            "気温に適したトップスがありません。長袖などを登録・編集してください。",
        });
      }

      if (!bottoms.length) {
        return json({
          ids: [],
          reason:
            "気温に適したボトムスがありません。長ズボンなどを登録・編集してください。",
        });
      }

      const selected = bestCombination(
        tops,
        bottoms,
        outers,
        shoes,
        mood,
        temp,
        weather
      );

      const ids = selected.map(
        (item) => item.id
      );

      const names = selected
        .map((item) => item.name)
        .join("・");

      const raining = /雨|雪/i.test(weather);

      const temperatureReason =
        temp === null
          ? "気温情報がないため、"
          : `気温${temp}℃を考慮し、`;

      const weatherReason = raining
        ? "雨や雪への対応も評価しました。"
        : "";

      const reason =
        `${temperatureReason}` +
        `${mood}の気分に合わせて、` +
        `色相・明度・彩度の調和を評価し、` +
        `「${names}」を選びました。` +
        weatherReason +
        "登録情報に基づく簡易判定です。";

      return json({
        ids,
        reason,
      });
    } catch {
      return json(
        {
          error:
            "登録情報を読み取れませんでした",
        },
        400
      );
    }
  },
};