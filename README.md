# UH Sugar Land Student Center Website

A website for the new Student Center on the University of Houston Sugar Land campus. Students can browse student organizations, events, dining and support resources, read the FAQ, and reserve a room through a booking form that is checked by a Node.js/Express backend.

Built by **Moriah Brown** for CIS 2336 (Fall 2026). Contact: msbrown7@cougarnet.uh.edu

## Table of Contents
- [Project Description](#project-description)
- [Features](#features)
- [Technologies](#technologies)
- [Project Structure](#project-structure)
- [How to Install and Run](#how-to-install-and-run)
- [How to Use the Site](#how-to-use-the-site)
- [Backend Documentation](#backend-documentation)
- [Frontend Documentation](#frontend-documentation)
- [Testing](#testing)
- [Challenges and Future Improvements](#challenges-and-future-improvements)
- [Credits](#credits)

## Project Description

**What it does:** The site gives new and current students one place to find what the Student Center offers: organizations, scheduled events, recreation rooms, Brazos Cafe, a meditation room and mental health resources. The main interactive feature is room booking. A visitor picks one of five rooms, a date and a time, and the server confirms the booking or declines it if the room is already taken.

**Why I built it:** The design follows my Phase 1 plan, which was based on two personas: a freshman who wants to make friends and find events, and a senior who wants to network and plan ahead. Both need events, rooms and support resources to be easy to find.

**Why these technologies:** HTML, CSS and JavaScript keep the front end simple and fast. Node.js with Express lets the same language run the server, which handles the booking rules in one place so they can't be bypassed from the browser.

## Features
- Navigation menu built dynamically with JavaScript, with the current page highlighted and a collapsible menu on phones
- Responsive layout that follows the Phase 1 wireframes, UH colors (red, gold, cream) and fonts (League Gothic, Source Sans 3)
- FAQ page with 5 collapsible questions
- Room booking form for 5 rooms with field-by-field validation
- Backend that checks room capacity, opening hours and time conflicts, then confirms or declines
- Embedded YouTube tour video and remote images
- Reference page listing sources and the AI prompts used
- Developer Contact (name and UH email) in the footer of every page

## Technologies
- HTML5, CSS3, JavaScript (no front-end frameworks)
- Node.js and Express 4

## Project Structure

```text
project-folder/
├── frontend/
│   ├── index.html          Home
│   ├── about.html          Mission, staff, offices
│   ├── student-life.html   Student orgs, events, recreation rooms
│   ├── dining.html         Brazos Cafe, meditation room
│   ├── resources.html      Mental health resources
│   ├── FAQ.html            Collapsible FAQ
│   ├── roombooking.html    Room booking form
│   ├── reference.html      Sources and AI prompts
│   ├── style.css           Shared styles
│   └── script.js           Menu, FAQ, form validation, form submission
├── backend/
│   └── app.js              Express server and booking logic
├── package.json
└── README.md
```

## How to Install and Run

**Requirements:** [Node.js](https://nodejs.org) (v18 or newer) and a web browser.

1. Download or clone the repository.
2. Open a terminal in the project root (the folder that contains `frontend` and `backend`).
3. Install the dependencies:
   ```bash
   npm install
   ```
4. Start the server:
   ```bash
   node backend/app.js
   ```
   You should see: `Student Center server running at http://localhost:8080`
5. Open **http://localhost:8080** in your browser.

To stop the server, press `Ctrl+C` in the terminal. After changing `backend/app.js`, stop and start the server again. Changes to files in `frontend/` only need a browser refresh.

Use `http://localhost:8080` rather than opening the HTML files directly. The booking form only works when the page is served by Express.

## How to Use the Site

1. Use the menu to visit Home, About, Student Life, Dining, Resources, FAQ and Book a Room.
2. On **FAQ**, click a question to open or close its answer.
3. On **Book a Room**, fill in your name, UH email (`@uh.edu` or `@cougarnet.uh.edu`), room, date, start and end time (8:00 AM to 9:00 PM), and number of people.
4. Click **Request room**. The form shows a green confirmation with a confirmation number, or a red message explaining why it was declined.
5. Try booking the same room at an overlapping time to see a decline.

Bookings are stored in a JavaScript object in server memory, so they **reset every time the server restarts**.

## Backend Documentation

`backend/app.js` serves the `frontend` folder as static files and provides these routes:

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/rooms` | Returns the 5 rooms with their capacities |
| GET | `/api/availability?room=ROOM_ID&date=YYYY-MM-DD` | Returns time slots already booked for a room on a date |
| GET | `/api/bookings` | Returns every booking made since the server started |
| POST | `/book` | Validates the booking, checks availability, and confirms or declines |

**Room IDs and capacities:** `game-room` (20), `study-lounge` (8), `creative-lab` (12), `media-room` (30), `meeting-room` (15).

**POST /book** expects JSON:
```json
{
  "name": "Moriah Brown",
  "email": "you@cougarnet.uh.edu",
  "room": "game-room",
  "date": "2026-12-10",
  "start": "10:00",
  "end": "11:00",
  "guests": 5,
  "notes": "optional"
}
```

| Status | Meaning | Example response |
| --- | --- | --- |
| 201 | Confirmed | `{ "available": true, "message": "Confirmed! ...", "bookingId": 1 }` |
| 409 | Declined: time conflict | `{ "available": false, "message": "Sorry, the Game Room is already booked from ..." }` |
| 400 | Declined: invalid data | `{ "available": false, "message": "...", "errors": { "guests": "..." } }` |

**How availability works:** each room has a list of bookings in the in-memory `bookings` object. A new booking conflicts if it is for the same room and date and `newStart < existingEnd && newEnd > existingStart`. Back-to-back bookings (10:00 to 11:00, then 11:00 to 12:00) are allowed.

**Server-side validation:** the server re-checks every field (name, UH email, valid room, real and non-past date, opening hours, end after start, whole-number guests within room capacity), even though the browser checks them too.

## Frontend Documentation

- **`script.js`** contains four parts: the dynamic menu (`NAV_LINKS` array), the FAQ accordion, the booking form validation and submission, and the footer year.
- To add a menu item, add an entry to `NAV_LINKS` at the top of `script.js`.
- To change colors or fonts, edit the variables under `:root` at the top of `style.css`.
- When the form passes browser validation, `script.js` sends it to `POST /book` with `fetch` and shows the server's message.

## Testing

Manual tests I ran with the server running:

1. Book a room for a future date: confirmed.
2. Book the same room with an overlapping time: declined with the existing booking time.
3. Book the same room immediately after the first booking ends: confirmed.
4. Enter more people than the room holds: declined (browser and server).
5. Use a non-UH email or a past date: declined.
6. Open `http://localhost:8080/api/bookings` to see all bookings made so far.

Example with `curl`:
```bash
curl -X POST http://localhost:8080/book -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@uh.edu","room":"game-room","date":"2030-01-01","start":"10:00","end":"11:00","guests":5}'
```

## Challenges and Future Improvements

**Challenges:** keeping the browser and server validation consistent, and getting time-overlap checking right at the edges (such as bookings that touch but don't overlap).

**Future improvements:** store bookings in a database so they survive restarts, add user accounts, allow cancelling a booking, and send confirmation emails.

## Credits
- Design and planning: my Phase 1 Planning and Design document (UH colors, fonts, sitemap, wireframes, personas)
- Fonts: [Google Fonts](https://fonts.google.com) (League Gothic, Source Sans 3)
- Placeholder images: [Lorem Picsum](https://picsum.photos)
- Tour video: [UH at Sugar Land Virtual Introduction](https://www.youtube.com/watch?v=kInDUV7JLlk) on YouTube
- AI assistance: AI tools were used while building this project. All prompts are listed on the site's **Reference** page (`frontend/reference.html`).
- README structure based on [How to Write a Good README File](https://www.freecodecamp.org/news/how-to-write-a-good-readme-file) by freeCodeCamp

## License
Student project for CIS 2336 at the University of Houston. Not licensed for reuse.
