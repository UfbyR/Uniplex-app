(function () {
  "use strict";

  // prevent duplicate injection
  if (window.__UNIPLEX_LOADER__) return;
  window.__UNIPLEX_LOADER__ = true;

  // =========================
  // CREATE LOADER IMMEDIATELY
  // =========================
  const loader = document.createElement("div");
  loader.id = "uniplexLoader";

  loader.innerHTML = `<div class="loader-text">UNIPLEX</div>`;

  Object.assign(loader.style, {
    position: "fixed",
    inset: "0",
    background: "var(--bg-color, #000)",
    color: "var(--main-color, #fff)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "2.5rem",
    fontFamily: "Arial",
    fontStyle: "italic",
    zIndex: "999999",
    opacity: "1",
  });

  document.documentElement.appendChild(loader);

  // animation
  const style = document.createElement("style");
  style.textContent = `
    @keyframes uniplexPulse {
      0% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(1.05); }
      100% { opacity: 1; transform: scale(1); }
    }

    #uniplexLoader .loader-text {
      animation: uniplexPulse 1.4s infinite;
    }
  `;
  document.head.appendChild(style);

  // =========================
  // FORCE SHOW FIRST
  // =========================
  loader.style.display = "flex";

  // =========================
  // SAFE HIDE LOGIC
  // =========================
  function hide() {
    const el = document.getElementById("uniplexLoader");
    if (!el) return;

    el.style.opacity = "0";
    setTimeout(() => el.remove(), 300);
  }

  // =========================
  // SIMPLE RELIABLE FLOW
  // =========================

  // ALWAYS show for minimum time
  const MIN_TIME = 600; // prevents instant disappear

  let canHide = false;

  setTimeout(() => {
    canHide = true;
    hide();
  }, MIN_TIME);

  // fallback: if page is slow, still hide after load
  window.addEventListener("load", () => {
    setTimeout(() => {
      canHide = true;
      hide();
    }, 100);
  });

})();