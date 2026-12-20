// Themes: paper, graphite, phosphor. No stored choice = follow the system
// (paper in light mode, graphite in dark mode, via CSS).
const THEMES = ["paper", "graphite", "phosphor"];

const storedTheme = () => {
  let t = null;
  try { t = localStorage.getItem("theme"); } catch {}
  if (t === "light") return "paper"; // older site values
  if (t === "dark") return "graphite";
  return THEMES.includes(t) ? t : null;
};

const currentTheme = () =>
  storedTheme() ||
  (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "graphite" : "paper");

const markThemeButtons = () => {
  const cur = currentTheme();
  document.querySelectorAll("[data-theme-btn]").forEach((b) => {
    b.setAttribute("aria-pressed", b.dataset.themeBtn === cur ? "true" : "false");
  });
};

const applyTheme = (theme) => {
  if (THEMES.includes(theme)) document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
  markThemeButtons();
  document.dispatchEvent(new CustomEvent("themechange"));
};

const setTheme = (theme) => {
  try { localStorage.setItem("theme", theme); } catch {}
  applyTheme(theme);
};
window.setTheme = setTheme;

// Set the theme before first paint (this script loads in <head>).
applyTheme(storedTheme());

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
  markThemeButtons();
  document.querySelectorAll("[data-theme-btn]").forEach((b) => {
    b.addEventListener("click", () => setTheme(b.dataset.themeBtn));
  });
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
