// Style preferences: theme, accent colour and font, saved in localStorage.
// Theme colours live in style.css ([data-theme] blocks). No saved theme =
// follow the system (paper when light, graphite when dark).
const THEMES = [{"id": "paper", "name": "paper", "mode": "light", "bg": "#F6F4EF", "accent": "#0F766E"}, {"id": "newsprint", "name": "newsprint", "mode": "light", "bg": "#F1EEE4", "accent": "#B8321F"}, {"id": "blush", "name": "blush", "mode": "light", "bg": "#FBEDF2", "accent": "#8A1F4A"}, {"id": "matcha", "name": "matcha", "mode": "light", "bg": "#EEF1E6", "accent": "#4B7A1F"}, {"id": "classic", "name": "classic", "mode": "light", "bg": "#FAFAFA", "accent": "#0A2540"}, {"id": "graphite", "name": "graphite", "mode": "dark", "bg": "#1B1A19", "accent": "#E0C9A6"}, {"id": "night-bloom", "name": "night bloom", "mode": "dark", "bg": "#0D0E0B", "accent": "#D8B437"}, {"id": "maroon", "name": "maroon", "mode": "dark", "bg": "#3B1220", "accent": "#F4A6C6"}, {"id": "tokyo", "name": "tokyo", "mode": "dark", "bg": "#14161B", "accent": "#3DDBC4"}, {"id": "blueprint", "name": "blueprint", "mode": "dark", "bg": "#0E2238", "accent": "#F2A541"}, {"id": "sunset", "name": "sunset", "mode": "dark", "bg": "#1E1424", "accent": "#FF8FB1"}, {"id": "phosphor", "name": "phosphor", "mode": "dark", "bg": "#050A05", "accent": "#39FF7A"}, {"id": "mono", "name": "mono", "mode": "dark", "bg": "#121212", "accent": "#FFFFFF"}, {"id": "classic-dark", "name": "classic dark", "mode": "dark", "bg": "#000304", "accent": "#6FB8FF"}];
const ACCENTS = [
  { id: "auto", name: "theme default" },
  { id: "teal", name: "teal", light: "#0F766E", dark: "#3DDBC4" },
  { id: "red", name: "red", light: "#B8321F", dark: "#FF7A66" },
  { id: "amber", name: "amber", light: "#9A5B00", dark: "#F2A541" },
  { id: "green", name: "green", light: "#3F6F14", dark: "#7EE08A" },
  { id: "blue", name: "blue", light: "#1D4ED8", dark: "#7FB2FF" },
  { id: "purple", name: "purple", light: "#6D28D9", dark: "#C4A3FF" },
  { id: "pink", name: "pink", light: "#9D174D", dark: "#FF8FB1" },
];
const FONTS = [
  { id: "serif", name: "serif", family: "Newsreader, Georgia, serif" },
  { id: "sans", name: "sans", family: "Inter, system-ui, sans-serif", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" },
  { id: "mono", name: "mono", family: "'JetBrains Mono', monospace" },
  { id: "dotted", name: "dotted", family: "Doto, monospace", href: "https://fonts.googleapis.com/css2?family=Doto:wght@100..900&display=swap" },
  { id: "system", name: "system", family: "system-ui, sans-serif" },
];

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};
const systemDark = () => !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);

const prefs = () => {
  let theme = store.get("theme");
  if (theme === "light") theme = "paper"; // values from the old site
  if (theme === "dark") theme = "graphite";
  if (!THEMES.some((t) => t.id === theme)) theme = null;
  const accent = ACCENTS.some((a) => a.id === store.get("accent")) ? store.get("accent") : "auto";
  const font = FONTS.some((f) => f.id === store.get("font")) ? store.get("font") : "serif";
  return { theme, accent, font };
};
const effectiveTheme = (p) => THEMES.find((t) => t.id === (p.theme || (systemDark() ? "graphite" : "paper")));

