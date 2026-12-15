let levels = [
  { id: 1, mode: "slide", size: 4, image: getRandomJavBanner(), unlocked: true },
  { id: 2, mode: "slide", size: 6, image: getRandomJavBanner(), unlocked: true },
  { id: 3, mode: "swap", size: 3, image: getRandomJavBanner(), unlocked: true },
  { id: 4, mode: "brick", bricks: 250, image: getRandomJavBanner(), brickColor: "#FFA500", ballColor: "#FC7A9C", paddleColor: "#00FFAA", unlocked: true },
  { id: 5, mode: "jigsaw", pieces: 9, image: getRandomJavBanner(), unlocked: true },
];


// ===============================
// JAV BANNER IMAGE SYSTEM (FROM data.js)
// ===============================

function getJavBanners() {
  if (!window.movieArray || !Array.isArray(window.movieArray)) return [];

  return window.movieArray
    .filter(m => m.type === "jav" && m.banner)
    .map(m => m.banner);
}

function getRandomJavBanner() {
  const banners = getJavBanners();

  if (!banners || banners.length === 0) {
    return "images/default.jpg";
  }

  return banners[Math.floor(Math.random() * banners.length)];
}


// ===============================
// Extend up to 54 levels
// ===============================

for (let i = 6; i <= 54; i++) {
  let level = {};

  switch (i % 5) {
    case 1:
    case 2: {
      const size = 4 + Math.floor(i / 10) * 2;
      level = {
        id: i,
        mode: "slide",
        size: size,
        image: getRandomJavBanner(),
        unlocked: true
      };
      break;
    }

    case 3: {
      const size = 3 + Math.floor(i / 12);
      level = {
        id: i,
        mode: "swap",
        size: size,
        image: getRandomJavBanner(),
        unlocked: true
      };
      break;
    }

    case 4: {
      const pieces = [9, 12, 16, 20, 25][Math.floor(i / 11) % 5];
      level = {
        id: i,
        mode: "jigsaw",
        pieces: pieces,
        image: getRandomJavBanner(),
        unlocked: true
      };
      break;
    }

    case 0: {
      const bricks = 150 + Math.floor(Math.random() * 101);
      const ballSpeed = 3 + Math.floor(i / 10);

      level = {
        id: i,
        mode: "brick",
        bricks: bricks,
        ballSpeed: ballSpeed,
        image: getRandomJavBanner(),
        brickColor: "#FFA500",
        ballColor: "#FC7A9C",
        paddleColor: "#00FFAA",
        unlocked: true
      };
      break;
    }
  }

  levels.push(level);
}


// --- Save/Load progress ---
function saveProgress() {
  localStorage.setItem("puzzleLevels", JSON.stringify(levels));
}

function loadProgress() {
  const saved = localStorage.getItem("puzzleLevels");
  if (saved) {
    const savedLevels = JSON.parse(saved);
    levels.forEach((lvl, i) => {
      if (savedLevels[i]) lvl.unlocked = true;
    });
  }
}

loadProgress();


// --- Unlock next level ---
function completeLevel(currentLevelId) {
  const idx = levels.findIndex(l => l.id === currentLevelId);
  if (idx + 1 < levels.length) {
    levels[idx + 1].unlocked = true;
  }
  saveProgress();
}


// --- Utilities ---
function getLevelsByMode(mode) {
  return levels.filter(l => l.mode === mode);
}

function getLevelById(id) {
  return levels.find(l => l.id === id);
}