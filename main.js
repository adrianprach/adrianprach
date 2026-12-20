// ---------------------------------------------------------------------------
// Theme + colour switcher
//
// "classic" and "classic dark" are the site's original light and dark looks and
// use the stylesheet exactly as it is. Every other palette sets four values
// (background, text, accent, quote) on top of the light or dark base, so all
// the existing rgba(var(--color), …) styling follows it automatically.
// The accent picker swaps --color on top of whichever palette is active.
// Choices are kept in localStorage: "theme" (palette id) and "accent".
// ---------------------------------------------------------------------------

const PALETTES = [
  { id: "light", name: "classic", mode: "light" },
  { id: "paper", name: "paper", mode: "light", bg: "#F6F4EF", text: "#1F1E1C", color: "15, 118, 110", quote: "110, 106, 99" },
  { id: "newsprint", name: "newsprint", mode: "light", bg: "#F1EEE4", text: "#161513", color: "184, 50, 31", quote: "107, 102, 92" },
  { id: "blush", name: "blush", mode: "light", bg: "#FBEDF2", text: "#3B1220", color: "138, 31, 74", quote: "122, 74, 92" },
  { id: "matcha", name: "matcha", mode: "light", bg: "#EEF1E6", text: "#1E2616", color: "75, 122, 31", quote: "95, 107, 80" },
  { id: "dark", name: "classic dark", mode: "dark" },
  { id: "graphite", name: "graphite", mode: "dark", bg: "#1B1A19", text: "#EDEBE6", color: "224, 201, 166", quote: "143, 139, 133" },
  { id: "night-bloom", name: "night bloom", mode: "dark", bg: "#0D0E0B", text: "#ECE8DA", color: "216, 180, 55", quote: "169, 165, 150" },
  { id: "maroon", name: "maroon", mode: "dark", bg: "#3B1220", text: "#FBE9EF", color: "244, 166, 198", quote: "217, 175, 192" },
  { id: "tokyo", name: "tokyo", mode: "dark", bg: "#14161B", text: "#E6EDF3", color: "61, 219, 196", quote: "139, 147, 165" },
  { id: "blueprint", name: "blueprint", mode: "dark", bg: "#0E2238", text: "#EAF2FB", color: "242, 165, 65", quote: "143, 176, 206" },
  { id: "sunset", name: "sunset", mode: "dark", bg: "#1E1424", text: "#F7E9EF", color: "255, 143, 177", quote: "169, 143, 166" },
  { id: "phosphor", name: "phosphor", mode: "dark", bg: "#050A05", text: "#B8F5B0", color: "57, 255, 122", quote: "92, 156, 88" },
  { id: "mono", name: "mono", mode: "dark", bg: "#121212", text: "#EDEDED", color: "255, 255, 255", quote: "142, 142, 142" },
];

// Each accent has a shade for light backgrounds and one for dark backgrounds,
// so links stay readable on either.
const ACCENTS = [
  { id: "auto", name: "palette default" },
  { id: "navy", name: "navy", light: "10, 37, 64", dark: "149, 201, 255" },
  { id: "teal", name: "teal", light: "15, 118, 110", dark: "61, 219, 196" },
  { id: "red", name: "red", light: "184, 50, 31", dark: "255, 122, 102" },
  { id: "amber", name: "amber", light: "154, 91, 0", dark: "242, 165, 65" },
  { id: "green", name: "green", light: "63, 111, 20", dark: "126, 224, 138" },
  { id: "purple", name: "purple", light: "109, 40, 217", dark: "196, 163, 255" },
  { id: "pink", name: "pink", light: "157, 23, 77", dark: "255, 143, 177" },
];

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};

const getSystemTheme = () =>
  window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

const currentPrefs = () => {
  const saved = store.get("theme");
  const palette = PALETTES.find((p) => p.id === saved) || null; // null = follow the system
  const accent = ACCENTS.find((a) => a.id === store.get("accent")) || ACCENTS[0];
  return { palette, accent };
};

const VARS = ["--background", "--text", "--color", "--blockquote-color",
  "--background-dark", "--text-dark", "--color-dark", "--blockquote-color-dark"];

