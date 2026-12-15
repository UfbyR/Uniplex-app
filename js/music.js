/* UNIPLEX Audius Music
   Uses Audius public read endpoints. An API key is optional for basic use.
   Add your key below if you want to use the higher-rate API access.
*/
(() => {
  "use strict";

  const CONFIG = {
    API_BASE: "https://api.audius.co/v1",
    API_KEY: "", // Optional: paste your Audius API key here.
    PAGE_SIZE: 20,
    FAVORITES_KEY: "uniplexMusicFavorites",
    QUEUE_KEY: "uniplexMusicQueue"
  };

  const $ = (s) => document.querySelector(s);
  const audio = $("#audio");
  const grid = $("#trackGrid");
  const status = $("#status");
  const loadMore = $("#loadMoreBtn");

  let state = {
    query: "",
    genre: "",
    offset: 0,
    tracks: [],
    queue: [],
    queueIndex: -1,
    current: null,
    loading: false
  };

  const fallbackArt = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="800" height="800">
      <rect width="100%" height="100%" fill="#17171a"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
        fill="#777" font-family="Arial" font-size="34">UNIPLEX</text>
    </svg>`);

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
    }[c]));
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec)) return "0:00";
    sec = Math.max(0, Math.floor(sec));
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  }

  function favorites() {
    try { return JSON.parse(localStorage.getItem(CONFIG.FAVORITES_KEY) || "{}"); }
    catch { return {}; }
  }

  function isFavorite(id) { return !!favorites()[id]; }

  function toggleFavorite(track) {
    const f = favorites();
    if (f[track.id]) delete f[track.id];
    else f[track.id] = track;
    localStorage.setItem(CONFIG.FAVORITES_KEY, JSON.stringify(f));
    render();
    updatePlayerFavorite();
  }

  function apiURL(path, params = {}) {
    const url = new URL(CONFIG.API_BASE + path);
    Object.entries(params).forEach(([k,v]) => {
      if (v !== "" && v !== null && v !== undefined) url.searchParams.set(k, v);
    });
    if (CONFIG.API_KEY) url.searchParams.set("api_key", CONFIG.API_KEY);
    return url.toString();
  }

  async function api(path, params = {}) {
    const res = await fetch(apiURL(path, params), { headers: { "Accept": "application/json" }});
    if (!res.ok) throw new Error(`Audius API ${res.status}`);
    const json = await res.json();
    return json.data ?? [];
  }

  function normalize(t) {
    return {
      id: t.id,
      title: t.title || "Untitled",
      artist: t.user?.name || t.user?.handle || "Unknown artist",
      artistHandle: t.user?.handle || "",
      artwork: t.artwork?._480x480 || t.artwork?._1000x1000 || t.artwork?._150x150 || fallbackArt,
      genre: t.genre || "Music",
      mood: t.mood || "",
      duration: Number(t.duration || 0),
      plays: Number(t.playCount || 0),
      favorites: Number(t.favoriteCount || 0),
      permalink: t.permalink || `https://audius.co/`,
      releaseDate: t.releaseDate || "",
      tags: Array.isArray(t.tags) ? t.tags : [],
      isStreamable: t.isStreamable !== false,
      raw: t
    };
  }

  function showStatus(message, error = false) {
    status.hidden = !message;
    status.textContent = message || "";
    status.style.color = error ? "#ff6b8a" : "";
  }

  async function load({ reset = false } = {}) {
    if (state.loading) return;
    state.loading = true;
    showStatus("Loading music…");

    if (reset) {
      state.offset = 0;
      state.tracks = [];
      grid.innerHTML = "";
    }

    try {
      let data;
      if (state.query) {
        data = await api("/tracks/search", {
          query: state.query,
          offset: state.offset,
          limit: CONFIG.PAGE_SIZE,
          sort_method: "relevant"
        });
        $("#sectionTitle").textContent = `Search: ${state.query}`;
      } else if (state.genre) {
        data = await api("/tracks/trending", {
          genre: state.genre,
          offset: state.offset,
          limit: CONFIG.PAGE_SIZE,
          time: "month"
        });
        $("#sectionTitle").textContent = state.genre;
      } else {
        data = await api("/tracks/trending", {
          offset: state.offset,
          limit: CONFIG.PAGE_SIZE,
          time: "month"
        });
        $("#sectionTitle").textContent = "Trending";
      }

      const incoming = data.map(normalize).filter(t => t.isStreamable);
      state.tracks = reset ? incoming : state.tracks.concat(incoming);
      state.offset += data.length;

      render();
      $("#resultInfo").textContent = `${state.tracks.length} tracks`;
      loadMore.hidden = data.length < CONFIG.PAGE_SIZE;
      showStatus(data.length ? "" : "No tracks found.");
    } catch (err) {
      console.error(err);
      showStatus("Unable to load Audius music. Check your connection or API configuration.", true);
    } finally {
      state.loading = false;
    }
  }

  function render() {
    if (!state.tracks.length) return;
    grid.innerHTML = state.tracks.map((t, i) => `
      <article class="track-card" data-index="${i}">
        <div class="track-art-wrap">
          <img class="track-art" src="${escapeHTML(t.artwork)}" alt="" loading="lazy"
               onerror="this.src='${fallbackArt}'">
          <button class="fav-small" data-fav="${i}" aria-label="Favorite">
            ${isFavorite(t.id) ? "♥" : "♡"}
          </button>
          <button class="play-overlay" data-play="${i}" aria-label="Play">${state.current?.id === t.id && !audio.paused ? "❚❚" : "▶"}</button>
        </div>
        <div class="track-body">
          <span class="track-title">${escapeHTML(t.title)}</span>
          <span class="track-artist">${escapeHTML(t.artist)}</span>
          <div class="track-foot">
            <span>${escapeHTML(t.genre)}</span>
            <span>${formatTime(t.duration)}</span>
          </div>
        </div>
      </article>
    `).join("");
  }

  async function playTrack(track, queue = state.tracks) {
    if (!track?.id) return;
    state.current = track;
    state.queue = queue;
    state.queueIndex = queue.findIndex(t => t.id === track.id);

    // The Audius REST stream endpoint resolves to the actual stream source.
    const streamURL = apiURL(`/tracks/${encodeURIComponent(track.id)}/stream`);
    audio.src = streamURL;

    updatePlayer();
    $("#miniPlayer").hidden = false;

    try {
      await audio.play();
    } catch (e) {
      // Mobile browsers may require a user gesture; this call is already from a click in normal use.
      console.warn("Playback blocked:", e);
    }
    render();
  }

  function nextTrack() {
    if (!state.queue.length) return;
    const next = (state.queueIndex + 1) % state.queue.length;
    playTrack(state.queue[next], state.queue);
  }

  function previousTrack() {
    if (!state.queue.length) return;
    if (audio.currentTime > 4) {
      audio.currentTime = 0;
      return;
    }
    const prev = (state.queueIndex - 1 + state.queue.length) % state.queue.length;
    playTrack(state.queue[prev], state.queue);
  }

  function togglePlay() {
    if (!state.current) {
      if (state.tracks[0]) playTrack(state.tracks[0]);
      return;
    }
    if (audio.paused) audio.play().catch(console.warn);
    else audio.pause();
  }

  function updatePlayer() {
    const t = state.current;
    if (!t) return;

    $("#miniArt").src = t.artwork;
    $("#miniTitle").textContent = t.title;
    $("#miniArtist").textContent = t.artist;

    $("#playerArt").src = t.artwork;
    $("#playerTitle").textContent = t.title;
    $("#playerArtist").textContent = t.artist;
    $("#playerGenre").textContent = (t.genre || "AUDIUS").toUpperCase();
    $("#totalTime").textContent = formatTime(t.duration);
    $("#openAudiusBtn").onclick = () => window.open(t.permalink, "_blank", "noopener,noreferrer");
    updatePlayerFavorite();
  }

  function updatePlayerFavorite() {
    if (!state.current) return;
    $("#favBtn").textContent = isFavorite(state.current.id) ? "♥ Favorited" : "♡ Favorite";
  }

  function updatePlayButtons() {
    const playing = !!state.current && !audio.paused;
    $("#miniPlay").textContent = playing ? "❚❚" : "▶";
    $("#sheetPlay").textContent = playing ? "❚❚" : "▶";
    if (state.current) $("#miniProgress").style.width =
      `${audio.duration ? (audio.currentTime / audio.duration) * 100 : 0}%`;
  }

  function openPlayer() {
    $("#playerSheet").classList.add("open");
    $("#playerSheet").setAttribute("aria-hidden", "false");
  }

  function closePlayer() {
    $("#playerSheet").classList.remove("open");
    $("#playerSheet").setAttribute("aria-hidden", "true");
  }

  $("#searchForm").addEventListener("submit", e => {
    e.preventDefault();
    state.query = $("#searchInput").value.trim();
    state.genre = "";
    document.querySelectorAll(".chip").forEach(x => x.classList.remove("active"));
    load({ reset: true });
  });

  $("#genreChips").addEventListener("click", e => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    state.genre = chip.dataset.genre || "";
    state.query = "";
    $("#searchInput").value = "";
    document.querySelectorAll(".chip").forEach(x => x.classList.remove("active"));
    chip.classList.add("active");
    load({ reset: true });
  });

  grid.addEventListener("click", e => {
    const fav = e.target.closest("[data-fav]");
    if (fav) {
      e.stopPropagation();
      toggleFavorite(state.tracks[Number(fav.dataset.fav)]);
      return;
    }
    const play = e.target.closest("[data-play]");
    const card = e.target.closest(".track-card");
    const index = Number((play || card)?.dataset.play ?? card?.dataset.index);
    if (Number.isFinite(index) && state.tracks[index]) playTrack(state.tracks[index], state.tracks);
  });

  loadMore.addEventListener("click", () => load());
  $("#refreshBtn").addEventListener("click", () => load({ reset: true }));
  $("#miniPlay").addEventListener("click", togglePlay);
  $("#sheetPlay").addEventListener("click", togglePlay);
  $("#miniNext").addEventListener("click", nextTrack);
  $("#sheetNext").addEventListener("click", nextTrack);
  $("#miniPrev").addEventListener("click", previousTrack);
  $("#sheetPrev").addEventListener("click", previousTrack);
  $("#openPlayer").addEventListener("click", openPlayer);
  $("#closePlayer").addEventListener("click", closePlayer);
  $("#closePlayerBtn").addEventListener("click", closePlayer);
  $("#favBtn").addEventListener("click", () => state.current && toggleFavorite(state.current));

  $("#seekBar").addEventListener("input", e => {
    if (audio.duration) audio.currentTime = (Number(e.target.value) / 100) * audio.duration;
  });

  audio.addEventListener("timeupdate", () => {
    const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
    $("#seekBar").value = pct;
    $("#currentTime").textContent = formatTime(audio.currentTime);
    updatePlayButtons();
  });

  audio.addEventListener("play", () => { updatePlayButtons(); render(); });
  audio.addEventListener("pause", () => { updatePlayButtons(); render(); });
  audio.addEventListener("ended", nextTrack);
  audio.addEventListener("error", () => {
    showStatus("This track could not be streamed. Try another Audius track.", true);
  });

  // Optional Media Session support for Android lock-screen/headset controls.
  if ("mediaSession" in navigator) {
    audio.addEventListener("play", () => {
      if (!state.current) return;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: state.current.title,
        artist: state.current.artist,
        album: "Audius • UNIPLEX",
        artwork: [{ src: state.current.artwork, sizes: "480x480", type: "image/jpeg" }]
      });
    });
    navigator.mediaSession.setActionHandler("play", togglePlay);
    navigator.mediaSession.setActionHandler("pause", togglePlay);
    navigator.mediaSession.setActionHandler("nexttrack", nextTrack);
    navigator.mediaSession.setActionHandler("previoustrack", previousTrack);
  }

  // Initial page.
  load({ reset: true });
})();
