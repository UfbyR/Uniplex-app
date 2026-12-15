/* =============================
   GLOBAL CONFIG
============================= */
const CARD_ENGINE = {
  DEFAULT_IMG: "images/default-img.png"
};

/* =============================
   SAFE HELPERS
============================= */
function safeText(text, fallback = "") {
  return text ?? fallback;
}

function safeArray(arr) {
  return Array.isArray(arr) ? arr : [];
}

function safeLink(item) {
  if (item.link && item.link.trim()) return item.link;

  switch (item.type) {
    case "jav":
    return `AVs.html?id=${item.id}`;
    case "aav":
      return `AAs.html?id=${item.id}`;
    case "movie":
      return `Movie.html?id=${item.id}`;
    case "series":
      return `Series.html?id=${item.id}`;
    case "actress":
      return `Actresses.html?id=${item.id}`;
    default:
      return "#";
  }
}

/* =============================
   MAIN UNIVERSAL RENDERER
============================= */
function renderCard(item, options = {}) {

  const {
    mode = "grid",
    clickable = true,
    useAnchor = false,
    showInfo = true,
    showMeta = true,
    showYear = false,
    showGenres = false,
    showProgress = false,
    showRemove = false,
    preview = false,
    container = null,
    onRemove = null
  } = options;

  const el = document.createElement(useAnchor ? "a" : "div");
  el.className = mode === "compact" ? "card compact" : "card";

  const imgSrc = item.thumbnail || item.img || CARD_ENGINE.DEFAULT_IMG;

  const genres = safeArray(item.genres).join(" • ");

  const percent = item.duration
    ? Math.min(100, Math.floor((item.time / item.duration) * 100))
    : 0;

  if (useAnchor) el.href = safeLink(item);

  /* =============================
     CARD TEMPLATE
  ============================= */
  el.innerHTML = `
    <img class="poster"
      src="${imgSrc}"
      alt="${safeText(item.title, "Untitled")}"
      onerror="this.onerror=null; this.src='${CARD_ENGINE.DEFAULT_IMG}'">

    ${showInfo ? `
      <div class="info">
        <div class="title">${safeText(item.title, item.id)}</div>

        ${showMeta ? `
          ${showYear && item.year ? `<div class="meta">${item.year}</div>` : ""}
          ${showGenres && genres ? `<div class="meta">${genres}</div>` : ""}
        ` : ""}
      </div>
    ` : ""}

    ${showProgress ? `
      <div class="progress-bar">
        <div style="width:${percent}%"></div>
      </div>
    ` : ""}

    ${preview ? `<video class="preview-video" muted loop playsinline preload="none"></video>` : ""}
  `;

  /* =============================
     CLICK HANDLING (SAFE)
  ============================= */
  if (clickable && !useAnchor) {
    el.addEventListener("click", () => {
      const link = safeLink(item);
      if (link && link !== "#") {
        window.location.href = link;
      }
    });
  }

  /* =============================
     REMOVE HANDLER
  ============================= */
  if (showRemove) {
    const btn = document.createElement("button");
    btn.className = "remove-btn";
    btn.textContent = "✖";

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (onRemove) onRemove(item);
    });

    el.appendChild(btn);
  }

  if (container) container.appendChild(el);

  return el;
}