const loadFont = (f) => {
  if (!f.href || document.querySelector(`link[data-font-href="${f.id}"]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = f.href; l.dataset.fontHref = f.id;
  document.head.appendChild(l);
};

const applyPrefs = () => {
  const p = prefs(), root = document.documentElement, t = effectiveTheme(p);
  if (p.theme) root.dataset.theme = p.theme; else delete root.dataset.theme;
  const a = ACCENTS.find((x) => x.id === p.accent);
  if (a && a.light) root.style.setProperty("--k0", t.mode === "dark" ? a.dark : a.light);
  else root.style.removeProperty("--k0");
  if (p.font !== "serif") root.dataset.font = p.font; else delete root.dataset.font;
  loadFont(FONTS.find((f) => f.id === p.font));
  markPanels();
  document.dispatchEvent(new CustomEvent("themechange"));
};
const setPref = (k, v) => { store.set(k, v); applyPrefs(); };
window.setTheme = (id) => setPref("theme", id);

const markPanels = () => {
  const p = prefs(), cur = effectiveTheme(p).id;
  document.querySelectorAll("[data-pick]").forEach((b) => {
    const [k, v] = b.dataset.pick.split(":");
    const on = k === "theme" ? (p.theme ? v === p.theme : v === "auto") : v === p[k];
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  document.querySelectorAll(".style-current").forEach((el) => {
    el.textContent = `${p.theme ? cur.replace("-", " ") : "auto"} · ${p.accent === "auto" ? "default" : p.accent} · ${p.font}`;
  });
};

const buildPanel = (slot) => {
  const btn = (pick, cls, inner, label) =>
    `<button type="button" class="${cls}" data-pick="${pick}" aria-pressed="false"${label ? ` aria-label="${label}"` : ""}>${inner}</button>`;
  slot.innerHTML = `
  <details class="style-panel">
    <summary class="btn">style <span class="style-current" style="color:var(--k3)"></span></summary>
    <div class="style-body">
      <fieldset>
        <legend class="label">theme</legend>
        <div class="sw-grid">
          ${btn("theme:auto", "sw-theme", `<i style="background:linear-gradient(135deg,#F6F4EF 50%,#1B1A19 50%)"></i>auto`)}
          ${THEMES.map((t) => btn(`theme:${t.id}`, "sw-theme", `<i style="background:linear-gradient(135deg,${t.bg} 50%,${t.accent} 50%)"></i>${t.name}`)).join("")}
        </div>
      </fieldset>
      <fieldset>
        <legend class="label">accent</legend>
        <div class="sw-row">
          ${ACCENTS.map((a) => a.light
            ? btn(`accent:${a.id}`, "sw-accent", `<i style="background:linear-gradient(135deg,${a.light} 50%,${a.dark} 50%)"></i>`, `${a.name} accent`)
            : btn(`accent:${a.id}`, "sw-accent", "auto", "theme default accent")).join("")}
        </div>
      </fieldset>
      <fieldset>
        <legend class="label">font</legend>
        <div class="sw-row">
          ${FONTS.map((f) => btn(`font:${f.id}`, "sw-font", f.name)).join("")}
        </div>
      </fieldset>
      <button type="button" class="btn style-reset" data-reset>reset to default</button>
    </div>
  </details>`;
  slot.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.reset != null) { ["theme", "accent", "font"].forEach((k) => store.set(k, null)); applyPrefs(); return; }
    if (!b.dataset.pick) return;
    const [k, v] = b.dataset.pick.split(":");
    if (k === "font") {
      // preview the font on hover isn't needed; load it before switching
      loadFont(FONTS.find((f) => f.id === v));
    }
    setPref(k, v === "auto" && k === "theme" ? null : v);
  });
};

// Apply saved choices before first paint (this script loads in <head>).
applyPrefs();
if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyPrefs);

const initCodeBlocks = () => {
  document.querySelectorAll("pre").forEach((pre) => {
    if (pre.parentElement && pre.parentElement.classList.contains("code-block")) {
      return;
    }

    const code = pre.querySelector("code");
    let lang = "";
    if (code && code.className) {
      const match = code.className.match(/language-([^\s]+)/);
      if (match) {
        lang = match[1];
      }
    }

    const wrapper = document.createElement("div");
    wrapper.className = "code-block";

    const header = document.createElement("div");
    header.className = "code-header";

    const langSpan = document.createElement("span");
    langSpan.className = "code-lang";
    langSpan.textContent = lang || "code";

    const copyBtn = document.createElement("button");
    copyBtn.className = "code-copy-btn";
    copyBtn.type = "button";
    copyBtn.setAttribute("aria-label", "Copy code");
    copyBtn.textContent = "copy";

    copyBtn.addEventListener("click", async () => {
      const textToCopy = (code ? code.innerText : pre.innerText).replace(/\n$/, "");
      try {
        await navigator.clipboard.writeText(textToCopy);
        copyBtn.textContent = "copied!";
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.textContent = "copy";
          copyBtn.classList.remove("copied");
        }, 2000);
      } catch {
        const textarea = document.createElement("textarea");
        textarea.value = textToCopy;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        copyBtn.textContent = "copied!";
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.textContent = "copy";
          copyBtn.classList.remove("copied");
        }, 2000);
      }
    });

    header.appendChild(langSpan);
    header.appendChild(copyBtn);

    pre.parentNode.insertBefore(wrapper, pre);
    wrapper.appendChild(header);
    wrapper.appendChild(pre);
  });
};

document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  document.querySelectorAll("[data-style-panel]").forEach(buildPanel);
  markPanels();
  initCodeBlocks();

  if (params.has("q") && params.get("q") === "1") {
    sessionStorage.setItem("hidden", "0");
  }

  if (sessionStorage.getItem("hidden") === "0") {
    document.querySelectorAll(".hidden").forEach((el) => {
      el.classList.remove("hidden");
      el.classList.add("show");
    });
  }
});
