async function unlockJAV() {    
  if (!canAttemptUnlock()) return;

  const password = document.getElementById("unlockPassword").value;    

  try {
    const res = await fetch(`https://bitter-river-d7d9.ufdeveloper96.workers.dev/?password=${encodeURIComponent(password)}`);
    const data = await res.json();

    if (data.success) {    
      localStorage.setItem("javUnlocked", "true");    
      localStorage.removeItem("unlockAttempts");
      localStorage.removeItem("unlockLockedUntil");

      updateJAVState(true);    
      document.getElementById("popup18").style.display = "flex";    
      updateLastActivity();    
    } else {    
      let attempts = parseInt(localStorage.getItem("unlockAttempts") || 0) + 1;
      localStorage.setItem("unlockAttempts", attempts);

      if (attempts >= MAX_ATTEMPTS) {
        localStorage.setItem("unlockLockedUntil", Date.now() + LOCK_TIME);
        alert("Too many attempts. Locked for 5 minutes.");
      } else {
        alert(`Incorrect password. Attempts left: ${MAX_ATTEMPTS - attempts}`);
      }
    }    

  } catch (err) {
    // API failed → check if user script provided password
    if (window.USER_JAV_PASSWORD && password === window.USER_JAV_PASSWORD) {
      localStorage.setItem("javUnlocked", "true");    
      localStorage.removeItem("unlockAttempts");
      localStorage.removeItem("unlockLockedUntil");

      updateJAVState(true);    
      document.getElementById("popup18").style.display = "flex";    
      updateLastActivity();
    } else {
      alert("Network error or offline password incorrect");

      let attempts = parseInt(localStorage.getItem("unlockAttempts") || 0) + 1;
      localStorage.setItem("unlockAttempts", attempts);

      if (attempts >= MAX_ATTEMPTS) {
        localStorage.setItem("unlockLockedUntil", Date.now() + LOCK_TIME);
        alert("Too many attempts. Locked for 5 minutes.");
      }
    }
  }
}
const toggle = document.getElementById("toggleUnlock");  
const passwordBar = document.getElementById("passwordBar");  
const javContents = document.querySelectorAll(".jav-content"); // All content  

// Idle time in ms (5 minutes)
const IDLE_LIMIT = 5 * 60 * 1000;

// Save last activity timestamp
function updateLastActivity() {
  localStorage.setItem("lastActivity", Date.now());
}
document.addEventListener('mousemove', updateLastActivity);
document.addEventListener('keydown', updateLastActivity);
document.addEventListener('touchstart', updateLastActivity); // mobile/tv touch

// Check idle time and auto-lock if exceeded
function checkIdle() {
  const last = parseInt(localStorage.getItem("lastActivity") || 0);
  if (toggle.checked && Date.now() - last > IDLE_LIMIT) {
    lockJAV();
  }
}

// Run check every minute
setInterval(checkIdle, 60 * 1000);

// Load state  
window.onload = () => {  
  const isUnlocked = localStorage.getItem("javUnlocked") === "true";  
  toggle.checked = isUnlocked;  

  // Check idle on page load
  const last = parseInt(localStorage.getItem("lastActivity") || 0);
  if (isUnlocked && Date.now() - last > IDLE_LIMIT) {
    lockJAV();
  } else {
    updateJAVState(isUnlocked);
  }
  updateLastActivity(); // mark activity on load
};  

// Toggle logic  
toggle.addEventListener("change", () => {  
  if (toggle.checked) {  
    passwordBar.style.display = "block";  
  } else {  
    passwordBar.style.display = "none";  
    lockJAV();  
  }  
});  
const MAX_ATTEMPTS = 3;
const LOCK_TIME = 5 * 60 * 1000; // 5 minutes

function canAttemptUnlock() {
  const attempts = parseInt(localStorage.getItem("unlockAttempts") || 0);
  const lockedUntil = parseInt(localStorage.getItem("unlockLockedUntil") || 0);

  if (lockedUntil && Date.now() < lockedUntil) {
    const remaining = Math.ceil((lockedUntil - Date.now()) / 60000);
    alert(`Too many attempts. Try again in ${remaining} minute(s).`);
    return false;
  }

  return attempts < MAX_ATTEMPTS;
}
// Unlock function  


// Close popup  
function closePopup() {  
  document.getElementById("popup18").style.display = "none";  
  location.reload();  
}  

