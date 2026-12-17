/**
 * コレキテ 色認識 Ver.2
 * 背景色を除外して服のメインカラーを推定
 * 外部AI不要・無料
 */

type RGB = [number, number, number];

const COLORS: Array<[string, RGB]> = [
  ["黒", [22, 23, 27]],
  ["白", [242, 242, 240]],
  ["グレー", [133, 136, 138]],
  ["ベージュ", [207, 186, 151]],
  ["茶", [119, 77, 52]],
  ["紺", [30, 45, 82]],
  ["青", [43, 108, 201]],
  ["水色", [114, 184, 224]],
  ["赤", [207, 45, 55]],
  ["オレンジ", [233, 123, 45]],
  ["黄", [232, 201, 61]],
  ["緑", [50, 139, 83]],
  ["青緑", [34, 147, 147]],
  ["紫", [136, 75, 160]],
  ["ピンク", [218, 133, 169]],
  ["カーキ", [109, 116, 76]],
];

function distance(a: RGB, b: RGB): number {
  return Math.sqrt(
    (a[0] - b[0]) ** 2 +
    (a[1] - b[1]) ** 2 +
    (a[2] - b[2]) ** 2
  );
}

function closestColor(rgb: RGB): string {
  const max = Math.max(...rgb);
  const min = Math.min(...rgb);

  // 暗い無彩色を黒として認識
  if (max < 63 && max - min < 36) {
    return "黒";
  }

  // 明るい無彩色を白として認識
  if (min > 222 && max - min < 22) {
    return "白";
  }

  let result = "不明";
  let bestDistance = Infinity;

  for (const [name, reference] of COLORS) {
    const d = distance(rgb, reference);

    if (d < bestDistance) {
      bestDistance = d;
      result = name;
    }
  }

  return result;
}

/**
 * 写真から服の代表色を推定する
 */
export async function detectClothingColor(
  file: File
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("画像を選んでください");
  }

  const url = URL.createObjectURL(file);

  try {
    const img = new Image();

    img.src = url;
    await img.decode();

    const size = 120;

    const canvas = document.createElement("canvas");

    canvas.width = size;
    canvas.height = size;

    const context = canvas.getContext("2d", {
      willReadFrequently: true,
    });

    if (!context) {
      throw new Error("画像を解析できません");
    }

    context.drawImage(img, 0, 0, size, size);

    const data = context.getImageData(
      0,
      0,
      size,
      size
    ).data;

    // 指定した位置のRGBを取得
    function getPixel(x: number, y: number): RGB {
      const i = (y * size + x) * 4;

      return [
        data[i],
        data[i + 1],
        data[i + 2],
      ];
    }

    // 画像の四隅から背景色を推定
    const corners: RGB[] = [
      getPixel(3, 3),
      getPixel(116, 3),
      getPixel(3, 116),
      getPixel(116, 116),
    ];

    const background: RGB = [0, 1, 2].map((i) =>
      Math.round(
        corners.reduce(
          (sum, rgb) => sum + rgb[i],
          0
        ) / corners.length
      )
    ) as RGB;

    // 検出した色を集計
    const votes = new Map<string, number>();

    let chosen = 0;

    for (let y = 7; y < 113; y += 2) {
      for (let x = 7; x < 113; x += 2) {
        const i = (y * size + x) * 4;

        // 透明な部分は無視
        if (data[i + 3] < 160) {
          continue;
        }

        const rgb = getPixel(x, y);

        // 背景に近い色は無視
        if (distance(rgb, background) < 45) {
          continue;
        }

        const colorName = closestColor(rgb);

        // 中央部分を優先する
        const weight =
          x >= 22 &&
          x <= 98 &&
          y >= 20 &&
          y <= 100
            ? 2
            : 1;

        votes.set(
          colorName,
          (votes.get(colorName) ?? 0) + weight
        );

        chosen += weight;
      }
    }

    // 判定に使える画素が少ない場合
    if (chosen < 10) {
      return "不明";
    }

    // 最も多く検出された色を返す
    const sorted = [...votes.entries()].sort(
      (a, b) => b[1] - a[1]
    );

    return sorted[0][0];
  } finally {
    URL.revokeObjectURL(url);
  }
}