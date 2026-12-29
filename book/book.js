"use strict";
// Static booking page. All data comes from the Apps Script API (window.BOOKING_API);
// API values are only ever inserted as text, never as HTML.
(function () {
  const API = window.BOOKING_API;
  const $ = id => document.getElementById(id);
  const bookerTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let slotsByDay = {};
  let viewDate = new Date();
  let selectedDay = null;
  let chosen = null;

  const fmtTime = iso => new Date(iso).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"});
  // Day key in the booker's own time zone, so a slot sits under the day it shows.
  const pad = n => String(n).padStart(2, "0");
  const localKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const show = id => ["step-times", "step-form", "step-done"].forEach(s => $(s).style.display = s === id ? "" : "none");

  async function call(body) {
    // text/plain avoids a CORS preflight; Apps Script answers via a redirect fetch follows.
    const res = await fetch(API, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(body), redirect: "follow"});
    return res.json();
  }

  async function load() {
    $("tz-label").textContent = bookerTz;
    let data;
    try {
      const res = await fetch(API + "?action=slots", {redirect: "follow"});
      data = await res.json();
    } catch (e) {
      $("slots").replaceChildren(el("div", "empty", "Could not load times. Please try again later."));
      return;
    }
    const ev = data.event || {};
    $("ev-initial").textContent = (ev.host_name || "C").charAt(0);
    $("ev-host").textContent = ev.host_name || "";
    $("ev-title").textContent = ev.title || "";
    $("ev-duration").textContent = "🕐 " + (ev.duration_min || 30) + " min";
    $("ev-location").textContent = "📹 " + (ev.location || "Google Meet");
    slotsByDay = {};
    for (const s of (data.slots || [])) {
      if (typeof s.start !== "string" || typeof s.end !== "string" || isNaN(Date.parse(s.start))) continue;
      const k = localKey(new Date(s.start));
      (slotsByDay[k] = slotsByDay[k] || []).push(s);
    }
    const firstKey = Object.keys(slotsByDay).sort()[0];
    if (firstKey) viewDate = new Date(firstKey + "T00:00:00");
    renderCalendar();
    $("slots").replaceChildren(el("div", "empty", firstKey ? "Pick a day." : "No times available right now."));
  }

  function renderCalendar() {
    $("dow-row").replaceChildren(...["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => el("div", "dow", d)));
    $("month-label").textContent = viewDate.toLocaleDateString([], {month: "long", year: "numeric"});
    const y = viewDate.getFullYear(), m = viewDate.getMonth();
    const cells = [];
    for (let i = 0; i < new Date(y, m, 1).getDay(); i++) cells.push(el("div", "day"));
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const key = localKey(new Date(y, m, d));
      const has = !!(slotsByDay[key] && slotsByDay[key].length);
      const b = el("button", "day" + (has ? " available" : "") + (key === selectedDay ? " selected" : ""), String(d));
      if (has) b.onclick = () => selectDay(key); else b.disabled = true;
      cells.push(b);
    }
    $("days").replaceChildren(...cells);
  }

  function selectDay(key) {
    selectedDay = key;
    renderCalendar();
    const slots = (slotsByDay[key] || []).slice().sort((a, b) => a.start.localeCompare(b.start));
    $("times-label").textContent = new Date(key + "T00:00:00").toLocaleDateString([], {weekday: "long", month: "short", day: "numeric"});
    $("slots").replaceChildren(...slots.map(s => { const b = el("div", "slot", fmtTime(s.start)); b.onclick = () => chooseSlot(s); return b; }));
  }

  function chooseSlot(s) {
    chosen = {start: s.start, end: s.end};
    $("form-label").textContent = new Date(s.start).toLocaleDateString([], {weekday: "long", month: "short", day: "numeric"}) + " · " + fmtTime(s.start);
    $("form-error").textContent = "";
    show("step-form");
  }

  $("back-btn").onclick = () => show("step-times");
  $("confirm-btn").onclick = async () => {
    const name = $("f-name").value.trim();
    const email = $("f-email").value.trim();
    const err = $("form-error");
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = "Please enter your name and a valid email."; return; }
    const btn = $("confirm-btn");
    btn.disabled = true; btn.textContent = "Booking…"; err.textContent = "";
    try {
      const data = await call({action: "book", ...chosen, name, email, timezone: bookerTz});
      if (!data.ok) { err.textContent = data.error || "Something went wrong."; btn.disabled = false; btn.textContent = "Confirm booking"; return; }
      $("done-when").textContent = new Date(data.start).toLocaleString([], {weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"});
      const meet = $("done-meet");
      if (typeof data.meet_link === "string" && /^https:\/\/meet\.google\.com\//.test(data.meet_link)) { meet.href = data.meet_link; meet.textContent = "Join Google Meet →"; }
      else meet.style.display = "none";
      show("step-done");
    } catch (e) {
      err.textContent = "Network error. Please try again."; btn.disabled = false; btn.textContent = "Confirm booking";
    }
  };
  $("prev").onclick = () => { viewDate.setMonth(viewDate.getMonth() - 1); renderCalendar(); };
  $("next").onclick = () => { viewDate.setMonth(viewDate.getMonth() + 1); renderCalendar(); };
  load();
})();