// Lock function  
function lockJAV() {    
  localStorage.setItem("javUnlocked", "false");    
  localStorage.removeItem("unlockAttempts");
  localStorage.removeItem("unlockLockedUntil");

  updateJAVState(false);    
  passwordBar.style.display = "none";    
  location.reload();    
}

// Show/hide all JAV content  
function updateJAVState(unlocked) {  
  javContents.forEach(el => {  
    el.style.display = unlocked ? "block" : "none";  
  });  
}

(function panicLockUniversal() {
  // PC: ESC key
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && localStorage.getItem("javUnlocked") === "true") {
      lockJAV();
    }
  });

  // Mobile: 3 quick taps
  let tapCount = 0;
  let tapTimer = null;

  document.addEventListener("touchstart", () => {
    if (localStorage.getItem("javUnlocked") !== "true") return;

    tapCount++;
    clearTimeout(tapTimer);

    tapTimer = setTimeout(() => {
      tapCount = 0;
    }, 100);

    if (tapCount >= 3) {
      lockJAV();
      tapCount = 0;
    }
  });

  // TV / Mobile: long press anywhere (1.2s)
  let pressTimer = null;

  
})();
// ==========================
// TV REMOTE NAVIGATION
// ==========================

function getFocusableGrid() {
  return Array.from(document.querySelectorAll('.row'))
    .map(row => Array.from(row.querySelectorAll('.card')))
    .filter(r => r.length);
}

let rowIndex = 0;
let colIndex = 0;

function focusCurrent() {
  const grid = getFocusableGrid();
  if (!grid[rowIndex] || !grid[rowIndex][colIndex]) return;

  const card = grid[rowIndex][colIndex];
  card.focus();

  // ensure horizontal visibility
  card.scrollIntoView({
    behavior: 'smooth',
    inline: 'center',
    block: 'nearest'
  });
}

document.addEventListener('keydown', e => {
  const grid = getFocusableGrid();
  if (!grid.length) return;

  switch (e.key) {
    case 'ArrowRight':
      colIndex++;
      break;

    case 'ArrowLeft':
      colIndex--;
      break;

    case 'ArrowDown':
      rowIndex++;
      break;

    case 'ArrowUp':
      rowIndex--;
      break;

    default:
      return;
  }

  // clamp row
  rowIndex = Math.max(0, Math.min(rowIndex, grid.length - 1));

  // clamp column based on row length
  colIndex = Math.max(
    0,
    Math.min(colIndex, grid[rowIndex].length - 1)
  );

  focusCurrent();
});

// initial focus
setTimeout(() => {
  focusCurrent();
}, 300);

// ==========================
// Keyboard Navigation
// ==========================
let focusIndex = 0;
document.addEventListener('keydown', e => {
  const cards = document.querySelectorAll('.card');
  if (!cards.length) return;

  if (e.key === 'ArrowRight') focusIndex++;
  if (e.key === 'ArrowLeft') focusIndex--;

  focusIndex = Math.max(0, Math.min(focusIndex, cards.length - 1));
  cards[focusIndex].focus();
});

// =====================
// TV MODE MANAGEMENT
// =====================

// Apply saved TV mode on load
// Apply saved TV mode on load
(function() {
  const tvToggle = document.getElementById('toggle-tv');
  const tvMode = localStorage.getItem('tvMode') === 'true';
  
  if (tvToggle) tvToggle.checked = tvMode;

  // Always apply blocking based on mode
  applyModeBlocking(tvMode);

  // Apply TV links if TV mode is on
  if (tvMode) applyTVMode();

  // Hide/show TV page sections based on current mode
  handleTVPageVisibility();
})();

// Toggle TV Mode
function toggleTVMode() {
  const tvToggle = document.getElementById('toggle-tv');
  const isTV = tvToggle.checked;
  localStorage.setItem('tvMode', isTV); // Save to localStorage

  if (isTV) {
    applyTVMode();
    applyModeBlocking(true);
  } else {
    // Remove TV links, hide TV content, reload normal pages
    handleTVPageVisibility(); // hide TV content immediately
    location.reload();
  }
}

// Toggle TV Mode
function toggleTVMode() {
  const tvToggle = document.getElementById('toggle-tv');
  const isTV = tvToggle.checked;
  localStorage.setItem('tvMode', isTV); // Save to localStorage

  if (isTV) {
    applyTVMode();
    applyModeBlocking(true);
  } else {
    // Remove TV links and reload to restore normal links
    location.reload();
  }
}

// =====================
// TV PAGE LINK REWRITE
// =====================


// =====================
// PAGE ACCESS BLOCKING + SETTINGS REDIRECT
// =====================


