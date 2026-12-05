# UH Sugar Land Student Center Web App

## Project structure

```text
project-folder/
├── frontend/   (index.html, FAQ.html, roombooking.html, reference.html, other pages, style.css, script.js)
├── backend/
│   └── app.js  (Express server)
├── package.json
└── README.md
```

## How to run (first-time setup)

In VS Code, open a terminal in the project root (the folder containing `frontend` and `backend`) and run:

```bash
npm install
node backend/app.js
```

Open http://localhost:8080 in a browser. Express serves the website and handles the room booking.

## Backend routes

| Method | Route | What it does |
| --- | --- | --- |
| GET | `/api/rooms` | Lists the 5 rooms and their capacities |
| GET | `/api/availability?room=game-room&date=YYYY-MM-DD` | Shows time slots already booked for that room and date |
| GET | `/api/bookings` | Lists all bookings made since the server started |
| POST | `/book` | Validates the form data, checks for time conflicts, then confirms or declines |

Bookings are stored in JavaScript object in memory, so they reset whenever the server restarts.
