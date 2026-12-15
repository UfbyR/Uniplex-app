
(() => {
    "use strict";

    const root = document.documentElement;

    const THEMES = [
        "red", "pink", "blue", "green",
        "purple", "orange", "cyan"
    ];

    const EDITIONS = [
        "stranger", "resident", "jav"
    ];

    const SERVER_ORIGIN = "http://10.118.105.125:1598";

    const ALLOWED_THEMES = [...THEMES, ...EDITIONS];

    let currentTheme = localStorage.getItem("theme") || "red";

    const serverWindows = new Set();

    // =====================================
    // THEME APPLICATION
    // =====================================

    function applyTheme(theme) {

        if (!ALLOWED_THEMES.includes(theme)) {
            theme = "red";
        }

        if (
            theme === "jav" &&
            localStorage.getItem("javUnlocked") !== "true"
        ) {
            theme = "red";
        }

        currentTheme = theme;

        root.setAttribute("data-theme", theme);

        clearAllEffects();

        document.body.classList.remove(
            "mode-stranger",
            "mode-resident",
            "mode-jav"
        );

        if (theme === "stranger") {
            document.body.classList.add("mode-stranger");
            runStrangerMode();
            enableStrangerInteraction();
        }

        else if (theme === "resident") {
            document.body.classList.add("mode-resident");
            runResidentMode();
        }

        else if (theme === "jav") {
            document.body.classList.add("mode-jav");
        }

        updateActive(theme);

        return theme;
    }

    // =====================================
    // SET THEME
    // =====================================

    window.setTheme = function(theme) {

        const appliedTheme = applyTheme(theme);

        localStorage.setItem("theme", appliedTheme);

        broadcastTheme();

        return appliedTheme;
    };

    // =====================================
    // CLEAN EFFECTS
    // =====================================

    function clearAllEffects() {

        clearInterval(window.__flashInterval);
        clearInterval(window.__pulseInterval);

        document.querySelectorAll(
            ".glitch-flash, .fog-layer, .claw"
        ).forEach(element => element.remove());

        document.body.classList.remove(
            "pulse", "shake"
        );

        document.onmousemove = null;
    }

    // =====================================
    // STRANGER MODE
    // =====================================

    function runStrangerMode() {

        if (!document.querySelector(".fog-layer")) {

            const fog = document.createElement("div");

            fog.className = "fog-layer";

            document.body.appendChild(fog);
        }

        window.__flashInterval = setInterval(() => {

            const flash = document.createElement("div");

            flash.className = "glitch-flash";

            document.body.appendChild(flash);

            setTimeout(() => flash.remove(), 200);

        }, 9000);
    }

    function enableStrangerInteraction() {

        document.onmousemove = event => {

            if (Math.random() > 0.92) {

                const claw = document.createElement("div");

                claw.className = "claw";

                claw.style.left = event.clientX + "px";
                claw.style.top = event.clientY + "px";

                document.body.appendChild(claw);

                setTimeout(() => claw.remove(), 1200);
            }
        };
    }

    // =====================================
    // RESIDENT MODE - PULSE
    // =====================================

    function runResidentMode() {

        window.__pulseInterval = setInterval(() => {

            document.body.classList.add("pulse");

            setTimeout(() => {
                document.body.classList.remove("pulse");
            }, 400);

        }, 5000);
    }

    // =====================================
    // THEME GRID
    // =====================================

    function buildUI() {

        const grid = document.getElementById("theme-grid");

        if (!grid) return;

        grid.innerHTML = "";

        THEMES.forEach(theme => {

            const button = document.createElement("button");

            button.className = `theme ${theme}`;

            button.dataset.theme = theme;

            button.onclick = () => window.setTheme(theme);

            grid.appendChild(button);
        });

        const divider = document.createElement("div");

        divider.className = "theme-divider";

        divider.innerText = "Editions";

        grid.appendChild(divider);

        EDITIONS.forEach(theme => {

            if (
                theme === "jav" &&
                localStorage.getItem("javUnlocked") !== "true"
            ) {
                return;
            }

            const button = document.createElement("button");

            button.className = `theme edition ${theme}`;

            button.dataset.theme = theme;

            button.onclick = () => window.setTheme(theme);

            grid.appendChild(button);
        });

        updateActive(currentTheme);
    }

    function updateActive(theme) {

        document.querySelectorAll(
            "#theme-grid button"
        ).forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.theme === theme
            );
        });
    }

    // =====================================
    // CROSS-ORIGIN THEME BRIDGE
    // =====================================

    function sendTheme(targetWindow) {

        if (!targetWindow) return;

        const theme = localStorage.getItem("theme") || "red";

        const javUnlocked =
            localStorage.getItem("javUnlocked") === "true";

        targetWindow.postMessage({
    type: "UNIPLEX_THEME_UPDATE",
    theme: theme,
    javUnlocked: javUnlocked
}, "*");
    }

    function broadcastTheme() {

        serverWindows.forEach(serverWindow => {

            try {

                if (serverWindow.closed) {

                    serverWindows.delete(serverWindow);

                } else {

                    sendTheme(serverWindow);
                }

            } catch (error) {

                serverWindows.delete(serverWindow);
            }
        });
    }

    window.addEventListener("message", event => {

        if (event.origin !== SERVER_ORIGIN) return;

        if (!event.data || typeof event.data !== "object") return;

        if (event.data.type === "UNIPLEX_THEME_REQUEST") {

            if (event.source) {

                serverWindows.add(event.source);

                sendTheme(event.source);
            }
        }

        if (event.data.type === "UNIPLEX_THEME_SELECTED") {

            const theme = event.data.theme;

            if (!ALLOWED_THEMES.includes(theme)) return;

            if (
                theme === "jav" &&
                localStorage.getItem("javUnlocked") !== "true"
            ) {
                return;
            }

            window.setTheme(theme);
        }
    });

    // =====================================
    // EXTERNAL THEME CHANGE DETECTION
    // =====================================

    window.syncUniplexTheme = broadcastTheme;

    // =====================================
    // INITIALIZE
    // =====================================

    applyTheme(currentTheme);

    buildUI();

})();