// =====================
// SHOW/HIDE BLOCK OVERLAY
// =====================
function showBlockOverlay() {
  if (!document.getElementById('mode-block-overlay')) {
    const overlay = document.createElement('div');
    overlay.id = 'mode-block-overlay';
    overlay.style.position = 'fixed';
    overlay.style.top = 0;
    overlay.style.left = 0;
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.backgroundColor = 'rgba(0,0,0,0.95)';
    overlay.style.color = '#fff';
    overlay.style.zIndex = 99999;
    overlay.style.display = 'flex';
    overlay.style.flexDirection = 'column';
    overlay.style.justifyContent = 'center';
    overlay.style.alignItems = 'center';
    overlay.style.fontSize = '2rem';
    overlay.style.textAlign = 'center';
    overlay.style.padding = '20px';
    overlay.innerHTML = `
      <div>
        <p>This page is not accessible in the current mode.</p>
        <p>Redirecting to Settings...</p>
      </div>
    `;
    document.body.appendChild(overlay);

    // Redirect to Settings after short delay
    setTimeout(() => {
      window.location.href = 'Setting.html';
    }, 1500);
  }
}

function removeBlockOverlay() {
  const overlay = document.getElementById('mode-block-overlay');
  if (overlay) overlay.remove();
}

  // =====================
// HIDE TV PAGE CONTENT IF TV MODE IS OFF
// =====================
function handleTVPageVisibility() {
  const tvMode = localStorage.getItem('tvMode') === 'true';
  document.querySelectorAll('.tv-page').forEach(el => {
    el.style.display = tvMode ? '' : 'none'; // show if TV mode ON, hide if OFF
  });
}



(function initJAVGate() {

  const isUnlocked = localStorage.getItem("javUnlocked") === "true";

  // expose globally (safe access)
  window.JAV_STATE = {
    unlocked: isUnlocked
  };

  // quick helper
  window.isJAVUnlocked = function () {
    return window.JAV_STATE.unlocked;
  };

})();

(function preRenderBlock() {

  const unlocked = localStorage.getItem("javUnlocked") === "true";

  if (!unlocked) {

    // Remove ANY pre-existing JAV elements (safety)
    document.addEventListener("DOMContentLoaded", () => {

      document.querySelectorAll(
        ".jav-content, .jav-row, .jav-card, [data-type='jav']"
      ).forEach(el => el.remove());

    });

  }

})();

function getData(type) {

  const locked = localStorage.getItem("javUnlocked") !== "true";

  // 🔒 block both JAV + AAV when locked
  if ((type === "jav" || type === "aav") && locked) {
    return [];
  }

  switch(type) {
    case "jav": 
      return window.javData || [];

    case "aav": 
      return window.aavData || []; // ✅ ADD THIS

    case "actress": 
      return window.actressData || [];

    case "gallery": 
      return window.galleryData || [];

    default: 
      return [];
  }
}
function updateAdultNavVisibility() {
  const unlocked = localStorage.getItem("javUnlocked") === "true";

  const adultBtns = document.querySelectorAll(".js-jav, .js-aav");

  adultBtns.forEach(btn => {
    if (!btn) return;

    btn.style.display = unlocked ? "flex" : "none";
  });
}
document.addEventListener("DOMContentLoaded", () => {

  const unlocked = localStorage.getItem("javUnlocked") === "true";

  initApp();

  // extra safety cleanup
  if (!unlocked) {
    blockJAVSections();
  }

});

function showPopup18() {
  // Create overlay
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.id = "popup18";

  // Create modal box
  const modal = document.createElement("div");
  modal.className = "modal-content";

  // Title
  const title = document.createElement("h2");
  title.textContent = "18+ Content Warning";

  // Message
  const message = document.createElement("p");
  message.textContent = "This content is intended for adults only. Viewer discretion is advised.";

  // Button
  const button = document.createElement("button");
  button.className = "close-btn";
  button.textContent = "I Understand";

  // Close action
  button.onclick = function () {
    document.body.removeChild(overlay);
  };

  // Build structure
  modal.appendChild(title);
  modal.appendChild(message);
  modal.appendChild(button);
  overlay.appendChild(modal);

  // Add to page
  document.body.appendChild(overlay);
}

// Call it when needed
showPopup18();


function clearAllStorage() {
  if (confirm("Are you sure you want to clear all saved data?")) {
    localStorage.clear();
    alert("All local storage cleared!");
    
    // Optional: reload page
    location.reload();
  }
}