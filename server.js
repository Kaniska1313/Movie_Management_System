/**
 * Movie Management System - Backend Server
 * 
 * This file sets up an Express.js server that acts as a RESTful API for the frontend.
 * It serves static files (HTML, CSS, JS) from the 'public' folder and provides
 * endpoints to Create, Read, Update, and Delete (CRUD) movie records.
 */

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ==========================================
// Middleware Configuration
// ==========================================

// Parse incoming JSON requests and put the parsed data in req.body
app.use(express.json());

// Parse incoming URL-encoded form data
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));


// ==========================================
// OMDB API Integration
// ==========================================
const OMDB_API_KEY = 'thewdb'; // Public test key for OMDB

/**
 * Automatically fetches the official movie poster from OMDb based on
 * title, actor, year, and director to ensure the most accurate match.
 */
async function fetchOMDBPoster(title, actor, year, director) {
    if (!title) return null;
    try {
        // Step 1: Search OMDB by title to get a list of potential matches
        const searchUrl = `http://www.omdbapi.com/?apikey=${OMDB_API_KEY}&s=${encodeURIComponent(title)}`;
        const searchRes = await fetch(searchUrl);
        const searchData = await searchRes.json();

        if (searchData.Response === 'True' && searchData.Search && searchData.Search.length > 0) {
            // Iterate over the top 5 results to find the best match
            const limit = Math.min(searchData.Search.length, 5);
            for (let i = 0; i < limit; i++) {
                const movie = searchData.Search[i];
                // Fetch full details for the specific movie ID to get actors and directors
                const detailUrl = `http://www.omdbapi.com/?apikey=${OMDB_API_KEY}&i=${movie.imdbID}`;
                const detailRes = await fetch(detailUrl);
                const detailData = await detailRes.json();
                
                if (detailData.Response === 'True') {
                    const mActors = (detailData.Actors || '').toLowerCase();
                    const mDirector = (detailData.Director || '').toLowerCase();
                    const mYear = (detailData.Year || '');
                    
                    const pActor = (actor || '').toLowerCase();
                    const pDirector = (director || '').toLowerCase();
                    const pYear = (year || '').toString();

                    let matchScore = 0;
                    if (pActor && mActors.includes(pActor)) matchScore++;
                    if (pDirector && mDirector.includes(pDirector)) matchScore++;
                    if (pYear && mYear.includes(pYear)) matchScore++;
                    
                    // If we have at least one specific match (Actor/Director/Year), we found our movie!
                    if (matchScore > 0) {
                        if (detailData.Poster && detailData.Poster !== 'N/A') {
                            return detailData.Poster;
                        }
                    }
                }
            }
        }
        
        // Step 2: Fallback. If no specific actor/director match is found, just grab the most popular exact title match
        const tUrl = `http://www.omdbapi.com/?apikey=${OMDB_API_KEY}&t=${encodeURIComponent(title)}`;
        const tRes = await fetch(tUrl);
        const tData = await tRes.json();
        if (tData.Response === 'True' && tData.Poster && tData.Poster !== 'N/A') {
            return tData.Poster;
        }
        
        return null;
    } catch (err) {
        console.error('OMDB fetch error:', err);
        return null;
    }
}


// ==========================================
// In-Memory Database
// ==========================================
// A temporary array to store movie objects until a real database is integrated.
let movies = [
    {
        id: '1718200000001',
        title: 'Inception',
        genre: 'Sci-Fi',
        releaseYear: 2010,
        rating: 8.8,
        director: 'Christopher Nolan',
        actor: 'Leonardo DiCaprio',
        description: 'A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.',
        posterUrl: 'https://m.media-amazon.com/images/M/MV5BMjAxMzY3NjcxNF5BMl5BanBnXkFtZTcwNTI5OTM0Mw@@._V1_SX300.jpg'
    },
    {
        id: '1718200000002',
        title: 'The Dark Knight',
        genre: 'Action',
        releaseYear: 2008,
        rating: 9.0,
        director: 'Christopher Nolan',
        actor: 'Christian Bale',
        description: 'When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.',
        posterUrl: 'https://m.media-amazon.com/images/M/MV5BMTMxNTMwODM0NF5BMl5BanBnXkFtZTcwODAyMTk2Mw@@._V1_SX300.jpg'
    }
];

