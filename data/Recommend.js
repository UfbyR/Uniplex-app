function getSmartRecommendations(currentMovie, count = 6) {
  // Separate arrays
  const matches = [];
  const others = [];

  recommendedMovies.forEach(movie => {
    if (movie.id === currentMovie.id) return; // skip current movie

    // Check for genre or cast matches
    const genreMatch = movie.genres.some(genre => currentMovie.genres.includes(genre));
    const castMatch = movie.cast.some(c => currentMovie.cast.map(cc => cc.name).includes(c.name));

    if (genreMatch || castMatch) {
      matches.push(movie);
    } else {
      others.push(movie);
    }
  });

  // Shuffle function
  const shuffleArray = arr => arr.sort(() => 0.5 - Math.random());

  // Shuffle matches first
  const shuffledMatches = shuffleArray(matches);
  const shuffledOthers = shuffleArray(others);

  // Combine, prioritizing matches
  const finalRecs = [...shuffledMatches, ...shuffledOthers].slice(0, count);

  return finalRecs;
}

// --- Render Recommendations ---
let recHTML = '';

if (movie.recommended && movie.recommended.length > 0) {
  // Use predefined recommended list if exists
  recHTML = movie.recommended.map(rec => `
    <a href="movie.html?id=${rec.id}" class="recommend">
      <img src="${rec.img}" alt="${rec.title}">
      <p>${rec.title}</p>
    </a>
  `).join('');
} else {
  // Use smart recommendations based on genre/cast
  const smartRecs = getSmartRecommendations(movie, 6);
  recHTML = smartRecs.map(rec => `
    <a href="movie.html?id=${rec.id}" class="recommend">
      <img src="${rec.thumbnail}" alt="${rec.title}">
      <p>${rec.title}</p>
    </a>
  `).join('');
}

document.getElementById("recommended").innerHTML = recHTML;