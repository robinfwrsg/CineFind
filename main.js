// API Configuration
   const API_KEY = 'dda93467460f30c868fbb4400c1049e4';
   const BASE_URL = 'https://api.themoviedb.org/3';
   const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';

   // Global Variables
   let currentUser = null;
   let genres = [];
   let selectedGenres = [];
   let currentMovies = [];
   let isGenresLoaded = false;

   // DOM Elements
   const mainApp = document.getElementById('mainApp');
   const loadingOverlay = document.getElementById('loadingOverlay');
   const searchButton = document.getElementById('searchMovies');

   // Initialize App
   document.addEventListener('DOMContentLoaded', function() {
       initializeApp();
       setupEventListeners();
   });

   function initializeApp() {
       const savedUser = localStorage.getItem('currentUser');
       const users = JSON.parse(localStorage.getItem('users') || '{}');
       if (savedUser && users[savedUser]) {
           currentUser = savedUser;
           mainApp.style.display = 'block';
           searchButton.disabled = true;
           loadGenres();
           loadUserPreferences();
       } else {
           localStorage.removeItem('currentUser');
           window.location.href = 'auth.html';
       }
   }

   function setupEventListeners() {
       document.getElementById('navToggle').addEventListener('click', toggleMobileMenu);
       document.querySelectorAll('.nav-link[data-section]').forEach(link => {
           link.addEventListener('click', (e) => {
               e.preventDefault();
               showSection(e.target.getAttribute('data-section'));
           });
       });
       document.getElementById('logoutBtn').addEventListener('click', handleLogout);
       document.getElementById('searchMovies').addEventListener('click', searchMovies);
       document.getElementById('descriptionSearch').addEventListener('keypress', (e) => {
           if (e.key === 'Enter') {
               searchMovies();
           }
       });
       document.querySelector('.empty-state .search-btn').addEventListener('click', () => {
           showSection('home');
       });
   }

   function handleLogout() {
       localStorage.removeItem('currentUser');
       currentUser = null;
       selectedGenres = [];
       currentMovies = [];
       isGenresLoaded = false;
       searchButton.disabled = true;
       window.location.href = 'auth.html';
       showToast('Logged out successfully', 'success');
   }

   function showSection(sectionName) {
       document.querySelectorAll('.section').forEach(section => {
           section.style.display = 'none';
       });

       document.querySelectorAll('.nav-link').forEach(link => {
           link.classList.remove('active');
       });

       const targetSection = document.getElementById(sectionName + 'Section');
       if (targetSection) {
           targetSection.style.display = 'block';
       }

       const currentNavLink = document.querySelector(`.nav-link[data-section="${sectionName}"]`);
       if (currentNavLink) {
           currentNavLink.classList.add('active');
       }

       if (sectionName === 'watchlist') {
           loadWatchlist();
       } else if (sectionName === 'home') {
           loadRecommendations();
       }

       closeMobileMenu();
   }

   function toggleMobileMenu() {
       const navMenu = document.getElementById('navMenu');
       const navToggle = document.getElementById('navToggle');
       navMenu.classList.toggle('active');
       navToggle.classList.toggle('active');
   }

   function closeMobileMenu() {
       const navMenu = document.getElementById('navMenu');
       const navToggle = document.getElementById('navToggle');
       navMenu.classList.remove('active');
       navToggle.classList.remove('active');
   }

   async function loadGenres() {
       showLoading();
       try {
           const response = await fetch(`${BASE_URL}/genre/movie/list?api_key=${API_KEY}`);
           const data = await response.json();
           genres = data.genres || [];
           console.log('Genres loaded:', genres);
           isGenresLoaded = true;
           searchButton.disabled = false;
           renderGenres();
       } catch (error) {
           console.error('Error loading genres:', error);
           showToast('Failed to load genres', 'error');
           isGenresLoaded = false;
           searchButton.disabled = true;
       } finally {
           hideLoading();
       }
   }

   async function searchMovies() {
       console.log('searchMovies called. Genres loaded:', isGenresLoaded, 'Genres:', genres, 'Selected Genres:', selectedGenres);
       
       if (!isGenresLoaded) {
           showToast('Please wait, genres are still loading', 'error');
           return;
       }

       if (selectedGenres.length === 0 && !document.getElementById('descriptionSearch').value.trim()) {
           showToast('Please select at least one genre or enter a description', 'error');
           return;
       }

       showLoading();
       try {
           let movies = [];
           const description = document.getElementById('descriptionSearch').value.trim();

           if (description) {
               console.log('Searching for:', description);
               const searchUrl = `${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(description)}&page=1`;
               console.log('Search URL:', searchUrl);
               const searchResponse = await fetch(searchUrl);
               const searchData = await searchResponse.json();
               console.log('Search API response:', searchData);

               if (searchData.results && searchData.results.length > 0) {
                   console.log(`Found ${searchData.results.length} movies from search`);
                   movies = searchData.results;
                   if (selectedGenres.length > 0) {
                       const originalCount = movies.length;
                       movies = movies.filter(movie => 
                           movie.genre_ids && movie.genre_ids.some(genreId => selectedGenres.includes(genreId))
                       );
                       console.log(`Filtered by genres: ${originalCount} -> ${movies.length} movies`);
                       if (movies.length < 3) {
                           console.log('Too few results after genre filtering, using all search results');
                           movies = searchData.results;
                       }
                   }
                   if (movies.length < 15 && searchData.total_pages > 1) {
                       try {
                           const page2Response = await fetch(`${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(description)}&page=2`);
                           const page2Data = await page2Response.json();
                           if (page2Data.results && page2Data.results.length > 0) {
                               movies = [...movies, ...page2Data.results];
                               console.log(`Added page 2 results, total: ${movies.length}`);
                           }
                       } catch (error) {
                           console.log('Could not fetch page 2:', error);
                       }
                   }
               } else {
                   console.log('No results from search API');
                   showToast(`No movies found for "${description}". Try different keywords.`, 'error');
                   currentMovies = [];
                   renderMovies(currentMovies, 'moviesGrid');
                   return;
               }
           } else {
               const genreString = selectedGenres.join(',');
               const discoverUrl = `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=${genreString}&sort_by=popularity.desc&page=1`;
               console.log('Discover URL:', discoverUrl);
               const response = await fetch(discoverUrl);
               const data = await response.json();
               movies = data.results || [];
               console.log(`Found ${movies.length} movies from discover`);
           }

           const processedMovies = movies
               .filter((movie, index, self) => 
                   index === self.findIndex(m => m.id === movie.id) && 
                   movie.title && 
                   movie.id
               )
               .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));

           currentMovies = processedMovies.slice(0, 24);
           console.log(`Final movie count: ${currentMovies.length}`);

           if (currentMovies.length === 0) {
               showToast('No movies found matching your criteria. Try different keywords.', 'error');
           } else {
               showToast(`Found ${currentMovies.length} movies!`, 'success');
           }
           
           renderMovies(currentMovies, 'moviesGrid');
           saveUserPreferences();
           document.getElementById('movieResults').scrollIntoView({ behavior: 'smooth' });
       } catch (error) {
           console.error('Error searching movies:', error);
           showToast('Failed to search movies. Please check your connection.', 'error');
           currentMovies = [];
           renderMovies(currentMovies, 'moviesGrid');
       } finally {
           hideLoading();
       }
   }

   async function loadRecommendations() {
       const userData = getUserData();
       if (!userData.watchlist || userData.watchlist.length === 0) {
           document.getElementById('recommendationsSection').style.display = 'none';
           return;
       }

       document.getElementById('recommendationsSection').style.display = 'block';
       
       try {
           const watchlistGenres = {};
           userData.watchlist.forEach(movie => {
               if (movie.genre_ids) {
                   movie.genre_ids.forEach(genreId => {
                       watchlistGenres[genreId] = (watchlistGenres[genreId] || 0) + 1;
                   });
               }
           });

           const topGenres = Object.entries(watchlistGenres)
               .sort(([,a], [,b]) => b - a)
               .slice(0, 3)
               .map(([genreId]) => parseInt(genreId));

           if (topGenres.length === 0) return;

           const genreString = topGenres.join(',');
           const response = await fetch(`${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=${genreString}&sort_by=vote_average.desc&vote_count.gte=100`);
           const data = await response.json();
           
           const watchlistIds = userData.watchlist.map(movie => movie.id);
           const recommendations = (data.results || [])
               .filter(movie => !watchlistIds.includes(movie.id))
               .slice(0, 12);

           renderMovies(recommendations, 'recommendationsGrid');
       } catch (error) {
           console.error('Error loading recommendations:', error);
       }
   }

   function renderGenres() {
       const genresGrid = document.getElementById('genresGrid');
       genresGrid.innerHTML = '';

       genres.forEach(genre => {
           const genreItem = document.createElement('div');
           genreItem.className = 'genre-item';
           genreItem.innerHTML = `
               <div class="genre-checkbox"></div>
               <span>${genre.name}</span>
           `;

           genreItem.addEventListener('click', () => toggleGenre(genre.id, genreItem));
           genresGrid.appendChild(genreItem);
       });

       selectedGenres.forEach(genreId => {
           const genreElements = document.querySelectorAll('.genre-item');
           genreElements.forEach(element => {
               const genreName = element.querySelector('span').textContent;
               const genre = genres.find(g => g.name === genreName);
               if (genre && genre.id === genreId) {
                   element.classList.add('selected');
               }
           });
       });
   }

   function toggleGenre(genreId, element) {
       const index = selectedGenres.indexOf(genreId);
       if (index > -1) {
           selectedGenres.splice(index, 1);
           element.classList.remove('selected');
       } else {
           selectedGenres.push(genreId);
           element.classList.add('selected');
       }
   }

   function renderMovies(movies, containerId) {
       const container = document.getElementById(containerId);
       container.innerHTML = '';

       if (containerId === 'moviesGrid') {
           const movieResultsSection = document.getElementById('movieResults');
           movieResultsSection.classList.add('active');
           
           if (movies.length === 0) {
               container.innerHTML = `
                   <div class="no-results">
                       <h3>No movies found</h3>
                       <p>Try adjusting your search criteria or selecting different genres</p>
                   </div>
               `;
               return;
           }
       }

       movies.forEach(movie => {
           const movieCard = document.createElement('div');
           movieCard.className = 'movie-card';
           
           const userData = getUserData();
           const isInWatchlist = userData.watchlist.some(item => item.id === movie.id);
           const buttonText = isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist';
           const buttonClass = isInWatchlist ? 'remove-btn' : 'watchlist-btn';

           const posterUrl = movie.poster_path 
               ? IMAGE_BASE_URL + movie.poster_path 
               : 'https://via.placeholder.com/500x750/6e6e6e/ffffff?text=' + encodeURIComponent(movie.title || 'No Image');

           const releaseYear = movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A';
           const rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A';
           const movieTitle = movie.title || 'Untitled';

           movieCard.innerHTML = `
               <img src="${posterUrl}" 
                    alt="${movieTitle}" 
                    class="movie-poster" 
                    loading="lazy"
                    onerror="this.src='https://via.placeholder.com/500x750/6e6e6e/ffffff?text=No+Image'">
               <div class="movie-info">
                   <h4 class="movie-title">${movieTitle}</h4>
                   <div class="movie-details">
                       <span class="movie-date">${releaseYear}</span>
                       <span class="movie-rating">⭐ ${rating}</span>
                   </div>
                   <button class="watchlist-btn ${buttonClass}" onclick="toggleWatchlist(${movie.id}, '${movieTitle.replace(/'/g, "\\'")}', '${movie.poster_path || ''}', '${movie.release_date || ''}', ${movie.vote_average || 0}, '[${(movie.genre_ids || []).join(',')}]')">
                       ${buttonText}
                   </button>
               </div>
           `;

           container.appendChild(movieCard);
       });
   }

   function loadWatchlist() {
       const userData = getUserData();
       const watchlistGrid = document.getElementById('watchlistGrid');
       const emptyState = document.getElementById('emptyWatchlist');

       if (!userData.watchlist || userData.watchlist.length === 0) {
           watchlistGrid.style.display = 'none';
           emptyState.style.display = 'block';
           return;
       }

       watchlistGrid.style.display = 'grid';
       emptyState.style.display = 'none';
       renderMovies(userData.watchlist, 'watchlistGrid');
   }

   function toggleWatchlist(id, title, poster_path, release_date, vote_average, genre_ids) {
       const userData = getUserData();
       const existingIndex = userData.watchlist.findIndex(item => item.id === id);

       if (existingIndex > -1) {
           userData.watchlist.splice(existingIndex, 1);
           showToast('Removed from watchlist', 'success');
       } else {
           const movie = {
               id: id,
               title: title,
               poster_path: poster_path,
               release_date: release_date,
               vote_average: vote_average,
               genre_ids: JSON.parse(genre_ids)
           };
           userData.watchlist.push(movie);
           showToast('Added to watchlist', 'success');
       }

       saveUserData(userData);
       
       if (document.getElementById('watchlistSection').style.display !== 'none') {
           loadWatchlist();
       } else {
           if (currentMovies.length > 0) {
               renderMovies(currentMovies, 'moviesGrid');
           }
           loadRecommendations();
       }
   }

   function getUserData() {
       const users = JSON.parse(localStorage.getItem('users') || '{}');
       return users[currentUser] || { watchlist: [], preferences: { selectedGenres: [], lastSearch: '' } };
   }

   function saveUserData(userData) {
       const users = JSON.parse(localStorage.getItem('users') || '{}');
       users[currentUser] = userData;
       localStorage.setItem('users', JSON.stringify(users));
   }

   function saveUserPreferences() {
       const userData = getUserData();
       userData.preferences.selectedGenres = selectedGenres.filter(id => genres.some(genre => genre.id === id));
       userData.preferences.lastSearch = document.getElementById('descriptionSearch').value.trim();
       saveUserData(userData);
   }

   function loadUserPreferences() {
       const userData = getUserData();
       if (userData.preferences) {
           selectedGenres = userData.preferences.selectedGenres.filter(id => genres.some(genre => genre.id === id)) || [];
           document.getElementById('descriptionSearch').value = userData.preferences.lastSearch || '';
           
           if (isGenresLoaded) {
               selectedGenres.forEach(genreId => {
                   const genreElements = document.querySelectorAll('.genre-item');
                   genreElements.forEach(element => {
                       const genreName = element.querySelector('span').textContent;
                       const genre = genres.find(g => g.name === genreName);
                       if (genre && genre.id === genreId) {
                           element.classList.add('selected');
                       }
                   });
               });
           }
       }
   }

   function showLoading() {
       loadingOverlay.style.display = 'flex';
   }

   function hideLoading() {
       loadingOverlay.style.display = 'none';
   }

   function showToast(message, type = 'info') {
       const toastContainer = document.getElementById('toastContainer');
       const toast = document.createElement('div');
       toast.className = `toast ${type}`;
       toast.textContent = message;
       
       toastContainer.appendChild(toast);
       
       setTimeout(() => {
           toast.style.animation = 'slideOut 0.3s ease forwards';
           setTimeout(() => {
               if (toast.parentNode) {
                   toast.parentNode.removeChild(toast);
               }
           }, 300);
       }, 3000);
   }

   const style = document.createElement('style');
   style.textContent = `
       @keyframes slideOut {
           to {
               transform: translateX(400px);
               opacity: 0;
           }
       }
   `;
   document.head.appendChild(style);