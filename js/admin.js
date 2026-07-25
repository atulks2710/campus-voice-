import { db, getCurrentUser, initSidebar, showToast, timeAgo, formatDate } from "./firebase-config.js";
import {
  collection, addDoc, getDocs, query, orderBy, limit,
  serverTimestamp, doc, updateDoc, arrayUnion, where
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const user = getCurrentUser();
if (!user) throw new Error("redirect");
initSidebar();

let allComplaints = [];
let complaintsFilter = "all";
const catColors = {
  Hostel: "#D4AF37", Transport: "#A0A6B2", Academics: "#E5C07B",
  Ragging: "#4A5568", Infrastructure: "#718096", Other: "#2D3748"
};

loadAll();

window.loadAll = loadAll;
async function loadAll() {
  loadAnalytics();
  loadAdminComplaints();
  loadAdminEvents();
  loadAdminPolls();
  loadAdminSOS();
}

// ============================================================
// Analytics
// ============================================================
async function loadAnalytics() {
  try {
    const snap = await getDocs(collection(db, "complaints"));
    const complaints = snap.docs.map(d => d.data());
    document.getElementById("a-total-complaints").textContent = complaints.length;
    document.getElementById("a-resolved").textContent = complaints.filter(c => c.status === "resolved").length;
    document.getElementById("a-pending").textContent = complaints.filter(c => c.status === "pending").length;

    // Category chart
    const cats = ["Hostel", "Transport", "Academics", "Ragging", "Infrastructure", "Other"];
    const counts = Object.fromEntries(cats.map(c => [c, 0]));
    complaints.forEach(c => { if (counts[c.category] !== undefined) counts[c.category]++; else counts["Other"]++; });
    const max = Math.max(...Object.values(counts), 1);
    document.getElementById("category-chart").innerHTML = cats.map(cat => `
      <div class="chart-row">
        <span class="chart-label">${cat}</span>
        <div class="chart-bar-wrap">
          <div class="chart-bar" style="width:${Math.round((counts[cat]/max)*100)}%;background:${catColors[cat]}"></div>
        </div>
        <span class="chart-count">${counts[cat]}</span>
      </div>`).join("");

    // Recent complaints in analytics
    const recent = complaints.slice(-5).reverse();
    const rcEl = document.getElementById("admin-recent-complaints");
    rcEl.innerHTML = recent.length === 0
      ? `<div class="empty-state" style="padding:20px 0"><p>No complaints yet</p></div>`
      : recent.map(c => `
        <div class="complaint-item" style="padding:10px 0;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px">
          <div class="complaint-dot ${c.status === 'resolved' ? 'resolved' : c.status === 'in review' ? 'in_review' : 'pending'}"></div>
          <div style="flex:1;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${c.title || "Untitled"}</div>
          <span class="badge badge-${c.status === 'resolved' ? 'success' : c.status === 'in review' ? 'info' : 'warning'}" style="font-size:10px">${c.status || "pending"}</span>
        </div>`).join("");
  } catch (e) { console.error(e); }

  // SOS count
  try {
    const sosSnap = await getDocs(collection(db, "sos_alerts"));
    document.getElementById("a-sos").textContent = sosSnap.size;
    const sosList = document.getElementById("admin-sos-quick");
    if (!sosList) return;
    const recent = sosSnap.docs.slice(0, 3).map(d => ({ id: d.id, ...d.data() }));
    sosList.innerHTML = recent.length === 0
      ? `<div class="empty-state" style="padding:16px 0"><div class="empty-icon" style="font-size:28px">✅</div><p>No SOS alerts</p></div>`
      : recent.map(s => `
        <div class="sos-admin-card ${s.status === 'resolved' ? 'resolved' : ''}">
          <div style="font-size:24px">${s.status === 'resolved' ? '✅' : '🆘'}</div>
          <div class="sos-admin-info">
            <div class="sos-admin-name">${s.senderName || "Student"}</div>
            <div class="sos-admin-detail">📍 ${s.location || "Unknown"} · ${timeAgo(s.createdAt)}</div>
          </div>
          <span class="badge badge-${s.status === 'resolved' ? 'success' : 'danger'}">${s.status || 'active'}</span>
        </div>`).join("");
  } catch {}
}

// ============================================================
// Manage Complaints
// ============================================================
async function loadAdminComplaints() {
  const list = document.getElementById("admin-complaints-list");
  if (!list) return;
  try {
    const q = query(collection(db, "complaints"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    allComplaints = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAdminComplaints();
  } catch { list.innerHTML = `<div class="empty-state" style="padding:40px"><p>Could not load complaints</p></div>`; }
}

function renderAdminComplaints() {
  const list = document.getElementById("admin-complaints-list");
  if (!list) return;
  let filtered = allComplaints;
  if (complaintsFilter !== "all") filtered = filtered.filter(c => c.status === complaintsFilter);
  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty-state" style="padding:40px"><div class="empty-icon">📭</div><h3>No complaints found</h3></div>`;
    return;
  }
  list.innerHTML = filtered.map(c => {
    const catClass = `cat-${(c.category || "other").toLowerCase()}`;
    const statusBadge = c.status === "resolved" ? "success" : c.status === "in review" ? "info" : "warning";
    return `
      <div class="admin-complaint-card" id="card-${c.id}">
        <div class="accard-header">
          <div class="accard-title">${c.title || "Untitled"}</div>
          <div style="display:flex;gap:6px;align-items:center">
            <span class="badge ${catClass}">${c.category || "Other"}</span>
            <span class="badge badge-${statusBadge}">${c.status || "pending"}</span>
            ${c.duplicate ? `<span class="badge badge-warning">🔁 Dup</span>` : ""}
          </div>
        </div>
        <div class="accard-meta">
          <span>👤 ${c.anonymous ? "Anonymous" : c.authorName || "Student"}</span>
          <span>⚡ ${c.priority || "medium"}</span>
          <span>🕐 ${timeAgo(c.createdAt)}</span>
        </div>
        <div class="accard-desc">${c.description || ""}</div>
        ${c.aiSummary ? `<div style="font-size:12px;color:var(--primary-light);margin-bottom:10px;padding:8px 10px;background:rgba(212,175,55,0.1);border-radius:var(--radius-md)">🤖 ${c.aiSummary}</div>` : ""}
        ${c.adminReply ? `<div style="font-size:12px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.25);padding:8px 12px;border-radius:var(--radius-md);margin-bottom:10px;color:var(--primary-light)">✅ Reply: ${c.adminReply}</div>` : ""}
        <div class="accard-actions">
          <select class="status-select" onchange="updateStatus('${c.id}', this.value)">
            <option value="pending" ${c.status === 'pending' ? 'selected' : ''}>⏳ Pending</option>
            <option value="in review" ${c.status === 'in review' ? 'selected' : ''}>🔍 In Review</option>
            <option value="resolved" ${c.status === 'resolved' ? 'selected' : ''}>✅ Resolved</option>
          </select>
          <div class="reply-input-row">
            <input type="text" class="reply-input" id="reply-${c.id}" placeholder="Write reply to student..." value="${c.adminReply || ''}" />
            <button class="btn btn-primary btn-sm" onclick="sendReply('${c.id}')">Send</button>
          </div>
        </div>
      </div>`;
  }).join("");
}

window.filterAdminComplaints = function (status) {
  complaintsFilter = status;
  renderAdminComplaints();
};

window.updateStatus = async function (id, status) {
  try {
    await updateDoc(doc(db, "complaints", id), { status });
    showToast(`Status updated to "${status}"`, "success");
    const c = allComplaints.find(x => x.id === id);
    if (c) c.status = status;
    renderAdminComplaints();
  } catch { showToast("Failed to update status", "error"); }
};

window.sendReply = async function (id) {
  const reply = document.getElementById(`reply-${id}`)?.value.trim();
  if (!reply) { showToast("Type a reply first", "warning"); return; }
  try {
    await updateDoc(doc(db, "complaints", id), { adminReply: reply, status: "in review" });
    showToast("Reply sent! ✅", "success");
    const c = allComplaints.find(x => x.id === id);
    if (c) { c.adminReply = reply; c.status = "in review"; }
    renderAdminComplaints();
  } catch { showToast("Failed to send reply", "error"); }
};

// ============================================================
// Events
// ============================================================
async function loadAdminEvents() {
  const list = document.getElementById("admin-events-list");
  if (!list) return;
  try {
    const q = query(collection(db, "events"), orderBy("date", "desc"), limit(5));
    const snap = await getDocs(q);
    list.innerHTML = snap.empty
      ? `<div class="empty-state" style="padding:24px 0"><p>No events posted yet</p></div>`
      : snap.docs.map(d => {
          const ev = d.data();
          const date = ev.date?.toDate ? ev.date.toDate() : new Date(ev.date);
          const typeIcon = { event: "🎉", notice: "📢", workshop: "🛠️", holiday: "🏖️" };
          return `
            <div class="admin-event-item">
              <div class="admin-item-icon">${typeIcon[ev.type] || "📅"}</div>
              <div class="admin-item-info">
                <div class="admin-item-title">${ev.title}</div>
                <div class="admin-item-meta">${formatDate(ev.date)} · ${ev.venue || "Campus"}</div>
              </div>
            </div>`;
        }).join("");
  } catch {}
}

window.postEvent = async function (e) {
  e.preventDefault();
  try {
    await addDoc(collection(db, "events"), {
      title: document.getElementById("ae-title").value.trim(),
      description: document.getElementById("ae-desc").value.trim(),
      type: document.getElementById("ae-type").value,
      venue: document.getElementById("ae-venue").value.trim(),
      date: new Date(document.getElementById("ae-date").value),
      postedBy: user.name, postedById: user.id,
      createdAt: serverTimestamp()
    });
    showToast("Event posted! 📅", "success");
    e.target.reset();
    loadAdminEvents();
  } catch { showToast("Failed to post event", "error"); }
};

// ============================================================
// Polls
// ============================================================
async function loadAdminPolls() {
  const list = document.getElementById("admin-polls-list");
  if (!list) return;
  try {
    const q = query(collection(db, "polls"), orderBy("createdAt", "desc"), limit(5));
    const snap = await getDocs(q);
    list.innerHTML = snap.empty
      ? `<div class="empty-state" style="padding:24px 0"><p>No polls yet</p></div>`
      : snap.docs.map(d => {
          const p = d.data();
          const total = (p.options || []).reduce((s, o) => s + (o.votes || 0), 0);
          return `
            <div class="admin-poll-item">
              <div class="admin-item-icon">📊</div>
              <div class="admin-item-info">
                <div class="admin-item-title">${p.question}</div>
                <div class="admin-item-meta">👥 ${total} votes · ${p.options?.length || 0} options · <span class="badge badge-${p.active ? 'success' : 'muted'}" style="font-size:10px">${p.active ? 'Active' : 'Closed'}</span></div>
              </div>
            </div>`;
        }).join("");
  } catch {}
}

window.addPollOpt = function () {
  const container = document.getElementById("ap-options-container");
  const n = container.querySelectorAll(".ap-option").length + 1;
  const inp = document.createElement("input");
  inp.type = "text"; inp.className = "form-input ap-option";
  inp.placeholder = `Option ${n}`; inp.style.marginBottom = "8px";
  container.appendChild(inp);
};

window.createPoll = async function (e) {
  e.preventDefault();
  const options = Array.from(document.querySelectorAll(".ap-option"))
    .map(i => ({ text: i.value.trim(), votes: 0 })).filter(o => o.text);
  if (options.length < 2) { showToast("Need at least 2 options", "warning"); return; }
  const endInput = document.getElementById("ap-end").value;
  try {
    await addDoc(collection(db, "polls"), {
      question: document.getElementById("ap-question").value.trim(),
      options, active: true, voters: [],
      endDate: endInput ? new Date(endInput) : null,
      createdBy: user.id, createdByName: user.name,
      createdAt: serverTimestamp()
    });
    showToast("Poll created! 📊", "success");
    e.target.reset();
    loadAdminPolls();
  } catch { showToast("Failed to create poll", "error"); }
};

// ============================================================
// SOS Alerts
// ============================================================
async function loadAdminSOS() {
  const list = document.getElementById("admin-sos-full");
  if (!list) return;
  try {
    const q = query(collection(db, "sos_alerts"), orderBy("createdAt", "desc"), limit(20));
    const snap = await getDocs(q);
    if (snap.empty) {
      list.innerHTML = `<div class="empty-state" style="padding:60px"><div class="empty-icon">✅</div><h3>No SOS alerts</h3><p>All clear!</p></div>`;
      return;
    }
    list.innerHTML = snap.docs.map(d => {
      const s = d.data();
      return `
        <div class="sos-admin-card ${s.status === 'resolved' ? 'resolved' : ''}">
          <div style="font-size:28px">${s.status === 'resolved' ? '✅' : '🆘'}</div>
          <div class="sos-admin-info">
            <div class="sos-admin-name">${s.senderName || "Student"}</div>
            <div class="sos-admin-detail">📍 ${s.location || "Unknown location"}</div>
            <div class="sos-admin-detail">📱 Contact: ${s.contactNumber ? `+91 ${s.contactNumber}` : "N/A"} (${s.contactName || "—"})</div>
            <div class="sos-admin-detail">🕐 ${formatDate(s.createdAt)}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
            <span class="badge badge-${s.status === 'resolved' ? 'success' : 'danger'}">${s.status || 'active'}</span>
            ${s.status !== 'resolved' ? `<button class="btn btn-success btn-sm" onclick="markSOSResolved('${d.id}')">Mark Resolved</button>` : ""}
          </div>
        </div>`;
    }).join("");
  } catch {}
}

window.markSOSResolved = async function (id) {
  try {
    await updateDoc(doc(db, "sos_alerts", id), { status: "resolved" });
    showToast("Marked as resolved ✅", "success");
    loadAdminSOS();
  } catch { showToast("Failed to update", "error"); }
};

// ============================================================
// Section Navigation
// ============================================================
const sections = ["analytics-section", "complaints-section", "events-section", "polls-section", "sos-section"];
const sectionTitles = {
  "analytics-section": ["Analytics Dashboard", "Real-time campus overview"],
  "complaints-section": ["Manage Complaints", "Reply and update complaint status"],
  "events-section": ["Events & Notices", "Post campus events and announcements"],
  "polls-section": ["Polls & Voting", "Create and manage campus polls"],
  "sos-section": ["SOS Alerts", "Monitor emergency alerts"]
};

window.showSection = function (id) {
  sections.forEach(s => { const el = document.getElementById(s); if (el) el.style.display = "none"; });
  const target = document.getElementById(id);
  if (target) target.style.display = "block";
  const titles = sectionTitles[id] || ["Dashboard", ""];
  document.getElementById("admin-page-title").textContent = titles[0];
  document.getElementById("admin-page-sub").textContent = titles[1];
  document.querySelectorAll(".nav-item").forEach(el => el.classList.remove("selected"));
};

// ============================================================
// Sidebar / Nav
// ============================================================
window.toggleSidebar = function () {
  document.querySelector(".sidebar")?.classList.toggle("open");
  document.querySelector(".sidebar-backdrop")?.classList.toggle("active");
};
document.querySelector(".sidebar-backdrop")?.addEventListener("click", () => {
  document.querySelector(".sidebar")?.classList.remove("open");
  document.querySelector(".sidebar-backdrop")?.classList.remove("active");
});
