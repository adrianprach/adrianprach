// Availability: a week of half-hour squares in the visitor's own time zone.
// Hours come from availability.json: `default.weekday` / `default.weekend`,
// with per-date overrides in `dates` (keys are Adelaide dates, YYYY-MM-DD).

const root = document.getElementById("availability-root");
const spec = await fetch("/availability.json").then((r) => r.json());

const ME = spec.timezone || "Australia/Adelaide";
const EMAIL = spec.contactEmail || "adrianprach@gmail.com";
const STEP = 30 * 60 * 1000;
const DAYS = Math.max(7, Math.min(14, spec.horizonDays || 14));
const NAMES = { open: "open", deep: "focus time", busy: "busy", afk: "away" };
const TZS = [
  ["AUTO", "Detected"], ["Europe/London", "London"], ["Europe/Berlin", "Berlin / Paris"],
  ["Asia/Bangkok", "Bangkok"], ["Asia/Singapore", "Singapore / KL"], ["Asia/Tokyo", "Tokyo"],
  ["Australia/Adelaide", "Adelaide"], ["Australia/Sydney", "Sydney / Melbourne"],
  ["America/Los_Angeles", "San Francisco"], ["America/New_York", "New York"],
];

const detected = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ME; } catch { return ME; } })();
const state = { tz: "AUTO", page: 0, sel: null };
const vtz = () => (state.tz === "AUTO" ? detected : state.tz);
const city = (tz) => tz.split("/").pop().replace(/_/g, " ");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const fmts = {};
const parts = (tz, ms) => {
  fmts[tz] ||= new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23",
  });
  const o = {};
  for (const p of fmts[tz].formatToParts(new Date(ms))) o[p.type] = p.value;
  return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, wd: o.weekday };
};
const offsetMin = (tz, ms) => {
  const p = parts(tz, ms);
  return Math.round((Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - Math.floor(ms / 60000) * 60000) / 60000);
};
const dayStart = (tz, now, i) => {
  const p = parts(tz, now);
  let g = Date.UTC(p.y, p.mo - 1, p.d + i);
  for (let k = 0; k < 2; k++) g = Date.UTC(p.y, p.mo - 1, p.d + i) - offsetMin(tz, g) * 60000;
  return g;
};
const stateAt = (ms) => {
  const p = parts(ME, ms);
  const key = `${p.y}-${String(p.mo).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
  const ranges = (spec.dates || {})[key] ||
    (p.wd === "Sat" || p.wd === "Sun" ? spec.default.weekend : spec.default.weekday);
  const h = p.h + p.mi / 60;
  for (const [a, b, s] of ranges) if (h >= a && h < b) return s;
  return "afk";
};
const hm = (tz, ms) => { const p = parts(tz, ms); return `${String(p.h).padStart(2, "0")}:${String(p.mi).padStart(2, "0")}`; };
const day = (tz, ms) => new Intl.DateTimeFormat("en-AU", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(new Date(ms));
const nextOpen = (from) => {
  let t = Math.floor(from / STEP) * STEP;
  const lim = t + DAYS * 86400000;
  while (t < lim && stateAt(t) !== "open") t += STEP;
  let e = t;
  while (e < lim && stateAt(e) === "open") e += STEP;
  return { s: t, e };
};

function render() {
  const now = Date.now(), tz = vtz(), focusId = document.activeElement?.dataset?.focus;
  const nowState = stateAt(now), win = nextOpen(now);
  const sel = state.sel ?? win.s, selState = stateAt(sel);
  const diffMin = offsetMin(tz, now) - offsetMin(ME, now);
  const ad = Math.abs(diffMin), dh = Math.floor(ad / 60), dm = ad % 60;
  const diff = diffMin === 0 ? "same time zone"
    : `${dh ? dh + " h" : ""}${dm ? " " + dm + " min" : ""} ${diffMin > 0 ? "ahead of me" : "behind me"}`.trim();
  const headline = nowState === "open"
    ? `I’m open right now, until ${hm(tz, win.e)} your time.`
    : `Right now I’m ${NAMES[nowState]}. Next open: ${day(tz, win.s)}, ${hm(tz, win.s)}–${hm(tz, win.e)}.`;

  const pages = Math.ceil(DAYS / 7);
  let rows = "";
  for (let i = state.page * 7; i < Math.min(DAYS, state.page * 7 + 7); i++) {
    const st = dayStart(tz, now, i), p = parts(tz, st + 12 * 3600000);
    let cells = "";
    for (let k = 0; k < 48; k++) {
      const t = st + k * STEP, s = stateAt(t);
      const isNow = now >= t && now < t + STEP, on = sel >= t && sel < t + STEP;
      cells += `<button type="button" class="c c-${s}${isNow ? " now" : ""}${on ? " sel" : ""}" data-t="${t}" data-focus="c${t}" aria-pressed="${on}" aria-label="${esc(`${day(tz, t)} ${hm(tz, t)}, ${NAMES[s]}${isNow ? ", now" : ""}`)}"></button>`;
    }
    rows += `<div class="av-row"><span class="av-day${i === 0 ? " today" : ""}">${i === 0 ? "today" : p.wd.toLowerCase()} ${p.d}</span>${cells}</div>`;
  }
  const ws = dayStart(tz, now, state.page * 7) + 43200000;
  const we = dayStart(tz, now, Math.min(DAYS, state.page * 7 + 7) - 1) + 43200000;
  const subject = encodeURIComponent(`Chat on ${day(ME, sel)}, ${hm(ME, sel)} Adelaide time`);
  const cta = selState === "open" ? "Email to book this" : selState === "deep" ? "Ask about this time" : "Email me anyway";

  root.innerHTML = `
  <div class="av">
    <div class="av-head">
      <p class="av-headline">${esc(headline)}</p>
      <p class="av-sub">Times below are in your time zone. Solid squares are open for a call or a coffee; striped ones are focus time, so ask first.</p>
      ${spec.statusNote ? `<p class="av-note">${esc(spec.statusNote)}</p>` : ""}
    </div>

    <div class="av-controls">
      <div>
        <label class="label" for="av-tz">your time zone</label>
        <select id="av-tz" data-focus="tz">
          ${TZS.map(([v, l]) => `<option value="${v}"${v === state.tz ? " selected" : ""}>${esc(v === "AUTO" ? `Detected (${city(detected)})` : l)}</option>`).join("")}
        </select>
      </div>
      <dl class="av-clocks">
        <div><dt>you</dt><dd>${hm(tz, now)} ${esc(city(tz))}</dd></div>
        <div><dt>me</dt><dd>${hm(ME, now)} ${esc(city(ME))}</dd></div>
        <div><dt>difference</dt><dd>${esc(diff)}</dd></div>
      </dl>
    </div>

    <div class="dots" aria-hidden="true"></div>

    <section aria-label="Week view" style="display:flex;flex-direction:column;gap:16px">
      <div class="av-weekbar">
        <p class="label"><span class="n">01</span> / ${state.page ? "next week" : "this week"} (${esc(day(tz, ws))} – ${esc(day(tz, we))}) · in your time</p>
        ${pages > 1 ? `<div class="btns">
          <button type="button" class="btn" data-page="0" data-focus="p0" aria-pressed="${state.page === 0}">‹ this week</button>
          <button type="button" class="btn" data-page="1" data-focus="p1" aria-pressed="${state.page === 1}">next week ›</button>
        </div>` : ""}
      </div>
      <div class="av-scroll">
        <div class="av-grid">
          <div class="av-row av-hours" aria-hidden="true"><span></span><span>00</span><span>03</span><span>06</span><span>09</span><span>12</span><span>15</span><span>18</span><span>21</span></div>
          ${rows}
        </div>
      </div>
      <div class="av-legend">
        <span><span class="sw open"></span>open — book me</span>
        <span><span class="sw deep"></span>focus — ask first</span>
        <span><span class="sw busy"></span>busy / away</span>
        <span><span class="sw now"></span>now</span>
      </div>
    </section>

    <section class="av-pick" aria-label="Selected time">
      <p class="label"><span class="n">02</span> / pick a time</p>
      <div class="av-pick-row">
        <div aria-live="polite">
          <p class="av-sel">${esc(`${day(tz, sel)}, ${hm(tz, sel)}–${hm(tz, sel + STEP)} your time`)}</p>
          <p class="av-sel-me">${esc(`${day(ME, sel)}, ${hm(ME, sel)} in ${city(ME)}`)} · <b>${NAMES[selState]}</b></p>
        </div>
        <div class="av-actions">
          <button type="button" class="btn" data-act="back" data-focus="back" aria-label="30 minutes earlier">‹ 30 min</button>
          <button type="button" class="btn" data-act="fwd" data-focus="fwd" aria-label="30 minutes later">30 min ›</button>
          <button type="button" class="btn" data-act="open" data-focus="open">next open</button>
          <a class="btn btn-solid" href="mailto:${EMAIL}?subject=${subject}">${cta} →</a>
        </div>
      </div>
    </section>
  </div>`;

  if (focusId) root.querySelector(`[data-focus="${focusId}"]`)?.focus();
}

root.addEventListener("click", (e) => {
  const el = e.target.closest("button");
  if (!el) return;
  const now = Date.now();
  const sel = state.sel ?? nextOpen(now).s;
  if (el.dataset.t) state.sel = +el.dataset.t;
  else if (el.dataset.page) state.page = +el.dataset.page;
  else if (el.dataset.act === "back") state.sel = Math.max(Math.floor(now / STEP) * STEP, sel - STEP);
  else if (el.dataset.act === "fwd") state.sel = sel + STEP;
  else if (el.dataset.act === "open") {
    const w = nextOpen(sel);
    state.sel = stateAt(sel) === "open" ? nextOpen(w.e).s : w.s;
  } else return;
  render();
});
root.addEventListener("change", (e) => {
  if (e.target.id === "av-tz") { state.tz = e.target.value; render(); }
});

render();
setInterval(() => { if (!document.hidden) render(); }, 60000);
