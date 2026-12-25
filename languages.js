// Paragraf uji per bahasa (huruf Latin) dan huruf khusus yang diperlukan (bentuk kecil).
export const LANGUAGES = {
  id: { label: "Indonesia", extra: "", text: "Setiap pagi Wahyu berjalan ke warung kopi di tepi sawah. Ia menyapa tetangga, membaca kabar, lalu kembali bekerja. “Hari ini cerah,” katanya, “ayo selesaikan pesanan huruf yang baru.”" },
  en: { label: "Inggris", extra: "", text: "Every Tuesday, Vera walks to the old harbour to watch the boats return. She buys fresh bread, waves at Tom, and writes a few lines in her journal: “Quiet water, yellow sky, joyful voices.”" },
  de: { label: "Jerman", extra: "äöüß", text: "Jeden Morgen fährt Jürgen über die große Brücke zur Werkstatt. Er prüft Öfen, Türen und Fenster, trinkt Kaffee und erzählt: „Zwölf neue Aufträge – das wird ein schöner Frühling!“" },
  fr: { label: "Prancis", extra: "àâæçéèêëîïôœùûüÿ", text: "Chaque été, Zoé traverse la forêt jusqu’à l’église du village. Elle goûte des pêches mûres, dessine un bœuf très âgé et écrit à son frère : « Ici, même Noël paraît déjà proche. »" },
  es: { label: "Spanyol", extra: "áéíóúüñ", text: "El sábado, Begoña y Joaquín caminaron por la montaña. ¿Qué encontraron? Un pequeño río, pingüinos de madera y una canción antigua. ¡Fue un día difícil de olvidar!" },
  pt: { label: "Portugis", extra: "áâãàçéêíóôõú", text: "Amanhã, João e Conceição vão à feira às três horas. Levarão pães, maçãs e café. “Você já viu o pôr do sol no porto?”, perguntou a avó, com atenção e emoção." },
  it: { label: "Italia", extra: "àèéìòù", text: "Ogni venerdì Niccolò va in città con la sua bicicletta. Compra più libri di quanti può leggere, beve un caffè e dice: “Così è la felicità; perché cambiarla?”" },
  nl: { label: "Belanda", extra: "éëïó", text: "Op zaterdag fietst Joëlle langs de rivier naar de markt. Ze koopt kaas, appels en bloemen, groet de buurman en zegt: ‘Wat een prachtig weer – één keer per jaar, ideaal!’" },
  nordic: { label: "Swedia / Denmark / Norwegia", extra: "åäöæø", text: "Vår käre granne Åke köper äpplen på torget i Växjö. Søren og Åse går på tur i skoven, spiser rødgrød med fløde og ser færgen sejle mod øen." },
  fi: { label: "Finlandia", extra: "äöå", text: "Yöllä järven yllä näkyy kirkas tähti. Äiti keittää kahvia, isä lämmittää saunaa ja Väinö lukee hyvää kirjaa. Älä herätä pientä kissaa!" },
  is: { label: "Islandia", extra: "áðéíóúýþæö", text: "Þórður gengur niður að höfninni á hverjum morgni. Þar sér hann báta, fugla og blá fjöll. „Veðrið er gott í dag,“ segir móðir hans og brýtur brauð." },
  pl: { label: "Polandia", extra: "ąćęłńóśźż", text: "Każdego ranka Łukasz idzie przez łąkę do małej piekarni. Kupuje świeży chleb, pozdrawia sąsiadów i mówi: „Dziś będzie piękny dzień, więc pójdźmy nad rzekę.”" },
  cs: { label: "Ceko / Slovakia", extra: "áčďéěíňóřšťúůýžäĺľôŕ", text: "Každé ráno jde Štěpán přes náměstí koupit čerstvý chléb. Říká, že žluté růže u kostela voní nejlépe. Ľubica mu ďakuje a máva z okna." },
  hu: { label: "Hungaria", extra: "áéíóöőúüű", text: "Péter minden reggel végigsétál a folyó mentén. Friss kenyeret vesz, köszön a szomszédnak, és azt mondja: „Gyönyörű az idő, menjünk kirándulni a hűvös erdőbe!”" },
  ro: { label: "Rumania", extra: "ăâîșț", text: "În fiecare dimineață, Ștefan merge până în piață să cumpere pâine și brânză. Bunica îl așteaptă în grădină și spune: „Astăzi vom găti împreună.”" },
  tr: { label: "Turki", extra: "çğıöşü", locale: "tr", text: "Her sabah Işıl köşedeki fırından sıcak ekmek alır. Çayını içer, komşularına gülümser ve “Bugün hava çok güzel, haydi sahilde yürüyelim” der." },
  vi: { label: "Vietnam", extra: "àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ", text: "Mỗi buổi sáng, chị Hương đi bộ ra chợ mua rau và hoa quả. Chị mỉm cười chào hàng xóm rồi nói: “Hôm nay trời đẹp quá, chúng ta cùng uống trà nhé.”" },
};

export function applyCase(text, mode, locale = "en") {
  if (mode === "upper") return text.toLocaleUpperCase(locale);
  if (mode === "lower") return text.toLocaleLowerCase(locale);
  return text;
}

// Fontra tidak memotong baris sendiri, jadi paragraf dipotong per kata.
export function wrap(text, width) {
  if (!width) return text;
  return text
    .split("\n")
    .map((paragraph) => {
      const lines = [""];
      for (const word of paragraph.split(" ")) {
        const last = lines.at(-1);
        if (last && last.length + word.length + 1 > width) lines.push(word);
        else lines[lines.length - 1] = last ? `${last} ${word}` : word;
      }
      return lines.join("\n");
    })
    .join("\n");
}

// Huruf khusus (kecil & besar) yang belum ada di characterMap font
export function missingLetters(language, characterMap) {
  const needed = new Set();
  for (const char of language.extra) {
    needed.add(char);
    const upper = char.toLocaleUpperCase(language.locale ?? "en");
    if (upper.length === 1) needed.add(upper);
  }
  if (language.locale === "tr") needed.add("İ");
  for (const char of language.text) if (char.trim()) needed.add(char);
  return [...needed].filter((c) => !characterMap[c.codePointAt(0)]);
}