const applyTheme = () => {
  const { palette, accent } = currentPrefs();
  const root = document.documentElement;
  const mode = palette ? palette.mode : getSystemTheme();

  VARS.forEach((v) => root.style.removeProperty(v));
  root.classList.toggle("theme-dark", !!palette && mode === "dark");
  root.classList.toggle("theme-light", !!palette && mode === "light");
  if (palette) root.dataset.theme = palette.id; else delete root.dataset.theme;

  // Base light/dark values, exactly as the original toggle set them.
  if (palette && mode === "dark") {
    root.style.setProperty("--background", "var(--background-dark)");
    root.style.setProperty("--text", "var(--text-dark)");
    root.style.setProperty("--color", "var(--color-dark)");
    root.style.setProperty("--blockquote-color", "var(--blockquote-color-dark)");
  } else if (palette) {
    root.style.setProperty("--background", "var(--background-light)");
    root.style.setProperty("--text", "#111111");
    root.style.setProperty("--color", "10, 37, 64");
    root.style.setProperty("--blockquote-color", "10, 37, 64");
  }

  // Palette colours. The *-dark variables are set too, because parts of the
  // stylesheet (code blocks, availability) read them directly in dark mode.
  if (palette && palette.bg) {
    root.dataset.palette = "custom";
    const set = (name, value) => {
      root.style.setProperty(name, value);
      if (mode === "dark") root.style.setProperty(name + "-dark", value);
    };
    set("--background", palette.bg);
    set("--text", palette.text);
    set("--color", palette.color);
    set("--blockquote-color", palette.quote);
  } else {
    delete root.dataset.palette;
  }

  // Accent on top.
  if (accent.light) {
    const value = mode === "dark" ? accent.dark : accent.light;
    root.style.setProperty("--color", value);
    if (mode === "dark") root.style.setProperty("--color-dark", value);
    root.dataset.accent = accent.id;
  } else {
    delete root.dataset.accent;
  }

  const btn = document.getElementById("theme-switcher");
  if (btn) btn.textContent = mode === "dark" ? "[*]" : "[o]";
  markPanel();
};

// The old one-click toggle still works: flips between the two classic looks.
const switchTheme = () => {
  const { palette } = currentPrefs();
  const mode = palette ? palette.mode : getSystemTheme();
  store.set("theme", mode === "dark" ? "light" : "dark");
  applyTheme();
};

// ----- panel -----

const markPanel = () => {
  const { palette, accent } = currentPrefs();
  document.querySelectorAll("[data-pick]").forEach((b) => {
    const [kind, id] = b.dataset.pick.split(":");
    const on = kind === "theme" ? id === (palette ? palette.id : "auto") : id === accent.id;
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
};

const swatch = (bg, fg) =>
  `<span class="swatch" aria-hidden="true" style="background:linear-gradient(135deg, ${bg} 50%, ${fg} 50%)"></span>`;

const buildPanel = () => {
  const btn = document.getElementById("theme-switcher");
  if (!btn) return;
  btn.removeAttribute("onclick");
  btn.setAttribute("aria-label", "Theme and colour");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "style-panel");

  const panel = document.createElement("div");
  panel.id = "style-panel";
  panel.className = "style-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Theme and colour");
  const themeBtn = (id, name, sw) =>
    `<button type="button" class="pick" data-pick="theme:${id}" aria-pressed="false">${sw}${name}</button>`;
  panel.innerHTML = `
    <p class="style-label">theme</p>
    <div class="pick-grid">
      ${themeBtn("auto", "auto", swatch("#fafafa", "#000304"))}
      ${PALETTES.map((p) => themeBtn(p.id, p.name,
        p.bg ? swatch(p.bg, `rgb(${p.color})`) : p.mode === "dark" ? swatch("#000304", "#95c9ff") : swatch("#fafafa", "rgb(10, 37, 64)"))).join("")}
    </div>
    <p class="style-label">colour</p>
    <div class="pick-row">
      ${ACCENTS.map((a) => `<button type="button" class="pick pick-accent" data-pick="accent:${a.id}" aria-pressed="false" aria-label="${a.name}" title="${a.name}">${
        a.light ? swatch(`rgb(${a.light})`, `rgb(${a.dark})`) : "auto"}</button>`).join("")}
    </div>
    <button type="button" class="pick style-reset" data-reset>[ reset ]</button>`;
  btn.insertAdjacentElement("afterend", panel);

  const open = (yes) => {
    panel.hidden = !yes;
    btn.setAttribute("aria-expanded", yes ? "true" : "false");
    if (yes) panel.querySelector('[aria-pressed="true"]')?.focus();
  };
  btn.addEventListener("click", (e) => { e.stopPropagation(); open(panel.hidden); });
  panel.addEventListener("click", (e) => {
    e.stopPropagation();
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-reset")) { store.set("theme", null); store.set("accent", null); applyTheme(); return; }
    const [kind, id] = (b.dataset.pick || "").split(":");
    if (kind === "theme") store.set("theme", id === "auto" ? null : id);
    if (kind === "accent") store.set("accent", id === "auto" ? null : id);
    applyTheme();
  });
  document.addEventListener("click", () => { if (!panel.hidden) open(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) { open(false); btn.focus(); }
  });
  markPanel();
};

// Apply saved choices before first paint (this script loads in <head>).
applyTheme();
if (window.matchMedia) {
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyTheme);
}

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
  buildPanel();
  applyTheme();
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
