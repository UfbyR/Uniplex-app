// ==========================
// ROW CONFIG
// ==========================
const ROW_CONFIG = {"row1": ["ANM005", "SSIS-111", "LGETBLOHL01", "ANM008", "DM401", "ASSOAO01", "DPT01", "SSIS-950", "RNVAAS01", "ICSWDWAS01", "G201", "SLWYMATG01", "JWC301", "M01", "SSNI-853", "START-321", "PAASC01", "EEAAO01", "J201", "SONE-666", "BGMSDCETHEOO01", "GJM01", "LH201", "KC2201", "GB01", "SONE-666", "JWC201", "KC1201", "IOT01", "SSIS-235", "LW01", "TWEDWIAWADM01", "IC201", "ASFBFP01", "SSIS-830", "SONE-042", "RGSFMCMC01", "JWC401", "SSIS-295", "NCIS46", "DW01"], "row2": ["SSIS-059", "SONE-574", "MIDV-726", "SSNI-887", "START-320", "SONE-711", "FSDSS-644", "SSIS-484", "WAAA-540", "STARS-906", "JUQ-546", "SSIS-912", "SONE-738", "MIMK-208", "EBOD-841", "SSNI-832", "SSIS-284", "START-302", "OFJE-505", "SSNI-914"], "row3": ["SONE-012", "SSIS-516", "MIDV-759", "START-299", "SONE-543", "SSIS-858", "STARS-833", "SSNI-969", "FPRE-175", "SSIS-235", "SSIS-794", "SONE-682", "RCTD-590", "SSIS-950", "WAAA-528", "MIAA-638", "SSIS-684", "START-231", "JUFE-507", "SSIS-742"], "row4": ["SSIS-347", "SONE-725", "MIDV-924", "START-313", "SSNI-921", "SSIS-264", "SONE-404", "FPRE-131", "STARS-712", "SSIS-111", "WAAA-143", "SONE-561", "SSIS-319", "SSIS-874", "OFJE-459", "SSNI-808", "SSIS-698", "START-266", "EBOD-823", "MIMK-207"], "row5": ["1F01", "2CG01", "AWTGTTW201", "ASC01", "A201", "A202", "A203", "ATWOW01", "AE01", "AIW01", "A204", "B201", "B202", "BB301", "BP201", "CABNW01", "CACW01", "C201", "C202", "D201"], "row6": ["A203", "ATWOW01", "AE01", "AIW01", "J201", "JWC401", "KC2201", "TB201", "O202", "P202", "SMNWH01", "T101", "TWSOTD01", "SQ21", "BB02", "ST27", "LS28", "AIB45", "GOT58", "TWD572"], "row7": ["M201", "MTLK201", "N201", "N202", "OOD01", "O201", "O202", "P201", "P202", "P01", "P203", "RP01", "RARKPK201", "SKM01", "SA01", "STH301", "SMNWH01", "S201", "TB201", "TCOMC201"], "row8": ["SLWYMATG01", "PAASC01", "ASSOAO01", "BGMSDCETHEOO01", "RNVAAS01", "ICSWDWAS01", "ASFBFP01", "RGSFMCMC01", "LGETBLOHL01", "TWEDWIAWADM01", "GSTWSBAJP01", "BWGASFMWBBC01", "BTWCTOHF01", "CCDMBBS01", "SBGMCFSF01", "FOGITBWFOHF01", "FHNASAIB01", "BGNTMMCH01", "PMNT01", "ASAAG01"], "row9": ["PMNT01", "ASAAG01", "TWEDWIAWADM01", "ASFBFP01", "RGSFMCMC01", "LGETBLOHL01", "BGNTMMCH01", "BWGASFMWBBC01", "FOGITBWFOHF01", "FHNASAIB01", "GSTWSBAJP01", "SLWYMATG01", "PAASC01", "ASSOAO01", "BGMSDCETHEOO01", "RNVAAS01", "ICSWDWAS01", "RGSFMCMC01", "TWEDWIAWADM01"]};

const BLOCKED_TYPES = ["jav", "aav"];
// ==========================
// GLOBAL MAP
// ==========================
const MOVIE_MAP = {};


// ==========================
// DEFAULT IMAGE (FALLBACK)
// ==========================
const DEFAULT_IMG = "images/default-img.png";


// ==========================
// INIT
// ==========================
document.addEventListener("DOMContentLoaded", () => {

  showLoader(true);

  setTimeout(() => {

    buildMap();
    blockJAVSections();
    initRows();

    showLoader(false);

  }, 100);

});



// ==========================
// BUILD MAP
// ==========================
function buildMap() {

  if (!window.movieArray || !Array.isArray(window.movieArray)) {
    console.error("movieArray NOT loaded");
    return;
  }

  window.movieArray.forEach(item => {
    MOVIE_MAP[item.id] = item;
  });

}


