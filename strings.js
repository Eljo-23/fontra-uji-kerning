// Pembuat string uji. Tidak bergantung pada Fontra, jadi bisa diubah dengan aman.

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const DIGITS = "0123456789";
const PUNCT = ".,:;!?-–—'\"‘’“”()[]/&@*";

export const SPACING_SETS = {
  upper: { label: "Uppercase (H–O)", straight: "H", round: "O", test: UPPER },
  lower: { label: "Lowercase (n–o)", straight: "n", round: "o", test: LOWER },
  digits: { label: "Angka (1–0)", straight: "1", round: "0", test: DIGITS },
  punctLower: { label: "Tanda baca + n–o", straight: "n", round: "o", test: PUNCT },
  punctUpper: { label: "Tanda baca + H–O", straight: "H", round: "O", test: PUNCT },
};

export const KERNING_SETS = {
  priority: {
    label: "Prioritas (pasangan rawan)",
    pairs:
      "AT AV AW AY AC AG AO AQ AU TA VA WA YA LT LV LW LY LO FA PA RT RV RY KO KC TO OT OV OY DY DV DA " +
      "Ta Te To Tr Tu Ty Va Ve Vo Wa We Wo Ya Ye Yo Fa Fo Pa Pe Po Av Aw Ay " +
      "av aw ay va wa ya ov ow oy vo wo yo rc rd re ro r. r, f. f, y. y, v. v, w. w, " +
      "T. T, T- V. V, W. Y. Y, Y- F. F, P. P, 7. 7,",
  },
  upper: { label: "Uppercase × Uppercase", left: UPPER, right: UPPER },
  lower: { label: "Lowercase × Lowercase", left: LOWER, right: LOWER },
  mixed: { label: "Uppercase × Lowercase", left: UPPER, right: LOWER },
  digits: { label: "Angka × Angka", left: DIGITS, right: DIGITS },
  punctAfter: { label: "Huruf/angka → tanda baca", left: UPPER + LOWER + DIGITS, right: ".,:;!?-–—'\"’”)]" },
  punctBefore: { label: "Tanda baca → huruf/angka", left: ".,-–—'\"‘“([¿¡", right: UPPER + LOWER + DIGITS },
  numberSigns: { label: "Angka + simbol", left: "$€£#+-−=" + DIGITS, right: DIGITS + "%°.,+-−=" },
};

export const WORDS = [
  "AVATAR WAVY TOKYO LAYOUT VOLTAGE ATLAS",
  "Toko Teman Wahyu Yogya Vokal Awan Payung",
  "Java Type Yellow Fajar Pagi Tari Voyage",
  "kayu sawah rawa lava ketawa fyrd raffle",
  "1970 2026 11:47 7.450,- 100% (45) [78]",
  "“Ya,” katanya. ‘Tidak?’ — L’Aquila, r.y.",
  "HHOHOHOOHH nnononoonn 00101100",
].join("\n");

// Teks bebas + "/namaglyph" → daftar token. "//" berarti karakter garis miring.
export function parseTokens(text) {
  const tokens = [];
  for (const match of text.matchAll(/\/\/|\/([^\/\s]+)|(\S)/gu)) {
    if (match[1]) tokens.push({ name: match[1] });
    else tokens.push({ char: match[2] ?? "/" });
  }
  return tokens;
}

// Pola n karakter: A = kontrol lurus, B = kontrol bulat, X = glyph yang diuji.
export function spacingPatterns(n, a, b, x) {
  const m = n % 2 ? 1 : 2;
  const k = (n - m) / 2;
  const mid = Array(m).fill(x);
  const side = (c) => Array(k).fill(c);
  return [
    [a, a],
    [b, b],
    [a, b],
    [b, a],
  ].map(([l, r]) => [...side(l), ...mid, ...side(r)]);
}

// Pola klasik HHXHOXOO / nnxnoxoo
export function classicPattern(a, b, x) {
  return [a, a, x, a, b, x, b, b];
}

// Huruf kontrol yang cocok dengan jenis karakter di sisi itu.
export function controlFor(char, neighbor) {
  const kind = (c) =>
    !c ? null : /\p{Lu}/u.test(c) ? "H" : /\p{Ll}/u.test(c) ? "n" : /\p{Nd}/u.test(c) ? "0" : null;
  return kind(char) ?? kind(neighbor) ?? "n";
}
