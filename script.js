// Aurelia Health Clinic: interactive logic

// LAUNCH: clinic WhatsApp number, digits only with country code, e.g. "919876543210".
// While this is empty, the form tells patients that nothing was sent.
const CLINIC_WHATSAPP = "";

const $ = id => document.getElementById(id);
const modal = $("appointmentModal");
const form = $("appointmentForm");
const receipt = $("appointmentReceipt");
const menuBtn = $("mobileMenuBtn");

/* ---------- Dates (always clinic time, wherever the patient is) ---------- */
const isoDate = d => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const daysAhead = n => isoDate(new Date(Date.now() + n * 86400000));
const weekday = iso => new Date(iso + "T00:00:00Z").getUTCDay(); // 0 = Sunday

function slotHasPassed(iso, slot) {
  const [, h, m, half] = slot.match(/(\d+):(\d+) (AM|PM)/);
  const hour24 = (Number(h) % 12) + (half === "PM" ? 12 : 0);
  const start = `${iso}T${String(hour24).padStart(2, "0")}:${m}:00+05:30`;
  return new Date(start) <= new Date();
}

/* ---------- Mobile menu ---------- */
function setMenu(open) {
  $("navLinks").classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
}
menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
$("navLinks").addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

/* ---------- Service filter ---------- */
$("serviceFilters").addEventListener("click", e => {
  const pill = e.target.closest("[data-filter]");
  if (!pill) return;
  document.querySelectorAll("#serviceFilters .pill").forEach(p => {
    p.classList.toggle("active", p === pill);
    p.setAttribute("aria-pressed", String(p === pill));
  });
  document.querySelectorAll("#servicesGrid .service-card").forEach(card => {
    card.classList.toggle("hidden", pill.dataset.filter !== "all" && card.dataset.cat !== pill.dataset.filter);
  });
});

/* ---------- Booking ---------- */
let doctor = null; // { name, days } when opened from a doctor card

function openBooking({ book, doctor: name, days }) {
  const notes = $("ptNotes");
  // Drop the doctor line added by an earlier click, keep anything the patient typed.
  if (doctor) notes.value = notes.value.replace(`Preferred doctor: ${doctor.name}`, "").trim();
  doctor = name ? { name, days: days.split(",").map(Number) } : null;
  if (doctor) notes.value = `Preferred doctor: ${name}\n${notes.value}`.trim();

  if (book) $("ptDept").value = book;
  else $("ptDept").selectedIndex = 0;

  $("ptDate").min = daysAhead(0);
  $("ptDate").max = daysAhead(90);
  if (!$("ptDate").value) $("ptDate").value = daysAhead(weekday(daysAhead(1)) === 0 ? 2 : 1);

  receipt.classList.add("hidden");
  form.classList.remove("hidden");
  setMenu(false);
  modal.showModal();
}

document.addEventListener("click", e => {
  const btn = e.target.closest("[data-book]");
  if (btn) openBooking(btn.dataset);
});
$("modalClose").addEventListener("click", () => modal.close());
modal.addEventListener("mousedown", e => { if (e.target === modal) modal.close(); });

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function dateProblem() {
  const date = $("ptDate").value;
  if (!date) return ""; // the browser's own "required" message covers this
  if (date < daysAhead(0) || date > daysAhead(90)) return "Please choose a date within the next 90 days.";
  const day = weekday(date);
  if (day === 0) return "The clinic is closed on Sundays. Please choose Monday to Saturday.";
  if (doctor && $("ptNotes").value.includes(doctor.name) && !doctor.days.includes(day)) {
    return `${doctor.name} is not available on ${DAY_NAMES[day]}s. Please choose another day.`;
  }
  return "";
}

function validate() {
  const phone = $("ptPhone").value.replace(/[\s()-]/g, "");
  const phoneOk = /^((\+?91|0)?[6-9]\d{9}|\+(?!91)\d{8,15})$/.test(phone);
  const date = $("ptDate").value;
  $("ptName").setCustomValidity(/\p{L}.*\p{L}/u.test($("ptName").value) ? "" : "Please enter the patient's name.");
  $("ptPhone").setCustomValidity(phoneOk ? "" : "Please enter a valid mobile number, e.g. +91 98765 43210.");
  $("ptDate").setCustomValidity(dateProblem());
  $("ptSlot").setCustomValidity(date && slotHasPassed(date, $("ptSlot").value) ? "This time has already passed. Please choose a later slot or date." : "");
}
form.addEventListener("input", validate);
// Runs before the browser's own validation, which happens on submit.
form.querySelector("[type=submit]").addEventListener("click", validate);

function showReceipt(title, text, link) {
  // textContent only: patient input must never be inserted as HTML.
  const strong = document.createElement("strong");
  strong.textContent = title;
  receipt.replaceChildren(strong, document.createElement("br"), text + " ");
  if (link) {
    const a = document.createElement("a");
    a.href = link.href;
    a.textContent = link.text;
    if (link.href.startsWith("https:")) { a.target = "_blank"; a.rel = "noopener"; }
    receipt.append(a);
  }
  form.classList.add("hidden");
  receipt.classList.remove("hidden");
  receipt.focus();
}

form.addEventListener("submit", e => {
  e.preventDefault();

  if (!CLINIC_WHATSAPP) {
    const phone = $("clinicPhone");
    showReceipt("Online booking is not active yet", "Nothing was sent. Please call the clinic to book:", { href: phone.href, text: phone.textContent });
    return;
  }

  const val = id => $(id).value.trim();
  const message = [
    "New appointment request",
    `Name: ${val("ptName")}`,
    `Phone: ${val("ptPhone")}`,
    `Department / package: ${val("ptDept")}`,
    `Date: ${val("ptDate")} at ${val("ptSlot")}`,
    `Visit type: ${val("ptVisitType")}`,
    val("ptNotes") && `Notes: ${val("ptNotes")}`
  ].filter(Boolean).join("\n");
  const url = `https://wa.me/${CLINIC_WHATSAPP}?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank", "noopener");
  showReceipt("One last step: press Send in WhatsApp", `Your request for ${val("ptDept")} on ${val("ptDate")} at ${val("ptSlot")} is ready. The clinic will reply to confirm your slot.`, { href: url, text: "WhatsApp did not open? Tap here" });
});
