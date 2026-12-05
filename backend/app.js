// UH Sugar Land Student Center — backend (Node.js + Express)
// Run from the project root:  node backend/app.js   then open http://localhost:8080

const express = require("express");
const path = require("path");

const app = express();
const PORT = 8080;

/* ------------------------------------------------------------------ */
/* DATA (in memory only: resets every time the server restarts)        */
/* ------------------------------------------------------------------ */

// Rooms and capacities (must match the form's room list)
const ROOMS = {
  "game-room":    { name: "Game Room",        capacity: 20 },
  "study-lounge": { name: "Study Lounge",     capacity: 8 },
  "creative-lab": { name: "Creative Lab",     capacity: 12 },
  "media-room":   { name: "Media Room",       capacity: 30 },
  "meeting-room": { name: "Org Meeting Room", capacity: 15 }
};

// Booked room information. Shape:
// bookings = { "game-room": [ { id, name, email, date, start, end, guests, notes }, ... ], ... }
const bookings = {};
Object.keys(ROOMS).forEach(id => { bookings[id] = []; });
let nextBookingId = 1;

const OPEN_TIME = "08:00";
const CLOSE_TIME = "21:00";
const UH_EMAIL = /^[A-Za-z0-9._%+-]+@(cougarnet\.)?uh\.edu$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/* ------------------------------------------------------------------ */
/* HELPERS                                                             */
/* ------------------------------------------------------------------ */

function todayString() {
  const d = new Date();
  const pad = n => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

function isRealDate(str) {
  if (!DATE_RE.test(str)) return false;
  const [y, m, d] = str.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

// Two time ranges overlap if each starts before the other ends.
// "HH:MM" strings compare correctly as text.
function overlaps(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

// Returns an object of { field: message } for anything invalid (empty = valid)
function validateBooking(b) {
  const errors = {};
  const room = ROOMS[b.room];

  if (!b.name || b.name.length < 2 || b.name.length > 80) errors.name = "Please enter your full name.";
  if (!UH_EMAIL.test(b.email || "")) errors.email = "Use your UH email (@uh.edu or @cougarnet.uh.edu).";
  if (!room) errors.room = "Please choose a valid room.";

  if (!isRealDate(b.date || "")) errors.date = "Please enter a valid date.";
  else if (b.date < todayString()) errors.date = "Choose today or a future date.";

  if (!TIME_RE.test(b.start || "")) errors.start = "Enter a valid start time.";
  else if (b.start < OPEN_TIME || b.start > CLOSE_TIME) errors.start = "The center is open 8:00 AM – 9:00 PM.";

  if (!TIME_RE.test(b.end || "")) errors.end = "Enter a valid end time.";
  else if (b.end < OPEN_TIME || b.end > CLOSE_TIME) errors.end = "The center is open 8:00 AM – 9:00 PM.";
  else if (!errors.start && b.end <= b.start) errors.end = "End time must be after the start time.";

  if (!Number.isInteger(b.guests) || b.guests < 1) errors.guests = "Enter a whole number of 1 or more.";
  else if (room && b.guests > room.capacity) errors.guests = room.name + " fits up to " + room.capacity + " people.";

  return errors;
}

function formatTime(t) {
  let [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return h + ":" + String(m).padStart(2, "0") + " " + suffix;
}

/* ------------------------------------------------------------------ */
/* MIDDLEWARE                                                          */
/* ------------------------------------------------------------------ */

app.use(express.json({ limit: "10kb" }));                          // read JSON bodies (POST)
app.use(express.urlencoded({ extended: false, limit: "10kb" }));   // also accept normal form posts
app.use(express.static(path.join(__dirname, "..", "frontend")));   // serve the website

/* ------------------------------------------------------------------ */
/* ROUTES                                                              */
/* ------------------------------------------------------------------ */

// GET /api/rooms  -> list of rooms and capacities
app.get("/api/rooms", (req, res) => {
  const list = Object.entries(ROOMS).map(([id, r]) => ({ id, name: r.name, capacity: r.capacity }));
  res.json(list);
});

// GET /api/availability?room=game-room&date=2026-12-10
// -> the time slots already booked for that room on that date
app.get("/api/availability", (req, res) => {
  const { room, date } = req.query;
  if (!ROOMS[room]) return res.status(400).json({ message: "Unknown room." });
  if (!isRealDate(String(date || ""))) return res.status(400).json({ message: "Please provide a valid date (YYYY-MM-DD)." });

  const booked = bookings[room]
    .filter(b => b.date === date)
    .map(b => ({ start: b.start, end: b.end }))          // no names or emails are shared
    .sort((a, b) => a.start.localeCompare(b.start));

  res.json({ room, roomName: ROOMS[room].name, date, openTime: OPEN_TIME, closeTime: CLOSE_TIME, booked });
});

// GET /api/bookings  -> every booking made since the server started (handy for testing/grading)
app.get("/api/bookings", (req, res) => {
  const all = [];
  Object.entries(bookings).forEach(([room, list]) => list.forEach(b => all.push({ room, ...b })));
  res.json(all);
});

// POST /book  -> try to book a room. Confirms or declines.
app.post("/book", (req, res) => {
  const body = req.body || {};

  // Clean up what the form sent
  const booking = {
    name:   String(body.name   || "").trim(),
    email:  String(body.email  || "").trim().toLowerCase(),
    room:   String(body.room   || "").trim(),
    date:   String(body.date   || "").trim(),
    start:  String(body.start  || "").trim(),
    end:    String(body.end    || "").trim(),
    guests: Number(body.guests),
    notes:  String(body.notes  || "").trim().slice(0, 300)
  };

  // 1) Validate the data again on the server (never trust the browser)
  const errors = validateBooking(booking);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      available: false,
      message: "Booking declined: " + Object.values(errors)[0],
      errors
    });
  }

  // 2) Availability: does it overlap with a booking for the same room and date?
  const conflict = bookings[booking.room].find(b =>
    b.date === booking.date && overlaps(booking.start, booking.end, b.start, b.end)
  );
  if (conflict) {
    return res.status(409).json({
      available: false,
      message: `Sorry, the ${ROOMS[booking.room].name} is already booked from ${formatTime(conflict.start)} to ${formatTime(conflict.end)} on that day. Please pick another time or room.`
    });
  }

  // 3) Free: save it and confirm
  const saved = { id: nextBookingId++, ...booking };
  delete saved.room;                       // the room is already the key
  bookings[booking.room].push(saved);

  res.status(201).json({
    available: true,
    message: `Confirmed! ${ROOMS[booking.room].name} is yours on ${booking.date} from ${formatTime(booking.start)} to ${formatTime(booking.end)}. Confirmation #${saved.id}.`,
    bookingId: saved.id
  });
});

// Unknown /api paths get a JSON 404
app.use("/api", (req, res) => res.status(404).json({ message: "Not found." }));

// Basic error handler (e.g. bad JSON)
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(400).json({ available: false, message: "Something was wrong with that request." });
});

app.listen(PORT, () => {
  console.log("Student Center server running at http://localhost:" + PORT);
});
