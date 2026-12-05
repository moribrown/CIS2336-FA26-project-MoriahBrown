/* UH Sugar Land Student Center — shared JavaScript */

/* ============ 1. DYNAMIC NAVIGATION MENU ============ */
const NAV_LINKS = [
  { label: "Home",          href: "index.html" },
  { label: "About",         href: "about.html" },
  { label: "Student Life",  href: "student-life.html" },
  { label: "Dining",        href: "dining.html" },
  { label: "Resources",     href: "resources.html" },
  { label: "FAQ",           href: "FAQ.html" },
  { label: "Book a Room",   href: "roombooking.html" },
  { label: "Reference",     href: "reference.html" }
];

function buildNav() {
  const nav = document.getElementById("site-nav");
  const toggle = document.getElementById("menu-toggle");
  if (!nav) return;

  const current = location.pathname.split("/").pop() || "index.html";
  const ul = document.createElement("ul");

  NAV_LINKS.forEach(link => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = link.href;
    a.textContent = link.label;
    if (link.href.toLowerCase() === current.toLowerCase()) a.setAttribute("aria-current", "page");
    li.appendChild(a);
    ul.appendChild(li);
  });
  nav.replaceChildren(ul);

  // Show/hide menu on small screens
  if (toggle) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Close" : "Menu";
    });
  }
}

/* ============ 2. FAQ ACCORDION ============ */
function setupFaq() {
  document.querySelectorAll(".faq-q").forEach(btn => {
    btn.addEventListener("click", () => {
      const answer = document.getElementById(btn.getAttribute("aria-controls"));
      const expanding = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(expanding));
      answer.classList.toggle("open", expanding);
    });
  });
}

/* ============ 3. ROOM BOOKING FORM ============ */
// Capacity of each room (used for validation)
const ROOMS = {
  "game-room":     { name: "Game Room",         capacity: 20, info: "Console and board games. Fits up to 20." },
  "study-lounge":  { name: "Study Lounge",      capacity: 8,  info: "Quiet group study with a whiteboard. Fits up to 8." },
  "creative-lab":  { name: "Creative Lab",      capacity: 12, info: "Big tables for crafts, collage and design work. Fits up to 12." },
  "media-room":    { name: "Media Room",        capacity: 30, info: "Projector and surround sound for screenings. Fits up to 30." },
  "meeting-room":  { name: "Org Meeting Room",  capacity: 15, info: "For registered student organization meetings. Fits up to 15." }
};
const UH_EMAIL = /^[A-Za-z0-9._%+-]+@(cougarnet\.)?uh\.edu$/i;
const OPEN_TIME = "08:00";
const CLOSE_TIME = "21:00";

function setupBookingForm() {
  const form = document.getElementById("booking-form");
  if (!form) return;

  const status = document.getElementById("form-status");
  const roomSelect = form.elements["room"];
  const roomInfo = document.getElementById("room-info");
  const dateInput = form.elements["date"];

  // No bookings in the past
  const today = new Date();
  dateInput.min = today.toISOString().split("T")[0];

  roomSelect.addEventListener("change", () => {
    const room = ROOMS[roomSelect.value];
    roomInfo.textContent = room ? room.info : "Select a room to see details.";
    form.elements["guests"].max = room ? room.capacity : "";
  });

  // Validate a single field and show its message
  function validateField(el) {
    const field = el.closest(".field");
    const errorBox = field.querySelector(".error");
    let msg = "";
    const v = el.value.trim();

    if (!v && el.required) {
      msg = "This field is required.";
    } else if (el.name === "name" && v.length < 2) {
      msg = "Please enter your full name.";
    } else if (el.name === "email" && !UH_EMAIL.test(v)) {
      msg = "Use your UH email (ending in @uh.edu or @cougarnet.uh.edu).";
    } else if (el.name === "date" && v) {
      const picked = new Date(v + "T00:00");
      const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
      if (picked < midnight) msg = "Choose today or a future date.";
    } else if ((el.name === "start" || el.name === "end") && v) {
      if (v < OPEN_TIME || v > CLOSE_TIME) msg = "The center is open 8:00 AM – 9:00 PM.";
    } else if (el.name === "guests" && v) {
      const n = Number(v);
      const room = ROOMS[roomSelect.value];
      if (!Number.isInteger(n) || n < 1) msg = "Enter a whole number of 1 or more.";
      else if (room && n > room.capacity) msg = room.name + " fits up to " + room.capacity + " people.";
    }

    // End must be after start
    if (!msg && el.name === "end" && v && form.elements["start"].value && v <= form.elements["start"].value) {
      msg = "End time must be after the start time.";
    }

    field.classList.toggle("invalid", Boolean(msg));
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    errorBox.textContent = msg;
    return !msg;
  }

  const fields = Array.from(form.querySelectorAll("input, select, textarea"));
  fields.forEach(el => {
    el.addEventListener("blur", () => validateField(el));
    el.addEventListener("input", () => { if (el.closest(".field").classList.contains("invalid")) validateField(el); });
  });
  form.elements["start"].addEventListener("change", () => validateField(form.elements["end"]));
  roomSelect.addEventListener("change", () => validateField(form.elements["guests"]));

  function showStatus(text, ok) {
    status.textContent = text;
    status.className = "show " + (ok ? "ok" : "bad");
    status.focus();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.className = "";

    const allValid = fields.map(validateField).every(Boolean);
    if (!allValid) {
      showStatus("Please fix the highlighted fields and try again.", false);
      form.querySelector(".invalid input, .invalid select, .invalid textarea").focus();
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());

    // PHASE 3: this will talk to the Node/Express backend.
    // Backend should answer { available: true|false, message: "..." }
    try {
      const res = await fetch("/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      const result = await res.json();
      showStatus(result.message || (result.available ? "Room booked!" : "That room is not available at that time."), Boolean(result.available));
      if (result.available) { form.reset(); roomInfo.textContent = "Select a room to see details."; }
    } catch (err) {
      showStatus("Your details look good, but the booking server isn't connected yet. (Backend comes in Phase 3.)", false);
    }
  });
}

/* ============ 4. FOOTER YEAR ============ */
function setYear() {
  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
}

document.addEventListener("DOMContentLoaded", () => {
  buildNav();
  setupFaq();
  setupBookingForm();
  setYear();
});
