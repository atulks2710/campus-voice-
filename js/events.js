import { db, getCurrentUser, initSidebar, showToast, formatDate } from "./firebase-config.js";
import {
  collection, addDoc, getDocs, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const user = getCurrentUser();
if (!user) throw new Error("redirect");
initSidebar();

let allEvents = [];
let currentTypeFilter = "all";
let calMonth = new Date().getMonth();
let calYear = new Date().getFullYear();

// Show add event button if admin/faculty
if (user.role === "faculty" || user.role === "admin") {
  document.getElementById("admin-add-event-btn").style.display = "flex";
}

loadEvents();

async function loadEvents() {
  try {
    const q = query(collection(db, "events"), orderBy("date", "asc"));
    const snap = await getDocs(q);
    allEvents = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderEvents();
  } catch (e) {
    console.error(e);
    document.getElementById("events-grid").innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:60px"><div class="empty-icon">📅</div><p>Could not load events</p></div>`;
  }
}

function renderEvents() {
  const grid = document.getElementById("events-grid");
  let filtered = currentTypeFilter === "all" ? allEvents : allEvents.filter(e => e.type === currentTypeFilter);
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:60px"><div class="empty-icon">📅</div><h3>No events found</h3><p>Check back later!</p></div>`;
    return;
  }
  grid.innerHTML = "";
  const typeLabels = { event: "🎉 Event", notice: "📢 Notice", workshop: "🛠️ Workshop", holiday: "🏖️ Holiday" };
  const typeBadges = { event: "badge-primary", notice: "badge-warning", workshop: "badge-success", holiday: "badge-danger" };
  filtered.forEach(ev => {
    const d = ev.date?.toDate ? ev.date.toDate() : new Date(ev.date);
    const day = d.getDate();
    const mon = d.toLocaleString("en", { month: "short" }).toUpperCase();
    const time = d.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" });
    grid.innerHTML += `
      <div class="event-card type-${ev.type || 'event'}">
        <div class="event-card-header">
          <div class="event-date-badge">
            <div class="event-day">${day}</div>
            <div class="event-mon">${mon}</div>
          </div>
          <div style="flex:1">
            <div class="event-title">${ev.title}</div>
            <span class="badge ${typeBadges[ev.type] || 'badge-primary'}" style="margin-top:6px;font-size:10px">${typeLabels[ev.type] || "Event"}</span>
          </div>
        </div>
        <div class="event-card-body">
          <div class="event-meta">
            <span>🕐 ${time}</span>
            ${ev.venue ? `<span>📍 ${ev.venue}</span>` : ""}
            ${ev.postedBy ? `<span>👤 ${ev.postedBy}</span>` : ""}
          </div>
          ${ev.description ? `<div class="event-desc">${ev.description}</div>` : ""}
        </div>
        <div class="event-card-footer">
          <span style="font-size:12px;color:var(--text-muted)">${formatDate(ev.date)}</span>
        </div>
      </div>`;
  });
}

window.filterEvents = function (type, btn) {
  currentTypeFilter = type;
  document.querySelectorAll(".filter-chips .chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  renderEvents();
};

window.switchView = function (view) {
  document.getElementById("events-list-view").style.display = view === "list" ? "block" : "none";
  document.getElementById("events-calendar-view").style.display = view === "calendar" ? "block" : "none";
  document.getElementById("btn-list").classList.toggle("active", view === "list");
  document.getElementById("btn-calendar").classList.toggle("active", view === "calendar");
  if (view === "calendar") renderCalendar();
};

function renderCalendar() {
  const grid = document.getElementById("calendar-grid");
  const title = document.getElementById("calendar-month-title");
  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  title.textContent = `${monthNames[calMonth]} ${calYear}`;
  const days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const today = new Date();
  const eventDates = new Set(allEvents.map(ev => {
    const d = ev.date?.toDate ? ev.date.toDate() : new Date(ev.date);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }));
  let html = days.map(d => `<div class="cal-header">${d}</div>`).join("");
  for (let i = 0; i < firstDay; i++) html += `<div class="cal-day other-month"></div>`;
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${calYear}-${calMonth}-${day}`;
    const isToday = today.getDate() === day && today.getMonth() === calMonth && today.getFullYear() === calYear;
    html += `<div class="cal-day ${isToday ? 'today' : ''} ${eventDates.has(key) ? 'has-event' : ''}" onclick="showCalEvents(${day})">${day}</div>`;
  }
  grid.innerHTML = html;
}

window.showCalEvents = function (day) {
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  document.querySelectorAll(".cal-day:not(.other-month)").forEach((el, i) => {
    el.classList.toggle("selected", i + 1 === day);
  });
  const dayEvents = allEvents.filter(ev => {
    const d = ev.date?.toDate ? ev.date.toDate() : new Date(ev.date);
    return d.getDate() === day && d.getMonth() === calMonth && d.getFullYear() === calYear;
  });
  const cont = document.getElementById("calendar-day-events");
  cont.innerHTML = dayEvents.length === 0
    ? `<p style="text-align:center;color:var(--text-muted);font-size:13px;padding:12px">No events this day</p>`
    : dayEvents.map(ev => `<div style="padding:10px;background:var(--bg-elevated);border-radius:var(--radius-md);margin-bottom:8px;border:1px solid var(--border)"><strong>${ev.title}</strong><div style="font-size:12px;color:var(--text-muted);margin-top:4px">📍 ${ev.venue || 'Campus'}</div></div>`).join("");
};

window.prevMonth = function () { if (--calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); };
window.nextMonth = function () { if (++calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); };

window.openEventModal = function () { document.getElementById("event-modal").classList.add("active"); };
window.closeEventModal = function () { document.getElementById("event-modal").classList.remove("active"); };

window.submitEvent = async function (e) {
  e.preventDefault();
  try {
    await addDoc(collection(db, "events"), {
      title: document.getElementById("e-title").value.trim(),
      description: document.getElementById("e-desc").value.trim(),
      type: document.getElementById("e-type").value,
      venue: document.getElementById("e-venue").value.trim(),
      date: new Date(document.getElementById("e-date").value),
      postedBy: user.name,
      postedById: user.id,
      createdAt: serverTimestamp()
    });
    showToast("Event posted! 🎉", "success");
    closeEventModal();
    loadEvents();
  } catch { showToast("Failed to post event", "error"); }
};

document.getElementById("event-modal")?.addEventListener("click", e => { if (e.target === document.getElementById("event-modal")) closeEventModal(); });
window.toggleSidebar = function () {
  document.querySelector(".sidebar")?.classList.toggle("open");
  document.querySelector(".sidebar-backdrop")?.classList.toggle("active");
};
