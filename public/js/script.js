/**
 * Frontend Logic for Movie Management System
 * 
 * Handles all client-side interactions, API communication (via fetch),
 * dynamic DOM rendering, search/filtering, and validation.
 */

// Global state to track which movie is currently being edited
let editingMovieId = null;
// Global state to cache fetched movies for client-side search/filtering
let currentMovies = [];

document.addEventListener('DOMContentLoaded', () => {
    // -----------------------------------------
    // Event Listeners Setup
    // -----------------------------------------
    
    // Bind form submission to our custom CRUD handler
    const movieForm = document.getElementById('movieForm');
    if (movieForm) {
        movieForm.addEventListener('submit', async (e) => {
            e.preventDefault(); // Prevent page reload
            await addOrUpdateMovie();
        });
    }

    // Bind the cancel edit button
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', cancelEdit);
    }
    
    // Bind real-time search filtering on text input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', filterAndDisplayMovies);
    }
    
    // Bind genre filtering on dropdown change
    const filterGenre = document.getElementById('filterGenre');
    if (filterGenre) {
        filterGenre.addEventListener('change', filterAndDisplayMovies);
    }

    // Initial load: Fetch and render movies from the backend
    fetchMovies();
});

/**
 * Validates the movie form data before sending it to the API.
 * Ensures required fields are present and correctly formatted.
 * @param {Object} movieData - The movie details to validate
 * @returns {String|null} Error message if invalid, null if valid
 */
function validateMovieForm(movieData) {
    if (!movieData.title.trim()) return "Movie Title is required.";
    if (!movieData.genre || movieData.genre === 'Select Genre') return "Please select a Genre.";
    if (!movieData.releaseYear) return "Release Year is required.";
    
    const year = parseInt(movieData.releaseYear);
    const currentYear = new Date().getFullYear();
    // Validate reasonable year bounds
    if (isNaN(year) || year < 1888 || year > currentYear + 5) {
        return "Please enter a valid Release Year.";
    }
    
    if (!movieData.rating && movieData.rating !== 0 && movieData.rating !== '0') return "Rating is required.";
    const rating = parseFloat(movieData.rating);
    // Validate rating is 0-10
    if (isNaN(rating) || rating < 0 || rating > 10) {
        return "Rating must be a number between 0 and 10.";
    }
    
    if (!movieData.director.trim()) return "Director name is required.";
    if (!movieData.actor.trim()) return "Actor name is required.";
    if (!movieData.description.trim()) return "Description is required.";
    
    return null; // Passes all validation
}

/**
 * Handles both Creating (POST) and Updating (PUT) movies.
 * Collects form data, validates it, hits the REST API, and refreshes the UI.
 */
async function addOrUpdateMovie() {
    // 1. Collect data from DOM
    const movieTitle = document.getElementById('movieTitle').value;
    const genre = document.getElementById('genre').value;
    const releaseYear = document.getElementById('releaseYear').value;
    const rating = document.getElementById('rating').value;
    const director = document.getElementById('director').value;
    const actor = document.getElementById('actor').value;
    const description = document.getElementById('description').value;
    
    const movieData = {
        title: movieTitle,
        genre: genre !== 'Select Genre' ? genre : '',
        releaseYear: releaseYear,
        rating: rating,
        director: director,
        actor: actor,
        description: description
    };
    
    // 2. Client-side validation
    const validationError = validateMovieForm(movieData);
    if (validationError) {
        showFormMessage(validationError, 'warning');
        return; // Stop execution if validation fails
    }
    
    const submitBtn = document.getElementById('submitMovieBtn');
    const originalBtnText = submitBtn.innerHTML;
    
    try {
        // Show loading state on the submit button
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>' + (editingMovieId ? 'Updating...' : 'Saving...');
        submitBtn.disabled = true;
        
        // 3. Determine endpoint and HTTP method based on edit state
        const url = editingMovieId ? `/api/movies/${editingMovieId}` : '/api/movies';
        const method = editingMovieId ? 'PUT' : 'POST';
        
        // 4. Send API Request
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json' // Crucial for Express to parse req.body
            },
            body: JSON.stringify(movieData)
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            // Success! Show message and reset form
            showFormMessage(editingMovieId ? 'Movie updated successfully!' : 'Movie added successfully!', 'success');
            
            if (editingMovieId) {
                cancelEdit(); // Exits edit mode cleanly
            } else {
                document.getElementById('movieForm').reset();
            }
            
            // 5. Refresh the dashboard seamlessly
            fetchMovies();
        } else {
            throw new Error(result.message || (editingMovieId ? 'Failed to update movie' : 'Failed to add movie'));
        }
    } catch (error) {
        console.error('Error saving movie:', error);
        showFormMessage(`Error: ${error.message}`, 'danger');
    } finally {
        // Restore button interactivity
        submitBtn.innerHTML = originalBtnText;
        submitBtn.disabled = false;
    }
}

