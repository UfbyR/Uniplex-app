UNIPLEX - Dual Adult API Integration
====================================

Provider split
--------------
- JAV catalogue: apiJAV REST API
  https://server.apijav.com/wp-json/myvideo/v1
- Non-JAV AAV catalogue: AdultEmbed API v1
  https://adultembed.com/api/v1

Both APIs are called directly from the browser. No API key is configured in this project.
The pages use provider iframe/player URLs. They do not extract direct video stream URLs.

Connected pages
---------------
- index.html (Home): latest merged JAV and AAV cards
- search.html: local search plus remote provider search when at least 2 characters are typed
- history.html: existing history items route to the correct provider detail page
- jav.html: local JAV + apiJAV JAV in the same grid
- aav.html: local AAV + AdultEmbed non-JAV videos in the same grid
- favorite.html: existing favorites route to the correct provider detail page
- AVs.html: JAV detail, performers/cast and apiJAV player
- AAs.html: AAV detail, performers/cast and AdultEmbed player

Matching existing local items
------------------------------
- JAV: exact product/code or exact title match where available.
- AAV: exact normalized title match.
- If an existing local item's provider match is not in the first catalogue page, its detail page performs an on-demand exact lookup.
- A match fills missing metadata and player information but preserves the local item's ID, poster and existing populated metadata.
- Uncertain title matches are not applied automatically.

Loading and caching
-------------------
- First catalogue page: up to 100 items per provider.
- JAV and AAV pages request additional provider pages as the user scrolls.
- Search sends a query to both providers after the user enters at least 2 characters (debounced).
- API catalogue cache lifetime: 6 hours in localStorage.
- Exact local-item enrichment is cached separately in localStorage.
- No separate online section, Refresh button or Load More button is added.

Security and separation
-----------------------
- The existing javUnlocked === "true" gate remains in place.
- JAV cards use AVs.html; AAV cards use AAs.html.
- AdultEmbed items with clearly JAV/Japanese category or tag labels are excluded from AAV results.
- AAV detail recommendations remain AAV; JAV recommendations remain JAV.

Testing on Android
------------------
1. Extract the ZIP and open the project folder in Acode.
2. Start Simple HTTP Server for the project folder.
3. Open index.html and unlock the existing JAV/AAV section using the site's existing setting.
4. Check JAV, AAV, Search, Home, History and Favorites.
5. Open one API card and tap Watch Now to test its iframe player.
6. Then test the same folder in Soul Browser local-file mode.

Important testing note
----------------------
The API documentation advertises public GET access and CORS support, but live API requests
could not be tested from the build environment because outbound DNS/network access was unavailable.
Therefore the provider endpoints and field mappings are based on their published documentation;
actual connectivity and iframe playback must be confirmed in your Android browser.

If a provider request fails, existing local UNIPLEX content remains available. API items require
an internet connection and a working provider API/player.
