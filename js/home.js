import { db, getCurrentUser, initSidebar, showToast, timeAgo, formatDate } from "./firebase-config.js";
import {
  collection, query, where, getDocs, orderBy, limit
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const user = getCurrentUser();
if (!user) throw new Error("redirect");

initSidebar();
setGreeting();
loadStats();
loadRecentComplaints();
loadUpcomingEvents();
loadActivePolls();

function setGreeting() {
  const h = new Date().getHours();
  const g = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const el = document.getElementById("greeting-text");
  if (el) el.textContent = `${g}, ${user.name}! 👋`;
}

async function loadStats() {
  try {
    const cQ = query(collection(db, "complaints"), where("userId", "==", user.id));
    const cS = await getDocs(cQ);
    document.getElementById("stat-complaints").textContent = cS.size;
  } catch { document.getElementById("stat-complaints").textContent = "0"; }

  try {
    const eS = await getDocs(collection(db, "events"));
    document.getElementById("stat-events").textContent = eS.size;
  } catch { document.getElementById("stat-events").textContent = "0"; }

  try {
    const pQ = query(collection(db, "polls"), where("active", "==", true));
    const pS = await getDocs(pQ);
    document.getElementById("stat-polls").textContent = pS.size;
  } catch { document.getElementById("stat-polls").textContent = "0"; }

  try {
    const lQ = query(collection(db, "lostfound"), where("status", "==", "lost"));
    const lS = await getDocs(lQ);
    document.getElementById("stat-lostfound").textContent = lS.size;
  } catch { document.getElementById("stat-lostfound").textContent = "0"; }
}

async function loadRecentComplaints() {
  const container = document.getElementById("recent-complaints-list");
  if (!container) return;
  try {
    const q = query(collection(db, "complaints"), where("userId", "==", user.id), orderBy("createdAt", "desc"), limit(4));
    const snap = await getDocs(q);
    if (snap.empty) {
      container.innerHTML = `<div class="empty-state" style="padding:24px 0"><div class="empty-icon" style="font-size:32px">📭</div><p>No complaints yet. <a href="complaints.html" style="color:var(--primary-light)">Submit one →</a></p></div>`;
      return;
    }
    container.innerHTML = "";
    snap.forEach(d => {
      const data = d.data();
      const statusClass = (data.status || "pending").replace(/ /g, "_");
      const statusBadge = data.status === "resolved" ? "success" : data.status === "in review" ? "info" : "warning";
      container.innerHTML += `
        <div class="complaint-item">
          <div class="complaint-dot ${statusClass}"></div>
          <div class="complaint-text">${data.title || data.description?.substring(0, 50) || "Untitled"}</div>
          <span class="badge badge-${statusBadge}" style="font-size:10px;flex-shrink:0">${data.status || "pending"}</span>
        </div>`;
    });
  } catch {
    container.innerHTML = `<div class="empty-state" style="padding:24px 0"><p style="color:var(--text-muted);font-size:13px">Could not load complaints</p></div>`;
  }
}

async function loadUpcomingEvents() {
  const container = document.getElementById("upcoming-events-list");
  if (!container) return;
  try {
    const q = query(collection(db, "events"), orderBy("date", "asc"), limit(3));
    const snap = await getDocs(q);
    if (snap.empty) {
      container.innerHTML = `<div class="empty-state" style="padding:24px 0"><div class="empty-icon" style="font-size:32px">📅</div><p>No events yet</p></div>`;
      return;
    }
    container.innerHTML = "";
    snap.forEach(d => {
      const ev = d.data();
      const date = ev.date?.toDate ? ev.date.toDate() : new Date(ev.date);
      const day = date.getDate();
      const mon = date.toLocaleString("en", { month: "short" }).toUpperCase();
      const time = date.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" });
      container.innerHTML += `
        <div class="event-item">
          <div class="event-date-box">
            <div class="event-date-day">${day}</div>
            <div class="event-date-mon">${mon}</div>
          </div>
          <div class="event-info">
            <div class="event-name">${ev.title}</div>
            <div class="event-time">🕐 ${time} · ${ev.venue || "Campus"}</div>
          </div>
        </div>`;
    });
  } catch {
    container.innerHTML = `<div class="empty-state" style="padding:24px 0"><p style="color:var(--text-muted);font-size:13px">Could not load events</p></div>`;
  }
}

async function loadActivePolls() {
  const container = document.getElementById("active-polls-list");
  if (!container) return;
  try {
    const q = query(collection(db, "polls"), where("active", "==", true), limit(3));
    const snap = await getDocs(q);
    if (snap.empty) {
      container.innerHTML = `<div class="empty-state" style="padding:24px 0"><div class="empty-icon" style="font-size:32px">📊</div><p>No active polls</p></div>`;
      return;
    }
    container.innerHTML = "";
    snap.forEach(d => {
      const poll = d.data();
      const total = (poll.options || []).reduce((s, o) => s + (o.votes || 0), 0);
      const top = [...(poll.options || [])].sort((a, b) => (b.votes || 0) - (a.votes || 0))[0];
      const pct = total > 0 ? Math.round(((top?.votes || 0) / total) * 100) : 0;
      container.innerHTML += `
        <div class="poll-dash-item">
          <div class="poll-question">${poll.question}</div>
          <div class="poll-progress-row">
            <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${top?.text || "—"}</span>
            <div class="poll-bar"><div class="poll-bar-fill" style="width:${pct}%"></div></div>
            <span style="font-size:12px;font-weight:700;color:var(--primary-light)">${pct}%</span>
          </div>
          <a href="polls.html" style="font-size:12px;color:var(--primary-light);margin-top:4px;display:inline-block">🗳️ Vote now →</a>
        </div>`;
    });
  } catch {
    container.innerHTML = `<div class="empty-state" style="padding:24px 0"><p style="color:var(--text-muted);font-size:13px">Could not load polls</p></div>`;
  }
}
