// ═══════════════════════════════════════════
// Gangnam Style — Reservation Page JS
// ═══════════════════════════════════════════

const scriptURL = "https://script.google.com/macros/s/AKfycbxDT55ExMlSJRekDldCgzz1X-R3-XsxR7kGfsDPKqHKCPJlcrNSFX0m73I_pDAhgy6g2g/exec";

// ── DOM References ──
const bookingDate    = document.getElementById("booking-date");
const bookingTime    = document.getElementById("booking-time");
const reservationForm = document.getElementById("reservation-form");
const formStatus     = document.getElementById("form-status");
const tuesdayWarning = document.getElementById("tuesday-warning");
const successScreen  = document.getElementById("success-screen");
const newBookingBtn  = document.getElementById("new-booking-btn");
const submitBtn      = document.getElementById("submit-btn");
const btnText        = submitBtn?.querySelector(".btn-text");
const btnLoader      = submitBtn?.querySelector(".btn-loader");

// Guest counter
const guestsCount  = document.getElementById("guests-count");
const guestsInput  = document.getElementById("guests-input");
const guestsPlus   = document.getElementById("guests-plus");
const guestsMinus  = document.getElementById("guests-minus");

let guestCount = 2;
const MIN_GUESTS = 1;
const MAX_GUESTS = 30;

// The booking date is a calendar date for the Perth restaurant.
const CHRISTMAS_CLOSURE_START = "2026-12-22";
const CHRISTMAS_CLOSURE_END = "2026-12-25";
const CHRISTMAS_CLOSURE_MESSAGE = "We're closed 22–25 December 2026. Bookings reopen on 26 December.";

function isChristmasClosure(date) {
  return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && date >= CHRISTMAS_CLOSURE_START && date <= CHRISTMAS_CLOSURE_END;
}

// ── Utilities ──
function pad(n) { return String(n).padStart(2, "0"); }

const perthClock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Australia/Perth",
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", hourCycle: "h23"
});

function getPerthDateTime(now = new Date()) {
  const { year, month, day, hour } = Object.fromEntries(
    perthClock.formatToParts(now).map(({ type, value }) => [type, value])
  );
  return { date: [year, month, day].join("-"), hour: Number(hour) };
}

function getTodayString() {
  return getPerthDateTime().date;
}

function getBookingWeekday(date) {
  return new Date(date + "T00:00:00Z").getUTCDay();
}

function updateHeroHours(now = new Date()) {
  const label = document.getElementById("hero-hours-status");
  if (!label) return;
  const dot = document.getElementById("hero-status-dot");
  const { date, hour } = getPerthDateTime(now);
  const holiday = isChristmasClosure(date);
  const closed = holiday || getBookingWeekday(date) === 2 || hour >= 22;
  const status = holiday ? "Closed for Christmas" : closed ? "Closed Tonight" : "Open Tonight";
  label.textContent = status + " · Morley, Perth";
  if (dot) dot.hidden = closed;
}

updateHeroHours();
if (document.getElementById("hero-hours-status")) {
  window.setInterval(updateHeroHours, 60000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) updateHeroHours();
  });
}

// ── Guest Counter ──
function updateGuestUI() {
  if (!guestsCount || !guestsInput) return;
  guestsCount.textContent = guestCount;
  guestsInput.value = guestCount;
  if (guestsMinus) guestsMinus.disabled = guestCount <= MIN_GUESTS;
  if (guestsPlus)  guestsPlus.disabled  = guestCount >= MAX_GUESTS;
}

if (guestsPlus) {
  guestsPlus.addEventListener("click", () => {
    if (guestCount < MAX_GUESTS) { guestCount++; updateGuestUI(); }
  });
}

if (guestsMinus) {
  guestsMinus.addEventListener("click", () => {
    if (guestCount > MIN_GUESTS) { guestCount--; updateGuestUI(); }
  });
}

updateGuestUI();

// ── Time slot builder ──
function formatTimeLabel(hour, minute) {
  const period = hour < 12 ? "AM" : "PM";
  return `${hour % 12 || 12}:${pad(minute)} ${period}`;
}

function addTimeOptions(startHour, endHour, startMinute = 0) {
  for (let hour = startHour; hour < endHour; hour++) {
    const firstMinute = hour === startHour ? startMinute : 0;
    for (let minute = firstMinute; minute < 60; minute += 15) {
      const val = `${pad(hour)}:${pad(minute)}`;
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = formatTimeLabel(hour, minute);
      bookingTime.appendChild(opt);
    }
  }
  const last = document.createElement("option");
  last.value = `${pad(endHour)}:00`;
  last.textContent = formatTimeLabel(endHour, 0);
  bookingTime.appendChild(last);
}