/**
 * Utility to inject a dismissible Bootstrap alert above the form.
 * @param {String} message - The text to display
 * @param {String} type - Bootstrap context color (success, danger, warning)
 */
function showFormMessage(message, type) {
    const existingAlert = document.getElementById('formAlert');
    if (existingAlert) {
        existingAlert.remove();
    }
    
    const alertHtml = `
        <div id="formAlert" class="alert alert-${type} alert-dismissible fade show mb-4" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
    
    const form = document.getElementById('movieForm');
    form.insertAdjacentHTML('beforebegin', alertHtml);
    
    // Auto-dismiss success messages after 4 seconds
    if (type === 'success') {
        setTimeout(() => {
            const alertElement = document.getElementById('formAlert');
            if (alertElement) {
                if (typeof bootstrap !== 'undefined') {
                    const bsAlert = new bootstrap.Alert(alertElement);
                    bsAlert.close();
                } else {
                    alertElement.remove();
                }
            }
        }, 4000);
    }
}

/**
 * Fetches all movies from the backend REST API.
 * Uses a GET request to /api/movies.
 */
async function fetchMovies() {
    const movieListContainer = document.getElementById('movieList');
    
    // Show a loading shimmer in the grid area
    movieListContainer.innerHTML = `
        <div class="col-xl-3 col-lg-4 col-md-6 mb-4">
            <div class="shimmer w-100"></div>
        </div>
        <div class="col-xl-3 col-lg-4 col-md-6 mb-4">
            <div class="shimmer w-100"></div>
        </div>
        <div class="col-xl-3 col-lg-4 col-md-6 mb-4">
            <div class="shimmer w-100"></div>
        </div>
        <div class="col-xl-3 col-lg-4 col-md-6 mb-4">
            <div class="shimmer w-100"></div>
        </div>
    `;

    try {
        const response = await fetch('/api/movies');
        
        if (!response.ok) {
            throw new Error(`API returned status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            // Cache data globally for client-side filtering
            currentMovies = result.data;
            // Render the data
            filterAndDisplayMovies();
        } else {
            throw new Error(result.message || 'Failed to fetch movies');
        }
    } catch (error) {
        console.error('Error fetching movies:', error);
        movieListContainer.innerHTML = `
            <div class="col-12 mt-3">
                <div class="alert alert-danger" role="alert">
                    <i class="bi bi-exclamation-triangle-fill me-2"></i> Error loading cinematic universe: ${error.message}. Ensure backend is running!
                </div>
            </div>
        `;
    }
}

/**
 * Filters the globally cached movie array based on search input and genre dropdown.
 * Defers to displayMovies() for actual rendering.
 */
function filterAndDisplayMovies() {
    const searchTerm = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
    const selectedGenre = document.getElementById('filterGenre')?.value || 'All';
    
    let filtered = currentMovies;
    
    // Apply search constraint
    if (searchTerm) {
        filtered = filtered.filter(movie => 
            (movie.title && movie.title.toLowerCase().includes(searchTerm)) || 
            (movie.director && movie.director.toLowerCase().includes(searchTerm)) ||
            (movie.genre && movie.genre.toLowerCase().includes(searchTerm))
        );
    }
    
    // Apply dropdown constraint
    if (selectedGenre && selectedGenre !== 'All') {
        filtered = filtered.filter(movie => movie.genre === selectedGenre);
    }
    
    // Hand off to rendering function
    displayMovies(filtered);
}

/**
 * Dynamically builds HTML cards for an array of movie objects.
 * Employs the new Cinematic Poster styling.
 * @param {Array} movies - List of movie objects to render
 */
