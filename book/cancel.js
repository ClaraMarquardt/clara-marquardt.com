"use strict";
// Cancel only on an explicit click (mail link scanners open links on their own),
// and drop the token from the address bar so it is not kept in history.
(function () {
  const $ = id => document.getElementById(id);
  const token = new URLSearchParams(location.search).get("token") || "";
  history.replaceState(null, "", location.pathname);
  const done = (ok, title, msg) => {
    $("icon").className = "icon " + (ok ? "ok" : "no"); $("icon").textContent = ok ? "✓" : "✕";
    $("title").textContent = title; $("msg").textContent = msg; $("go").style.display = "none";
  };
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) { done(false, "Could not cancel", "Invalid or expired cancel link."); return; }
  $("go").onclick = async () => {
    $("go").disabled = true; $("go").textContent = "Cancelling…";
    try {
      const res = await fetch(window.BOOKING_API, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"},
        body: JSON.stringify({action: "cancel", token}), redirect: "follow"});
      const data = await res.json();
      if (data.ok) done(true, "Booking cancelled", "Your booking has been cancelled and the time is free again.");
      else done(false, "Could not cancel", data.error || "Invalid or expired cancel link.");
    } catch (e) {
      $("go").disabled = false; $("go").textContent = "Cancel booking";
      $("msg").textContent = "Network error. Please try again.";
    }
  };
})();