function resetTimeOptions(placeholder = "Select a date first") {
  if (!bookingTime) return;
  bookingTime.innerHTML = "";
  const def = document.createElement("option");
  def.value = "";
  def.textContent = placeholder;
  bookingTime.appendChild(def);
}

function updateTimeOptions() {
  if (!bookingDate || !bookingTime) return;

  const selectedDate = bookingDate.value;
  resetTimeOptions("Select a time");
  hideTuesdayWarning();
  bookingDate.setCustomValidity("");
  if (formStatus?.textContent === CHRISTMAS_CLOSURE_MESSAGE) formStatus.textContent = "";
  if (submitBtn) submitBtn.disabled = false;

  if (isChristmasClosure(selectedDate)) {
    bookingDate.setCustomValidity(CHRISTMAS_CLOSURE_MESSAGE);
    resetTimeOptions("Closed for Christmas");
    bookingTime.disabled = true;
    if (submitBtn) submitBtn.disabled = true;
    if (formStatus) formStatus.textContent = CHRISTMAS_CLOSURE_MESSAGE;
    return;
  }

  if (!selectedDate) {
    resetTimeOptions("Select a date first");
    bookingTime.disabled = true;
    return;
  }

  const day = getBookingWeekday(selectedDate);
  // 0=Sun 1=Mon 2=Tue 3=Wed 4=Thu 5=Fri 6=Sat

  if (day === 2) {
    // Tuesday — closed
    showTuesdayWarning();
    const closedOpt = document.createElement("option");
    closedOpt.value = "";
    closedOpt.textContent = "Closed on Tuesdays";
    bookingTime.innerHTML = "";
    bookingTime.appendChild(closedOpt);
    bookingTime.disabled = true;
    return;
  }

  bookingTime.disabled = false;

  if (day >= 1 && day <= 5 && day !== 2) {
    // Mon / Wed / Thu / Fri → dinner only
    addTimeOptions(17, 21);
  } else {
    // Sat / Sun → lunch + dinner
    addTimeOptions(11, 14, 30);
    addTimeOptions(17, 21);
  }
}

function showTuesdayWarning() {
  if (tuesdayWarning) tuesdayWarning.style.display = "flex";
}
function hideTuesdayWarning() {
  if (tuesdayWarning) tuesdayWarning.style.display = "none";
}

// ── Date Setup ──
if (bookingDate) {
  bookingDate.min = getTodayString();
  bookingDate.addEventListener("change", updateTimeOptions);
  bookingTime.disabled = true;
}

// ── Loading state ──
function setLoading(loading) {
  if (!submitBtn) return;
  submitBtn.disabled = loading;
  if (btnText)   btnText.style.display   = loading ? "none"   : "inline";
  if (btnLoader) btnLoader.style.display = loading ? "inline-flex" : "none";
}

// ── Success screen ──
function showSuccessScreen(name) {
  if (!successScreen || !reservationForm) return;
  const msg = document.getElementById("success-message");
  if (msg && name) {
    msg.textContent = `Thanks ${name}! Your reservation has been received. We'll send your confirmation email shortly.`;
  }
  reservationForm.style.display = "none";
  successScreen.style.display = "block";
}

function resetToForm() {
  if (!successScreen || !reservationForm) return;
  successScreen.style.display = "none";
  reservationForm.style.display = "flex";
  reservationForm.reset();
  bookingDate?.setCustomValidity("");
  if (formStatus) formStatus.textContent = "";
  if (submitBtn) submitBtn.disabled = false;
  guestCount = 2;
  updateGuestUI();
  resetTimeOptions("Select a date first");
  bookingTime.disabled = true;
  hideTuesdayWarning();
}

if (newBookingBtn) {
  newBookingBtn.addEventListener("click", resetToForm);
}

// ── Form Submit ──
if (reservationForm) {
  reservationForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    if (isChristmasClosure(bookingDate?.value)) {
      updateTimeOptions();
      return;
    }

    const formData = new FormData(reservationForm);
    const name = formData.get("name") || "";

    setLoading(true);
    if (formStatus) formStatus.textContent = "";

    try {
      const response = await fetch(scriptURL, {
        method: "POST",
        body: new URLSearchParams(formData)
      });

      const result = await response.json();

      if (result.success) {
        showSuccessScreen(name.split(" ")[0]);
      } else {
        if (formStatus) formStatus.textContent = "Something went wrong. Please try again or call us.";
        console.error(result.message);
      }
    } catch (error) {
      if (formStatus) formStatus.textContent = "Something went wrong. Please try again or call us on 0416 795 345.";
      console.error(error);
    } finally {
      setLoading(false);
    }
  });
}