// ==========================
// CHECK JAV ACCESS
// ==========================
function isJAVLocked() {
  return localStorage.getItem("javUnlocked") !== "true";
}
document.addEventListener("DOMContentLoaded", () => {
  const javContents = document.querySelectorAll(".jav-content"); 

});
// ==========================
// INIT ROWS
// ==========================
function initRows() {

  const locked = isJAVLocked();

  Object.keys(ROW_CONFIG).forEach(rowId => {

    const container = document.getElementById(rowId);
    if (!container) return;

    let items = ROW_CONFIG[rowId]
      .map(id => MOVIE_MAP[id])
      .filter(Boolean);

    // 🔒 HARD BLOCK JAV DATA
if (locked) {
  items = items.filter(item => !BLOCKED_TYPES.includes(item.type));
}

    renderRow(container, items);
  });

}


// ==========================
// RENDER ROW
// ==========================
function renderRow(container, items) {
  container.innerHTML = "";

  items.forEach(item => {
    renderCard(
      {
        id: item.id || "",
        type: item.type || "",
        title: item.title || item.name || "No title",
        thumbnail: item.thumbnail || DEFAULT_IMG,
        link: item.link || ""
      },
      {
        useAnchor: false,
        clickable: true,
        showInfo: true,
        container: container
      }
    );
  });
}


// ==========================
// OPTIONAL JAV BLOCK CLEANUP (UI SAFETY)
// ==========================
function blockJAVSections() {

  if (!isJAVLocked()) return;

  document.querySelectorAll(".jav-content").forEach(el => el.remove());
  document.querySelectorAll(".jav-row").forEach(el => el.remove());
  BLOCKED_TYPES.forEach(type => {
  document.querySelectorAll(`[data-type='${type}']`).forEach(el => el.remove());
});

}


// ==========================
// LOADER
// ==========================
function showLoader(state) {

  const loader = document.getElementById("loader");
  if (!loader) return;

  loader.style.display = state ? "block" : "none";
}
function filterLockedContent(list) {
  const unlocked = localStorage.getItem("javUnlocked") === "true";

  if (unlocked) return list;

  return list.filter(item =>
  !BLOCKED_TYPES.includes(item.type) && item.type !== "actress"
);
}

function loadContinueWatchingRow() {
  const container = document.getElementById("continueRow");
  if (!container) return;

  let list = JSON.parse(localStorage.getItem("continueWatching") || "[]");

  list = filterLockedContent(list);

  container.innerHTML = "";

  if (!list.length) {
    container.innerHTML = "<p>No continue watching items</p>";
    return;
  }

  list.forEach(item => {
    const percent = item.duration
      ? Math.floor((item.time / item.duration) * 100)
      : 0;

    renderCard(
      {
        id: item.id || "",
        type: item.type || "video",
        title: item.title || "Untitled",
        thumbnail: item.thumbnail || "images/default-img.png",
        link: item.link || "",
        time: item.time,
        duration: item.duration
      },
      {
        useAnchor: true,
        clickable: true,
        showInfo: true,
        showMeta: false,
        showProgress: true,
        container: container
      }
    );

    // attach progress manually (since renderCard expects percent logic internally optional)
    const lastCard = container.lastElementChild;
    if (lastCard && percent >= 0) {
      const bar = document.createElement("div");
      bar.className = "progress-bar";
      bar.innerHTML = `<div style="width:${percent}%"></div>`;
      lastCard.appendChild(bar);
    }
  });
}

// auto refresh
window.addEventListener("storage", (e) => {
  if (e.key === "continueWatching") loadContinueWatchingRow();
});

window.addEventListener("historyUpdated", loadContinueWatchingRow);

document.addEventListener("DOMContentLoaded", loadContinueWatchingRow);

function loadContinueWatchingRow() {
  const container = document.getElementById("continueRow");
  if (!container) return;

  let list = JSON.parse(localStorage.getItem("continueWatching") || "[]");

  list = filterLockedContent(list);

  container.innerHTML = "";

  if (!list.length) {
    container.innerHTML = "<p>No continue watching items</p>";
    return;
  }

  list.slice(0, 10).forEach(item => {

    const percent = item.duration
      ? Math.floor((item.time / item.duration) * 100)
      : 0;

    const link = getSafeLink(item);

    // ✅ wrap card inside anchor (important for your CSS hover + scroll)
    const a = document.createElement("a");
    a.href = link;
    a.className = "card";
    a.style.textDecoration = "none";
    a.style.color = "inherit";

    a.innerHTML = `
      <img class:"poster" src="${item.thumbnail || 'images/default-img.png'}"
           onerror="this.src='images/default-img.png'">

      <div class="progress-bar">
        <div style="width:${percent}%"></div>
      </div>
    `;

    container.appendChild(a);
  });
}
function getSafeLink(item) {
  if (item.link && item.link.trim() !== "") return item.link;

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
      return `index.html`;
  }
}
/* ================= SYNC TRIGGER ================= */
function triggerSync() {
  window.dispatchEvent(new Event("historyUpdated"));
}

/* ================= REALTIME SYNC ================= */
window.addEventListener("storage", (e) => {
  if (e.key === "continueWatching") {
    loadContinueWatchingRow();
  }
});

window.addEventListener("historyUpdated", () => {
  loadContinueWatchingRow();
});

/* ================= INIT ================= */
document.addEventListener("DOMContentLoaded", () => {
  loadContinueWatchingRow();
});

  