/**
 * コレキテ無料版 v5
 * 外部AI不要
 * 色彩理論・気分・気温・天気・好み学習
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

type Mood =
  | "おまかせ"
  | "爽やか"
  | "落ち着いた"
  | "個性的"
  | "シンプル";

type Style =
  | "バランス"
  | "モード"
  | "アクセント"
  | "グラデーション";

type Candidate = {
  ids: string[];
  reason: string;
  style: Style;
  score: number;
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
  チャコール: { h: 0, s: 0, l: 25 },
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

function isRainBoot(item: Item): boolean {
  return /長靴|レインブーツ/.test(itemText(item));
}

function rainScore(item: Item): number {
  if (
    item.rainProtection === "防水" ||
    /防水|レイン|ゴアテックス/.test(
      itemText(item)
    )
  ) return 12;

  if (
    item.rainProtection === "撥水" ||
    /撥水/.test(itemText(item))
  ) return 7;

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

    if (temp < 5 && isThin(item) && !isThick(item)) {
      return false;
    }

    if (temp >= 28 && isThick(item)) {
      return false;
    }
  }

  if (
    item.category === "ボトムス" &&
    temp < 13 &&
    isShortBottom(item)
  ) return false;

  if (
    item.category === "靴" &&
    temp < 13 &&
    isSandal(item)
  ) return false;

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

function harmonyScore(a: Item, b: Item): number {
  const x = getColor(a.color);
  const y = getColor(b.color);

  if (!x || !y) return 5;

  const neutral = x.s < 12 || y.s < 12;
  const d = hueDistance(x, y);

  const lightDiff = Math.abs(x.l - y.l);
  const satDiff = Math.abs(x.s - y.s);

  let score = 0;

  if (neutral) score += 20;
  else if (d < 20) score += 24;
  else if (d < 60) score += 22;
  else if (d >= 150) score += 18;
  else score += 12;

  if (lightDiff >= 20) score += 8;
  if (satDiff < 25) score += 8;

  return score;
}

function basicColorScore(selected: Item[]): number {
  let total = 0;
  let count = 0;

  for (let i = 0; i < selected.length; i++) {
    for (let j = i + 1; j < selected.length; j++) {
      total += harmonyScore(
        selected[i],
        selected[j]
      );
      count++;
    }
  }

  return count ? total / count : 0;
}

function moodScore(
  selected: Item[],
  mood: Mood
): number {
  const colors = selected
    .map((item) => getColor(item.color))
    .filter((x): x is Color => x !== null);

  if (!colors.length) return 0;

  const avgLight =
    colors.reduce((sum, x) => sum + x.l, 0) /
    colors.length;

  const avgSat =
    colors.reduce((sum, x) => sum + x.s, 0) /
    colors.length;

  const neutralCount = colors.filter(
    (x) => x.s < 12
  ).length;

  if (mood === "爽やか") {
    return avgLight * 0.5 +
      (100 - Math.abs(avgSat - 40)) * 0.2;
  }

  if (mood === "落ち着いた") {
    return (100 - avgSat) * 0.45 +
      (100 - Math.abs(avgLight - 35)) * 0.2;
  }

  if (mood === "シンプル") {
    return neutralCount * 18 +
      (100 - avgSat) * 0.2;
  }

  return 10;
}

function modeScore(selected: Item[]): number {
  const colors = selected.map(
    (item) => getColor(item.color)
  );

  if (colors.some((x) => x === null)) return 0;

  const valid = colors as Color[];

  const darkCount = valid.filter(
    (x) => x.l <= 35
  ).length;

  const lowSatCount = valid.filter(
    (x) => x.s <= 25
  ).length;

  return (
    (darkCount + lowSatCount) /
    (valid.length * 2)
  ) * 65;
}

function accentScore(selected: Item[]): number {
  const colors = selected
    .map((item) => getColor(item.color))
    .filter((x): x is Color => x !== null);

  if (colors.length < 2) return 0;

  let best = 0;

  for (let i = 0; i < colors.length; i++) {
    for (let j = i + 1; j < colors.length; j++) {
      const a = colors[i];
      const b = colors[j];

      if (a.s < 12 || b.s < 12) continue;

      const d = hueDistance(a, b);

      if (d >= 145) {
        best = Math.max(best, 60);
      } else if (d >= 80) {
        best = Math.max(best, 40);
      }
    }
  }

  const vividCount = colors.filter(
    (x) => x.s >= 60
  ).length;

  return best + Math.min(vividCount, 2) * 5;
}

function gradientScore(selected: Item[]): number {
  const chromatic = selected
    .map((item) => getColor(item.color))
    .filter(
      (x): x is Color =>
        x !== null && x.s >= 12
    );

  if (chromatic.length < 2) return 0;

  let maxDistance = 0;
  let minLight = 100;
  let maxLight = 0;

  for (let i = 0; i < chromatic.length; i++) {
    minLight = Math.min(minLight, chromatic[i].l);
    maxLight = Math.max(maxLight, chromatic[i].l);

    for (let j = i + 1; j < chromatic.length; j++) {
      maxDistance = Math.max(
        maxDistance,
        hueDistance(chromatic[i], chromatic[j])
      );
    }
  }

  if (maxDistance > 45) return 0;

  return 35 + Math.min(
    maxLight - minLight,
    40
  ) * 0.7;
}

function individualMoodScore(
  selected: Item[],
  mood: Mood
): number {
  let score = 0;

  for (const item of selected) {
    const color = getColor(item.color);
    if (!color) continue;

    const weight =
      item.category === "靴" ? 1.2 : 1;

    if (mood === "爽やか") {
      score += color.l * 0.18 * weight;
    }

    if (mood === "落ち着いた") {
      score += (100 - color.s) * 0.18 * weight;
    }

    if (mood === "シンプル") {
      score += (color.s < 12 ? 16 : 0) * weight;
    }
  }

  return score;
}

function outfitKey(ids: string[]): string {
  return [...ids].sort().join("|");
}

function preferenceScore(
  selected: Item[],
  ratings: Record<string, number>
): number {
  const ids = selected.map((item) => item.id);
  const exact = ratings[outfitKey(ids)] || 0;

  // 完全一致したコーデを優先しすぎないよう制限
  let score = exact * 8;

  for (const [key, rating] of Object.entries(ratings)) {
    if (!rating || key === outfitKey(ids)) continue;

    const previousIds = key.split("|");
    const overlap = ids.filter(
      (id) => previousIds.includes(id)
    ).length;

    // 過去に好きだった服の組み合わせを少し優先
    if (overlap >= 2) {
      score += rating * (overlap - 1) * 2;
    }
  }

  return Math.max(-25, Math.min(25, score));
}

function evaluate(
  selected: Item[],
  mood: Mood,
  temp: number | null,
  weather: string,
  ratings: Record<string, number>
): { score: number; style: Style } {
  const raining = /雨|雪/i.test(weather);

  let score = basicColorScore(selected);
  let style: Style = "バランス";

  if (mood === "個性的") {
    const styles: {
      style: Style;
      score: number;
    }[] = [
      { style: "モード", score: modeScore(selected) },
      { style: "アクセント", score: accentScore(selected) },
      { style: "グラデーション", score: gradientScore(selected) },
    ];

    styles.sort((a, b) => b.score - a.score);

    score += styles[0].score;
    style = styles[0].style;
  } else {
    score += moodScore(selected, mood);
    score += individualMoodScore(selected, mood);
  }

  for (const item of selected) {
    score += temperatureScore(item, temp);

    if (raining && item.category === "靴") {
      score += rainScore(item);

      if (isRainBoot(item)) score -= 8;
    }

    if (raining && item.category === "アウター") {
      score += rainScore(item) * 0.2;
    }
  }

  score += preferenceScore(selected, ratings);

  return { score, style };
}

function makeReason(
  selected: Item[],
  mood: Mood,
  style: Style,
  temp: number | null,
  weather: string
): string {
  const names = selected
    .map((item) => item.name)
    .join("・");

  return (
    `気分「${mood}」に合わせて、` +
    `色相・明度・彩度を評価し、` +
    `「${names}」を選びました。` +
    (mood === "個性的"
      ? `今回は「${style}」を意識した配色です。`
      : "") +
    (temp !== null
      ? `気温${temp}℃も考慮しています。`
      : "気温情報は取得できていません。") +
    (/雨|雪/i.test(weather)
      ? "雨の日は靴の雨への対応を中心に評価しました。"
      : "") +
    "過去の評価も参考にしています。"
  );
}

function rankCombinations(
  tops: Item[],
  bottoms: Item[],
  outers: Item[],
  shoes: Item[],
  mood: Mood,
  temp: number | null,
  weather: string,
  ratings: Record<string, number>
): Candidate[] {
  const raining = /雨|雪/i.test(weather);

  const needOuter =
    (temp !== null && temp < 16) ||
    raining;

  // 登録数が増えても処理が重くなりすぎないよう制限
  const topOptions = tops.slice(0, 12);
  const bottomOptions = bottoms.slice(0, 12);

  const outerOptions: (Item | null)[] =
    needOuter && outers.length
      ? outers.slice(0, 12)
      : [null];

  const shoeOptions: (Item | null)[] =
    shoes.length
      ? shoes.slice(0, 12)
      : [null];

  const candidates: Candidate[] = [];
  const seen = new Set<string>();

  for (const top of topOptions) {
    for (const bottom of bottomOptions) {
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

          const ids = selected.map((x) => x.id);
          const key = outfitKey(ids);

          if (seen.has(key)) continue;
          seen.add(key);

          const result = evaluate(
            selected,
            mood,
            temp,
            weather,
            ratings
          );

          candidates.push({
            ids,
            score: result.score,
            style: result.style,
            reason: makeReason(
              selected,
              mood,
              result.style,
              temp,
              weather
            ),
          });
        }
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  return candidates.slice(0, 20);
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

      const weather = String(body.weather || "不明");

      const allowedMoods: Mood[] = [
        "おまかせ",
        "爽やか",
        "落ち着いた",
        "個性的",
        "シンプル",
      ];

      const rawMood = String(body.mood || "おまかせ");

      const mood: Mood =
        allowedMoods.includes(rawMood as Mood)
          ? (rawMood as Mood)
          : "おまかせ";

      const ratings: Record<string, number> = {};

      if (
        body.ratings &&
        typeof body.ratings === "object" &&
        !Array.isArray(body.ratings)
      ) {
        for (const [key, value] of Object.entries(body.ratings)) {
          if (
            key.length <= 500 &&
            typeof value === "number" &&
            Number.isFinite(value)
          ) {
            ratings[key] = Math.max(
              -1,
              Math.min(1, value)
            );
          }
        }
      }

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
          candidates: [],
          error:
            "気温に適したトップスがありません。服の情報を確認してください。",
        }, 400);
      }

      if (!bottoms.length) {
        return json({
          candidates: [],
          error:
            "気温に適したボトムスがありません。服の情報を確認してください。",
        }, 400);
      }

      const candidates = rankCombinations(
        tops,
        bottoms,
        outers,
        shoes,
        mood,
        temp,
        weather,
        ratings
      );

      return json({
        candidates,
        ids: candidates[0]?.ids || [],
        reason: candidates[0]?.reason || "",
      });
    } catch {
      return json(
        { error: "登録情報を読み取れませんでした" },
        400
      );
    }
  },
};