// Light / dark mode. Light = paper, dark = graphite, both with a blue accent
// (colours in style.css). No saved choice = follow the system setting.
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const systemMode = () =>
  window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

const savedMode = () => {
  const t = store.get("theme");
  if (t === "light" || t === "paper") return "light";
  if (t === "dark" || t === "graphite") return "dark";
  return null; // other older theme choices fall back to the system setting
};
const currentMode = () => savedMode() || systemMode();

const applyMode = () => {
  const saved = savedMode(), root = document.documentElement;
  if (saved) root.dataset.theme = saved; else delete root.dataset.theme;
  const next = currentMode() === "dark" ? "light" : "dark";
  document.querySelectorAll("[data-mode-toggle]").forEach((b) => {
    b.textContent = `${next} mode`;
    b.setAttribute("aria-label", `Switch to ${next} mode`);
  });
  document.dispatchEvent(new CustomEvent("themechange"));
};
const toggleMode = () => {
  store.set("theme", currentMode() === "dark" ? "light" : "dark");
  applyMode();
};
window.toggleMode = toggleMode;

// Apply before first paint (this script loads in <head>).
applyMode();
if (window.matchMedia) {
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyMode);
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

// Umami click tracking. Names each outgoing link so clicks show up as events:
// "github: launch", "github: owner/repo", "link: example.com", "email".
const linkEventName = (a) => {
  if (a.protocol === "mailto:") return "email";
  if (!/^https?:$/.test(a.protocol) || a.host === location.host) return null;
  const host = a.hostname.replace(/^www\./, "");
  if (host !== "github.com") return `link: ${host}`;
  const [owner, repo] = a.pathname.split("/").filter(Boolean);
  if (!repo) return "github: profile";
  return `github: ${owner === "adrianprach" ? repo : `${owner}/${repo}`}`;
};
const initLinkTracking = () => {
  document.querySelectorAll("a[href]").forEach((a) => {
    const name = linkEventName(a);
    if (!name || a.dataset.umamiEvent) return;
    a.dataset.umamiEvent = name.slice(0, 50); // Umami's event name limit
    if (a.protocol !== "mailto:") a.dataset.umamiEventUrl = a.href;
  });
};

document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  document.querySelectorAll("[data-mode-toggle]").forEach((b) => b.addEventListener("click", toggleMode));
  applyMode();
  initCodeBlocks();
  initLinkTracking();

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