function displayMovies(movies) {
    const movieListContainer = document.getElementById('movieList');
    const movieCountIndicator = document.getElementById('movieCount');
    
    movieListContainer.innerHTML = '';
    
    if (movieCountIndicator) {
        movieCountIndicator.innerHTML = `${movies.length} Title${movies.length !== 1 ? 's' : ''}`;
    }

    // Handle Empty State
    if (!movies || movies.length === 0) {
        movieListContainer.innerHTML = `
            <div class="col-12 text-center py-5 mt-4">
                <i class="bi bi-camera-reels text-muted" style="font-size: 4rem; opacity: 0.5;"></i>
                <h4 class="mt-4 text-white">No signals detected</h4>
                <p class="text-secondary">Try adjusting your scanner frequencies (search/filter), or upload a new record.</p>
            </div>
        `;
        return;
    }

    // Build the grid
    movies.forEach((movie, index) => {
        // Clean formatting for null/undefined fields
        const rating = movie.rating !== null ? Number(movie.rating).toFixed(1) : 'N/A';
        const year = movie.releaseYear || 'N/A';
        
        // Staggered entrance animation
        const delay = (index * 0.05).toFixed(2); 
        
        // Use official poster or fallback gradient (no more random picsum images)
        const posterBg = movie.posterUrl && movie.posterUrl !== 'N/A' ? `url('${movie.posterUrl}')` : `linear-gradient(135deg, #2e0854, #0f172a)`;
        
        const cardHTML = `
            <div class="col-xl-3 col-lg-4 col-md-6 fade-in-up" style="animation-delay: ${delay}s;">
                <div class="movie-poster-card glass-panel">
                    <div class="poster-image" style="background-image: ${posterBg}"></div>
                    <div class="poster-overlay">
                        <div class="overlay-content">
                            <h5 class="movie-title text-truncate" title="${movie.title}">${movie.title}</h5>
                            <div class="movie-meta">
                                <span class="badge glow-badge">${movie.genre || 'Unknown'}</span>
                                <span class="badge glow-badge"><i class="bi bi-star-fill text-warning me-1"></i>${rating}</span>
                                <span class="badge glow-badge">${year}</span>
                            </div>
                            <p class="movie-desc description-clamp">${movie.description || 'No description available.'}</p>
                            <div class="movie-director"><i class="bi bi-camera-reels me-2"></i>${movie.director}</div>
                        </div>
                        <div class="overlay-actions w-100">
                            <button type="button" class="btn btn-glow-edit flex-fill" onclick="editMovie('${movie.id}')" title="Edit Data">
                                <i class="bi bi-pencil me-1"></i> Edit
                            </button>
                            <button type="button" class="btn btn-glow-danger flex-fill" onclick="deleteMovie('${movie.id}')" title="Purge Record">
                                <i class="bi bi-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        movieListContainer.insertAdjacentHTML('beforeend', cardHTML);
    });
}

/**
 * Triggers Edit mode. Locates the movie, populates the form, and updates UI styling.
 * @param {String} id - The unique ID of the movie being edited.
 */
function editMovie(id) {
    const movie = currentMovies.find(m => m.id === id);
    if (!movie) return;
    
    editingMovieId = id;
    
    // Pre-fill form fields
    document.getElementById('movieTitle').value = movie.title || '';
    
    const genreSelect = document.getElementById('genre');
    if (Array.from(genreSelect.options).some(opt => opt.value === movie.genre)) {
        genreSelect.value = movie.genre;
    } else {
        genreSelect.selectedIndex = 0;
    }
    
    document.getElementById('releaseYear').value = movie.releaseYear || '';
    document.getElementById('rating').value = movie.rating || '';
    document.getElementById('director').value = movie.director || '';
    document.getElementById('actor').value = movie.actor || '';
    document.getElementById('description').value = movie.description || '';
    
    // Update Button Appearance to emphasize 'Update'
    const submitBtn = document.getElementById('submitMovieBtn');
    submitBtn.innerHTML = '<i class="bi bi-arrow-up-circle me-2"></i>Update Movie';
    submitBtn.classList.remove('btn-glow-primary');
    submitBtn.classList.add('btn-glow-success');
    
    // Reveal Cancel button
    document.getElementById('cancelEditBtn').classList.remove('d-none');
    
    // Auto-scroll up to the form
    document.getElementById('movieForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Aborts edit mode, clearing the form and restoring default Create behavior.
 */
function cancelEdit() {
    editingMovieId = null;
    document.getElementById('movieForm').reset();
    
    const submitBtn = document.getElementById('submitMovieBtn');
    submitBtn.innerHTML = '<i class="bi bi-plus-circle me-2"></i>Save Movie';
    submitBtn.classList.remove('btn-glow-success');
    submitBtn.classList.add('btn-glow-primary');
    
    document.getElementById('cancelEditBtn').classList.add('d-none');
}

/**
 * Deletes a movie from the backend via the DELETE REST API.
 * @param {String} id - Unique ID of movie to delete
 */
async function deleteMovie(id) {
    const movie = currentMovies.find(m => m.id === id);
    if (!movie) return;
    
    // 1. Ask for confirmation
    const isConfirmed = confirm(`Are you sure you want to permanently delete "${movie.title}" from the database?`);
    if (!isConfirmed) return;
    
    const movieListContainer = document.getElementById('movieList');
    // Show a deleting spinner
    movieListContainer.innerHTML = `
        <div class="col-12 text-center py-5 mt-4">
            <div class="spinner-border text-danger" role="status" style="width: 3rem; height: 3rem;">
                <span class="visually-hidden">Purging...</span>
            </div>
            <h5 class="mt-3 text-danger fw-bold">Purging Data...</h5>
        </div>
    `;
    
    try {
        // 2. Hit the DELETE endpoint
        const response = await fetch(`/api/movies/${id}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            showFormMessage('Movie purged from databanks successfully.', 'success');
            
            // Safety measure: if they delete the movie they are currently editing
            if (editingMovieId === id) {
                cancelEdit();
            }
            
            // 3. Refresh dashboard
            fetchMovies();
        } else {
            throw new Error(result.message || 'Failed to delete movie');
        }
    } catch (error) {
        console.error('Error deleting movie:', error);
        showFormMessage(`Error: ${error.message}`, 'danger');
        fetchMovies(); // Reload UI to wipe out the spinner
    }
}
