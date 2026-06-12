# Movie Management System

An advanced-level, full-stack Movie Management dashboard built with Node.js, Express, and Vanilla JavaScript. This application provides a modern, responsive UI for managing a collection of movies without requiring page reloads, communicating entirely via a REST API.

## Features

- **Dynamic Dashboard**: A beautiful, modern interface built with HTML5, CSS3, and Bootstrap 5.
- **RESTful API**: A fully functional Express backend implementing standard CRUD operations.
- **In-Memory Storage**: Temporary array-based storage for movies to demonstrate API functionality without database dependencies.
- **Real-Time Client**: Uses the `fetch()` API for seamless, asynchronous data updates.
- **Search & Filter**: Find movies instantly by Title, Director, or Genre.
- **Client-Side Validation**: Ensures all required fields are filled and formatted correctly before hitting the server.
- **Feedback States**: Includes loading spinners, user-friendly success/error notifications, and empty-state placeholders.

## Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+), Bootstrap 5, Bootstrap Icons
- **Backend**: Node.js, Express.js

## Folder Structure

```text
/
├── server.js             # Main Express server and REST API logic
├── package.json          # Node dependencies and project metadata
└── public/               # Static frontend files served by Express
    ├── index.html        # Main dashboard UI
    ├── style.css         # Custom UI polish and animations
    └── js/
        └── script.js     # Frontend logic, API communication, and dynamic rendering
```

## REST API Endpoints

| Method | Endpoint             | Description                                      | Payload Example |
|--------|----------------------|--------------------------------------------------|-----------------|
| GET    | `/api/movies`        | Fetch all movies                                 | N/A |
| GET    | `/api/movies/:id`    | Fetch a specific movie by its unique ID          | N/A |
| POST   | `/api/movies`        | Add a new movie                                  | `{ title: "...", genre: "..." }` |
| PUT    | `/api/movies/:id`    | Update an existing movie                         | `{ title: "...", genre: "..." }` |
| DELETE | `/api/movies/:id`    | Delete a specific movie by its unique ID         | N/A |

## How to Run Locally

1. **Prerequisites**: Ensure you have [Node.js](https://nodejs.org/) installed on your machine.
2. **Install Dependencies**: Open your terminal in the project directory and run:
   ```bash
   npm install
   ```
3. **Start the Server**: 
   ```bash
   node server.js
   ```
4. **View the App**: Open your browser and navigate to `http://localhost:3000`.
