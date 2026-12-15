document.addEventListener("DOMContentLoaded", () => {

  const drawer = document.getElementById("drawer");
  const overlay = document.getElementById("overlay");

  /* ================= DRAWER ================= */
  window.openDrawer = function () {
    drawer?.classList.add("open");
    overlay?.classList.add("show");
  };

  window.closeDrawer = function () {
    drawer?.classList.remove("open");
    overlay?.classList.remove("show");
  };

  window.toggleDrawer = function () {
    if (drawer?.classList.contains("open")) {
      closeDrawer();
    } else {
      openDrawer();
    }
  };

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDrawer();
  });

  overlay?.addEventListener("click", closeDrawer);

  document.addEventListener("click", (e) => {
    if (
      drawer?.classList.contains("open") &&
      !drawer.contains(e.target) &&
      !e.target.closest(".menu-btn")
    ) {
      closeDrawer();
    }
  });

  /* ================= SET ACTIVE ON LOAD ================= */
  detectActivePage();
});


/* ================= ROUTES ================= */
const ROUTES = {
  home: "index.html",
  movies: "movies.html",
  series: "tvseries.html",
  search: "search.html",
  jav: "jav.html",
  aav: "aav.html",
  actress: "actress.html",
  setting: "setting.html",
  "live-tv": "live tv.html",
  favorite: "favorite.html",
  "random-pick": "random.html",
  more: "more.html",
  music: "Music.html",
  history: "history.html",
  networkvideos: "connectServer"
};


/* ================= CLICK NAV ================= */
document.addEventListener("click", (e) => {

  const el = e.target.closest("[data-type]");
  if (!el) return;

  const type = el.getAttribute("data-type");
  if (!type) return;

  const page = ROUTES[type];
  if (!page) return;

  // ✅ SAVE ACTIVE PAGE
  localStorage.setItem("activePage", type);

  // go page
  if (page === "connectServer") {
  connectServer();
  return;
}

window.location.href = page;
});


/* ================= AUTO DETECT PAGE ================= */
function detectActivePage() {

  const path = window.location.pathname.split("/").pop();

  let found = null;

  for (let key in ROUTES) {
    if (ROUTES[key] === path) {
      found = key;
      break;
    }
  }

  // fallback (if opened directly)
  if (!found) {
    found = localStorage.getItem("activePage") || "home";
  }

  setActiveNav(found);
}


/* ================= SET ACTIVE ================= */
function setActiveNav(type) {

  // remove all
  document.querySelectorAll("[data-type]").forEach(el => {
    el.classList.remove("active");
  });

  // add active to matching
  document.querySelectorAll(`[data-type="${type}"]`)
    .forEach(el => el.classList.add("active"));
}


/* ================= HOME ================= */
function goHome() {
  localStorage.setItem("activePage", "home");
  window.location.href = "index.html";
}


/* ================= DRAWER PROFILE ================= */
function renderDrawerProfile() {

  const storedProfile = JSON.parse(localStorage.getItem("userProfile")) || {};
  const javUnlocked = localStorage.getItem("javUnlocked") === "true";

  const avatar = javUnlocked
    ? (storedProfile.javAvatar || "images/avatars/jav1.jpg")
    : (storedProfile.normalAvatar || "images/avatars/normal1.jpg");

  const name = storedProfile.name || "Guest";

  const img = document.getElementById("drawerAvatar");
  const nameEl = document.getElementById("drawerName");

  if (img) img.src = avatar;
  if (nameEl) nameEl.innerText = name;

  if (typeof getOnlineStatus === "function") {
    const status = getOnlineStatus();

    const dot = document.getElementById("drawerDot");
    const text = document.getElementById("drawerStatusText");

    if (dot) dot.className = "dot " + status.class;
    if (text) text.innerText = status.text;
  }
}

renderDrawerProfile();

const SERVER_ROOT = "http://10.118.105.125:1598/";

// Database filename inside the server root.
const DATABASE_FILE = "data.js";

function connectServer() {
    // Open the server directly from a user click.
    // The browser may display its authentication popup.
    window.open(SERVER_ROOT, "_blank");
}