// ==========================================
// HTML Route
// ==========================================

// Basic GET route to serve the main frontend dashboard
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


// ==========================================
// REST API Endpoints
// ==========================================

/**
 * GET /api/movies
 * Retrieves the complete list of movies from the in-memory array.
 */
app.get('/api/movies', (req, res) => {
    res.json({ success: true, count: movies.length, data: movies });
});

/**
 * GET /api/movies/:id
 * Retrieves a single movie by its unique identifier.
 */
app.get('/api/movies/:id', (req, res) => {
    const movie = movies.find(m => m.id === req.params.id);
    if (!movie) {
        return res.status(404).json({ success: false, message: 'Movie not found' });
    }
    res.json({ success: true, data: movie });
});

/**
 * POST /api/movies
 * Creates a new movie object and adds it to the in-memory array.
 * Uses OMDB API to automatically fetch the poster based on title and actor.
 */
app.post('/api/movies', async (req, res) => {
    const { title, genre, releaseYear, rating, director, actor, description } = req.body;
    
    // Automatically fetch real poster
    const posterUrl = await fetchOMDBPoster(title, actor, releaseYear, director);
    
    // Create new movie object
    const newMovie = {
        id: Date.now().toString(),
        title: title || 'Untitled',
        genre: genre || 'Unknown',
        releaseYear: parseInt(releaseYear) || null,
        rating: parseFloat(rating) || null,
        director: director || 'Unknown',
        actor: actor || 'Unknown',
        description: description || '',
        posterUrl: posterUrl // Can be null if not found, handled by frontend
    };
    
    movies.push(newMovie);
    res.status(201).json({ success: true, message: 'Movie added successfully', data: newMovie });
});

/**
 * PUT /api/movies/:id
 * Updates an existing movie's properties based on the provided ID.
 */
app.put('/api/movies/:id', async (req, res) => {
    const movieIndex = movies.findIndex(m => m.id === req.params.id);
    
    if (movieIndex === -1) {
        return res.status(404).json({ success: false, message: 'Movie not found' });
    }
    
    const { title, genre, releaseYear, rating, director, actor, description } = req.body;
    
    // Check if we need to fetch a new poster (e.g. title or actor changed)
    const oldMovie = movies[movieIndex];
    let newPosterUrl = oldMovie.posterUrl;
    
    if (title !== oldMovie.title || actor !== oldMovie.actor || releaseYear !== oldMovie.releaseYear) {
        newPosterUrl = await fetchOMDBPoster(title, actor, releaseYear, director);
    }
    
    // Merge existing movie data with new incoming data
    movies[movieIndex] = {
        ...oldMovie,
        title: title !== undefined ? title : oldMovie.title,
        genre: genre !== undefined ? genre : oldMovie.genre,
        releaseYear: releaseYear !== undefined ? parseInt(releaseYear) : oldMovie.releaseYear,
        rating: rating !== undefined ? parseFloat(rating) : oldMovie.rating,
        director: director !== undefined ? director : oldMovie.director,
        actor: actor !== undefined ? actor : oldMovie.actor,
        description: description !== undefined ? description : oldMovie.description,
        posterUrl: newPosterUrl || oldMovie.posterUrl
    };
    
    res.json({ success: true, message: 'Movie updated successfully', data: movies[movieIndex] });
});

/**
 * DELETE /api/movies/:id
 * Removes a specific movie from the in-memory array based on the provided ID.
 */
app.delete('/api/movies/:id', (req, res) => {
    const movieIndex = movies.findIndex(m => m.id === req.params.id);
    
    if (movieIndex === -1) {
        return res.status(404).json({ success: false, message: 'Movie not found' });
    }
    
    // Remove the movie from the array
    const deletedMovie = movies.splice(movieIndex, 1)[0];
    res.json({ success: true, message: 'Movie deleted successfully', data: deletedMovie });
});

// ==========================================
// Start Server
// ==========================================
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
