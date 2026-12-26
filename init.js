// Uji Spasi & Kerning — plug-in editor Fontra.
import {
  SPACING_SETS,
  KERNING_SETS,
  WORDS,
  parseTokens,
  spacingPatterns,
  classicPattern,
  controlFor,
} from "./strings.js?v=3";
import { LANGUAGES, applyCase, wrap, missingLetters } from "./languages.js?v=3";

const PANEL_ID = "uji-kerning";
const STORE = "uji-kerning.settings";

export function init(editor, pluginPath) {
  const panel = new UjiKerningPanel(editor);
  panel.iconPath = `${pluginPath}/icon.svg`;
  editor.addSidebarPanel(panel, "right");
  const tab = document.querySelector(`.sidebar-tab[data-sidebar-name="${PANEL_ID}"]`);
  if (tab) tab.title = "Uji Spasi & Kerning";
}

const options = (sets) =>
  Object.entries(sets)
    .map(([key, set]) => `<option value="${key}">${set.label}</option>`)
    .join("");

class UjiKerningPanel extends HTMLElement {
  identifier = PANEL_ID;

  constructor(editor) {
    super();
    this.editor = editor;
    this.visible = false;
    this.page = 0;
    this.items = []; // glyph atau pasangan di halaman aktif
    this.attachShadow({ mode: "open" }).innerHTML = `
      <style>
        :host { display:block; height:100%; overflow:auto; box-sizing:border-box; padding:1em;
          font-family:fontra-ui-regular, sans-serif; color:var(--ui-element-foreground-color); }
        h3 { margin:0 0 .8em; font-size:1.05em; }
        label { display:block; margin:.6em 0 .2em; opacity:.7; font-size:.9em; }
        select, input[type=text], textarea, button { font:inherit; color:inherit; box-sizing:border-box;
          background:var(--ui-element-background-color); border:1px solid #8886; border-radius:5px; padding:.3em .5em; }
        select, input[type=text], textarea { width:100%; }
        button { cursor:pointer; }
        .row { display:flex; gap:.4em; align-items:center; margin-top:.6em; flex-wrap:wrap; }
        .row input[type=text] { width:4em; }
        .check { display:flex; gap:.4em; align-items:center; margin:.5em 0 0; opacity:1; }
        #show { flex:1; font-weight:bold; }
        #status { margin:.6em 0; font-size:.85em; opacity:.8; }
        table { width:100%; border-collapse:collapse; font-size:.9em; }
        td, th { text-align:right; padding:.15em .3em; border-bottom:1px solid #8883; }
        td:first-child, th:first-child { text-align:left; vertical-align:top; }
        td { overflow-wrap:anywhere; }
        tbody tr { cursor:pointer; }
        tbody tr:hover { background:#8882; }
        .neg { color:#e0483e; font-weight:bold; }
        [hidden] { display:none !important; }
      </style>
      <h3>Uji Spasi &amp; Kerning <small style="opacity:.5">v3</small></h3>

      <select id="mode">
        <option value="spacing">Spasi (H–O / n–o)</option>
        <option value="kerning">Pasangan kerning</option>
        <option value="words">Kata &amp; kalimat</option>
      </select>

      <div data-mode="spacing">
        <label>Set karakter</label>
        <select id="spacingSet">${options(SPACING_SETS)}</select>
        <label>Glyph yang diuji (boleh /namaglyph)</label>
        <input type="text" id="test">
        <div class="row"><button id="useSelected">Pakai glyph terpilih</button></div>
        <div class="row">Kontrol lurus <input type="text" id="straight"> bulat <input type="text" id="round"></div>
        <label>Panjang pola</label>
        <select id="length">
          <option value="3">3 glyph (HXH)</option>
          <option value="4">4 glyph (HXXH)</option>
          <option value="5">5 glyph (HHXHH)</option>
          <option value="6">6 glyph</option>
          <option value="7">7 glyph</option>
          <option value="8">8 glyph</option>
          <option value="9">9 glyph</option>
          <option value="classic">Klasik HHXHOXOO</option>
          <option value="all">Bertahap 3, 4, 5, 6, 7</option>
        </select>
      </div>

      <div data-mode="kerning">
        <label>Set pasangan</label>
        <select id="kerningSet">${options(KERNING_SETS)}</select>
        <div id="sides">
          <label>Sisi kiri</label><input type="text" id="left">
          <label>Sisi kanan</label><input type="text" id="right">
        </div>
        <div id="listBox"><label>Daftar pasangan (pisahkan dengan spasi)</label><textarea id="list" rows="4"></textarea></div>
        <label>Huruf pengapit di tiap sisi</label>
        <select id="frame"><option value="2">2 (HHAVHH)</option><option value="1">1 (HAVH)</option><option value="0">tanpa (AV)</option></select>
        <label class="check"><input type="checkbox" id="both"> Uji dua arah (AV dan VA)</label>
      </div>

      <div data-mode="words">
        <label>Bahasa</label>
        <select id="language"><option value="mixed">Campuran (bawaan)</option>${options(LANGUAGES)}</select>
        <label>Kapitalisasi</label>
        <select id="caseMode"><option value="asis">Seperti aslinya</option><option value="upper">UPPERCASE</option><option value="lower">lowercase</option></select>
        <label>Panjang baris</label>
        <select id="width"><option value="30">Pendek (±30 karakter)</option><option value="45" selected>Sedang (±45)</option><option value="65">Panjang (±65)</option><option value="0">Jangan dipotong</option></select>
        <div class="row"><button id="coverage">Cek karakter semua bahasa</button></div>
        <label>Teks uji (bisa diubah)</label>
        <textarea id="words" rows="9"></textarea>
      </div>

      <label class="check"><input type="checkbox" id="kern" checked> Kerning aktif</label>
      <div class="row">
        <button id="prev" title="Halaman sebelumnya">‹</button>
        <button id="show">Tampilkan</button>
        <button id="next" title="Halaman berikutnya">›</button>
      </div>
      <div id="status"></div>
      <table id="table"></table>
    `;
    const $ = (id) => this.shadowRoot.getElementById(id);
    this.$ = $;

    $("words").value = WORDS;
    $("list").value = KERNING_SETS.priority.pairs;
    this.applySpacingSet();
    this.applyKerningSet();
    this.restore();
    this.applyVisibility();

    $("language").onchange = () =>
      this.restart(() => {
        $("words").value = LANGUAGES[$("language").value]?.text ?? WORDS;
      });
    for (const id of ["caseMode", "width"]) $(id).onchange = () => this.restart();
    $("coverage").onclick = () => this.showCoverage();
    $("mode").onchange = () => this.restart(() => this.applyVisibility());
    $("spacingSet").onchange = () => this.restart(() => this.applySpacingSet());
    $("kerningSet").onchange = () => this.restart(() => this.applyKerningSet());
    for (const id of ["test", "straight", "round", "length", "left", "right", "list", "frame", "both", "words"]) {
      $(id).addEventListener("change", () => this.restart());
    }
    $("show").onclick = () => this.show();
    $("prev").onclick = () => this.turn(-1);
    $("next").onclick = () => this.turn(1);
    $("kern").onchange = () => {
      const on = $("kern").checked ? undefined : false;
      const settings = { ...editor.sceneSettings.featureSettings };
      for (const tag of ["kern", "kern-emulated"]) {
        if (on === undefined) delete settings[tag];
        else settings[tag] = on;
      }
      editor.sceneSettings.featureSettings = settings;
    };
    $("useSelected").onclick = () => {
      const name = editor.sceneSettings.selectedGlyphName;
      if (!name) return this.status("Klik satu glyph di kanvas dulu.");
      $("test").value = "/" + name;
      this.restart();
      this.show();
    };

    // Perbarui angka di tabel saat glyph atau kerning diedit
    const refresh = () => {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.visible && this.updateTable(), 250);
    };
    editor.sceneController.addCurrentGlyphChangeListener(refresh);
    editor.fontController.addChangeListener({ kerning: null }, refresh, false);
    editor.sceneSettingsController.addKeyListener("fontLocationSourceMapped", refresh);
  }

  async toggle(on, focus) {
    this.visible = on;
    if (on) this.updateTable();
  }

  applyVisibility() {
    const mode = this.$("mode").value;
    for (const el of this.shadowRoot.querySelectorAll("[data-mode]")) {
      el.hidden = el.dataset.mode !== mode;
    }
  }

  applySpacingSet() {
    const set = SPACING_SETS[this.$("spacingSet").value];
    this.$("test").value = set.test;
    this.$("straight").value = set.straight;
    this.$("round").value = set.round;
  }

  applyKerningSet() {
    const set = KERNING_SETS[this.$("kerningSet").value];
    this.$("listBox").hidden = !set.pairs;
    this.$("sides").hidden = !!set.pairs;
    if (!set.pairs) {
      this.$("left").value = set.left;
      this.$("right").value = set.right;
    }
  }

  restart(change) {
    change?.();
    this.page = 0;
    this.items = [];
    this.$("table").replaceChildren();
    this.status("");
    this.save();
  }

  save() {
    const values = {};
    for (const el of this.shadowRoot.querySelectorAll("select, input[type=text], textarea")) {
      values[el.id] = el.value;
    }
    values.both = this.$("both").checked;
    try {
      localStorage.setItem(STORE, JSON.stringify(values));
    } catch {}
  }

  restore() {
    try {
      const values = JSON.parse(localStorage.getItem(STORE)) ?? {};
      for (const [id, value] of Object.entries(values)) {
        const el = this.$(id);
        if (!el) continue;
        if (id === "both") el.checked = value;
        else el.value = value;
      }
      const set = KERNING_SETS[this.$("kerningSet").value];
      this.$("listBox").hidden = !set.pairs;
      this.$("sides").hidden = !!set.pairs;
    } catch {}
  }

  status(text) {
    this.$("status").textContent = text;
  }

  // token {char} atau {name} → nama glyph di font ini (null kalau tidak ada)
  resolve(token) {
    const { characterMap, glyphMap } = this.editor.fontController;
    const name = token.name ?? characterMap[token.char.codePointAt(0)];
    if (name && glyphMap[name]) return name;
    this.missing.add(token.name ? "/" + token.name : token.char);
    return null;
  }

  glyphList(text) {
    return parseTokens(text).map((t) => this.resolve(t)).filter(Boolean);
  }

  charOf(name) {
    const codePoint = this.editor.fontController.glyphMap[name]?.[0];
    return codePoint ? String.fromCodePoint(codePoint) : "";
  }

  buildSpacing() {
    const [a] = this.glyphList(this.$("straight").value);
    const [b] = this.glyphList(this.$("round").value);
    const tests = this.glyphList(this.$("test").value);
    if (!a || !b) return { error: "Huruf kontrol belum ada di font." };
    const length = this.$("length").value;
    const perPage = length === "all" ? 1 : length === "classic" ? 6 : 4;
    const lines = (x) => {
      if (length === "classic") return [classicPattern(a, b, x)];
      if (length === "all") {
        return [3, 4, 5, 6, 7].map((n) => spacingPatterns(n, a, b, x));
      }
      return [spacingPatterns(Number(length), a, b, x)];
    };
    return {
      items: tests,
      perPage,
      render: (page) => {
        // baris pertama: patokan irama kontrol
        const out = [[a, a, b, a, b, a, b, b]];
        for (const x of page) {
          for (const line of lines(x)) {
            out.push(length === "classic" ? line : this.joinWithSpace(line));
          }
        }
        return out;
      },
    };
  }

  // Gabungkan beberapa pola dalam satu baris, dipisah spasi
  joinWithSpace(patterns) {
    const space = this.editor.fontController.characterMap[32];
    return patterns.flatMap((p, i) => (i && space ? [space, ...p] : p));
  }

  buildKerning() {
    const set = KERNING_SETS[this.$("kerningSet").value];
    let pairs = [];
    if (set.pairs) {
      for (const word of this.$("list").value.split(/\s+/)) {
        const tokens = parseTokens(word);
        if (tokens.length !== 2) continue;
        const [l, r] = tokens.map((t) => this.resolve(t));
        if (l && r) pairs.push([l, r]);
      }
    } else {
      const right = this.glyphList(this.$("right").value);
      for (const l of this.glyphList(this.$("left").value)) {
        for (const r of right) pairs.push([l, r]);
      }
    }
    return { items: pairs, perPage: 24, render: (page) => this.pairLines(page, 4) };
  }

  pairLines(pairs, perLine) {
    const count = Number(this.$("frame").value);
    const both = this.$("both").checked;
    const { characterMap } = this.editor.fontController;
    const frame = (name, other) => {
      const control = characterMap[controlFor(this.charOf(name), this.charOf(other)).codePointAt(0)];
      return control ? Array(count).fill(control) : [];
    };
    const chunks = pairs.map(([l, r]) => {
      const middle = both && l !== r ? [l, r, l] : [l, r];
      return [...frame(l, r), ...middle, ...frame(middle.at(-1), middle.at(-2))];
    });
    const lines = [];
    for (let i = 0; i < chunks.length; i += perLine) {
      lines.push(this.joinWithSpace(chunks.slice(i, i + perLine)));
    }
    return lines;
  }

  build() {
    this.missing = new Set();
    const mode = this.$("mode").value;
    return mode === "spacing" ? this.buildSpacing() : this.buildKerning();
  }

  setLines(lines) {
    // "/nama" berlaku untuk glyph apa pun, termasuk yang tanpa Unicode
    this.setText(lines.map((line) => line.map((n) => "/" + n).join("")).join("\n"));
  }

  setText(text) {
    this.editor.sceneSettings.selectedGlyph = undefined;
    this.editor.sceneSettings.text = text;
  }

  show() {
    this.save();
    if (this.$("mode").value === "words") return this.showWords();
    const built = this.build();
    if (built.error) return this.status(built.error);
    const pages = Math.ceil(built.items.length / built.perPage);
    if (!pages) return this.status("Tidak ada glyph yang cocok di font ini.");
    this.page = Math.max(0, Math.min(this.page, pages - 1));
    this.items = built.items.slice(this.page * built.perPage, (this.page + 1) * built.perPage);
    this.setLines(built.render(this.items));
    const missing = [...this.missing];
    this.status(
      `Halaman ${this.page + 1} dari ${pages}` +
        (missing.length ? ` · tidak ada di font: ${missing.slice(0, 20).join(" ")}${missing.length > 20 ? " …" : ""}` : "")
    );
    this.updateTable();
  }

  showWords() {
    const language = LANGUAGES[this.$("language").value];
    const cased = applyCase(this.$("words").value, this.$("caseMode").value, language?.locale);
    this.setText(wrap(cased, Number(this.$("width").value)));
    this.items = [];
    this.$("table").replaceChildren();
    const { characterMap } = this.editor.fontController;
    const missing = [...new Set(cased)].filter((c) => c.trim() && !characterMap[c.codePointAt(0)]);
    this.status(
      missing.length ? `Belum ada di font: ${missing.join(" ")}` : "Semua karakter di teks ini tersedia."
    );
  }

  showCoverage() {
    const { characterMap } = this.editor.fontController;
    this.items = [];
    const table = this.$("table");
    table.replaceChildren();
    for (const language of Object.values(LANGUAGES)) {
      const missing = missingLetters(language, characterMap);
      const row = table.insertRow();
      row.insertCell().textContent = language.label;
      row.insertCell().textContent = missing.length ? missing.join(" ") : "✓ lengkap";
    }
    this.status("Karakter yang belum ada, per bahasa:");
  }

  turn(step) {
    if (this.$("mode").value === "words") return;
    this.page += this.items.length ? step : 0;
    this.show();
  }

  async updateTable() {
    const table = this.$("table");
    const items = this.items;
    if (!items.length) return table.replaceChildren();
    const fontController = this.editor.fontController;
    const location = this.editor.sceneSettings.fontLocationSourceMapped;
    const isPairs = Array.isArray(items[0]);
    let rows;
    if (isPairs) {
      let instance;
      try {
        const kerning = await fontController.getKerningController("kern");
        instance = kerning.instantiate(location);
      } catch (error) {
        console.error(error);
        this.status("Data kerning font ini tidak bisa dibaca; tabel tidak menampilkan nilai.");
      }
      rows = items.map(([l, r]) => ({
        label: `${this.charOf(l) || l} ${this.charOf(r) || r}`,
        cells: [instance ? Math.round(instance.getGlyphPairValue(l, r) ?? 0) : "—"],
        click: () => {
          const controls = ["H", "O", "n", "o"].map((c) => fontController.characterMap[c.codePointAt(0)]);
          const [H, O, n, o] = controls;
          this.setLines(
            [
              [H, H, l, r, H, H],
              [O, O, l, r, O, O],
              [n, n, l, r, n, n],
              [o, o, l, r, o, o],
            ].map((line) => line.filter(Boolean))
          );
        },
      }));
    } else {
      rows = await Promise.all(
        items.map(async (name) => {
          const glyph = await fontController.getGlyphInstance(name, location);
          const round = (v) => (v === undefined ? "—" : Math.round(v));
          return {
            label: this.charOf(name) || name,
            cells: [round(glyph.leftMargin), round(glyph.rightMargin), round(glyph.xAdvance)],
            click: () => {
              const [a] = this.glyphList(this.$("straight").value);
              const [b] = this.glyphList(this.$("round").value);
              this.setLines([3, 4, 5, 6, 7].map((n) => this.joinWithSpace(spacingPatterns(n, a, b, name))));
            },
          };
        })
      );
    }
    if (items !== this.items) return; // halaman sudah berganti
    const cell = (tag, text) => {
      const el = document.createElement(tag);
      el.textContent = text;
      if (!isPairs && typeof text === "number" && text < 0) el.className = "neg";
      return el;
    };
    const head = document.createElement("thead");
    const headRow = head.insertRow();
    headRow.append(...(isPairs ? ["Pasangan", "Kern"] : ["Glyph", "LSB", "RSB", "Lebar"]).map((t) => cell("th", t)));
    const body = document.createElement("tbody");
    for (const row of rows) {
      const tr = body.insertRow();
      tr.append(cell("td", row.label), ...row.cells.map((c) => cell("td", c)));
      tr.onclick = row.click;
    }
    table.replaceChildren(head, body);
  }
}

if (!customElements.get("uji-kerning-panel")) {
  customElements.define("uji-kerning-panel", UjiKerningPanel);
}
