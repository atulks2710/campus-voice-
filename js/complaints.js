import { db, getCurrentUser, initSidebar, showToast, callAI, timeAgo, formatDate } from "./firebase-config.js";
import {
  collection, addDoc, getDocs, query, orderBy, where,
  serverTimestamp, doc, updateDoc
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const user = getCurrentUser();
if (!user) throw new Error("redirect");
initSidebar();

let allComplaints = [];
let currentFilter = "all";
let currentStatusFilter = "all";

loadComplaints();

// Char counter
document.getElementById("c-description")?.addEventListener("input", function () {
  document.getElementById("desc-count").textContent = this.value.length;
});

async function loadComplaints() {
  const grid = document.getElementById("complaints-grid");
  grid.innerHTML = `<div class="loading-placeholder"><div class="spinner"></div><p>Loading...</p></div>`;
  try {
    const q = query(collection(db, "complaints"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    allComplaints = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderComplaints();
  } catch (e) {
    console.error(e);
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:60px"><div class="empty-icon">⚠️</div><p>Could not load. Make sure Firestore is set up.</p></div>`;
  }
}

function renderComplaints() {
  const grid = document.getElementById("complaints-grid");
  let filtered = [...allComplaints];
  if (currentFilter !== "all") filtered = filtered.filter(c => c.category === currentFilter);
  if (currentStatusFilter !== "all") filtered = filtered.filter(c => c.status === currentStatusFilter);
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:60px"><div class="empty-icon">📭</div><h3>No complaints found</h3></div>`;
    return;
  }
  grid.innerHTML = "";
  filtered.forEach(c => {
    const catClass = `cat-${(c.category || "other").toLowerCase()}`;
    const statusBadge = c.status === "resolved" ? "success" : c.status === "in review" ? "info" : "warning";
    grid.innerHTML += `
      <div class="complaint-card priority-${c.priority || 'medium'}" onclick="viewComplaint('${c.id}')">
        <div class="complaint-card-header">
          <div class="complaint-card-title">${c.title || "Untitled"}</div>
          <span class="badge ${catClass}">${c.category || "Other"}</span>
        </div>
        <div class="complaint-card-desc">${c.description || ""}</div>
        <div class="complaint-card-footer">
          <div class="complaint-card-meta">
            <span class="badge badge-${statusBadge}">${c.status || "pending"}</span>
            <span class="priority-badge ${c.priority || 'medium'}">${c.priority || 'medium'}</span>
            ${c.duplicate ? `<span class="badge badge-warning">🔁 Duplicate</span>` : ""}
          </div>
          <div class="complaint-anon">${c.anonymous ? "👤 Anonymous" : `👤 ${c.authorName || "Student"}`} · ${timeAgo(c.createdAt)}</div>
        </div>
      </div>`;
  });
}

window.filterComplaints = function (filter, btn) {
  currentFilter = filter;
  document.querySelectorAll(".filter-chips .chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  renderComplaints();
};
window.filterByStatus = function (status) {
  currentStatusFilter = status;
  renderComplaints();
};

window.openModal = function () {
  document.getElementById("complaint-modal").classList.add("active");
  document.getElementById("ai-result-box").style.display = "none";
};
window.closeModal = function () {
  document.getElementById("complaint-modal").classList.remove("active");
  document.getElementById("complaint-form").reset();
  document.getElementById("desc-count").textContent = "0";
};

window.submitComplaint = async function (e) {
  e.preventDefault();
  const title = document.getElementById("c-title").value.trim();
  const description = document.getElementById("c-description").value.trim();
  const manualCategory = document.getElementById("c-category").value;
  const anonymous = document.getElementById("c-anonymous").checked;
  const priority = document.querySelector('input[name="priority"]:checked')?.value || "medium";

  const btn = document.getElementById("submit-complaint-btn");
  btn.disabled = true;
  document.getElementById("submit-complaint-text").style.display = "none";
  document.getElementById("submit-complaint-spinner").style.display = "inline-block";

  const aiResultBox = document.getElementById("ai-result-box");
  aiResultBox.style.display = "block";
  aiResultBox.innerHTML = `<div style="display:flex;align-items:center;gap:8px"><div class="spinner" style="width:16px;height:16px;border-width:2px"></div><span>🤖 AI analyzing your complaint...</span></div>`;

  let category = manualCategory;
  let aiSummary = "";
  let isDuplicate = false;

  try {
    if (!category) {
      const catPrompt = `Categorize this campus complaint into exactly one: Hostel, Transport, Academics, Ragging, Infrastructure, Other.\nTitle: ${title}\nDescription: ${description}\nReply with ONLY the category name.`;
      const result = await callAI(catPrompt);
      category = result.replace(/[^a-zA-Z]/g, "").trim();
      const valid = ["Hostel","Transport","Academics","Ragging","Infrastructure","Other"];
      if (!valid.includes(category)) category = "Other";
    }

    if (description.length > 150) {
      aiSummary = await callAI(`Summarize in 1 sentence: ${description}`);
    }

    const existing = allComplaints.filter(c => c.category === category).slice(0, 5);
    if (existing.length > 0) {
      const dupPrompt = `Is this complaint a duplicate? New: "${title}"\nExisting: ${existing.map(c => c.title).join(", ")}\nAnswer YES or NO only.`;
      const dupResult = await callAI(dupPrompt);
      isDuplicate = dupResult.toUpperCase().startsWith("YES");
    }

    aiResultBox.innerHTML = `
      <h4>🤖 AI Analysis Complete</h4>
      <div><strong>Category:</strong> ${category}</div>
      ${aiSummary ? `<div><strong>Summary:</strong> ${aiSummary}</div>` : ""}
      <div style="margin-top:6px;color:${isDuplicate ? 'var(--warning)' : 'var(--success)'}">${isDuplicate ? "⚠️ Similar complaint exists — still submitted" : "✅ No duplicate found"}</div>`;
  } catch {
    category = category || "Other";
    aiResultBox.innerHTML = `<div style="color:var(--text-muted);font-size:12px">🤖 AI skipped (add Groq key for smart features)</div>`;
  }

  try {
    await addDoc(collection(db, "complaints"), {
      title, description, category, priority, anonymous,
      aiSummary: aiSummary || "",
      duplicate: isDuplicate,
      status: "pending",
      userId: user.id,
      authorName: anonymous ? "Anonymous" : user.name,
      createdAt: serverTimestamp(),
      adminReply: ""
    });
    showToast("Complaint submitted! 🎉", "success");
    closeModal();
    loadComplaints();
  } catch (err) {
    console.error(err);
    showToast("Failed to submit complaint", "error");
  } finally {
    btn.disabled = false;
    document.getElementById("submit-complaint-text").style.display = "inline";
    document.getElementById("submit-complaint-spinner").style.display = "none";
  }
};

window.viewComplaint = function (id) {
  const c = allComplaints.find(x => x.id === id);
  if (!c) return;
  const catClass = `cat-${(c.category || "other").toLowerCase()}`;
  document.getElementById("view-modal-title").textContent = c.title || "Complaint";
  document.getElementById("view-modal-body").innerHTML = `
    <div class="detail-row"><span class="detail-label">Category</span><span class="detail-value"><span class="badge ${catClass}">${c.category || "Other"}</span></span></div>
    <div class="detail-row"><span class="detail-label">Status</span><span class="detail-value"><span class="badge badge-${c.status === 'resolved' ? 'success' : c.status === 'in review' ? 'info' : 'warning'}">${c.status || 'pending'}</span></span></div>
    <div class="detail-row"><span class="detail-label">Priority</span><span class="detail-value"><span class="priority-badge ${c.priority || 'medium'}">${c.priority || 'medium'}</span></span></div>
    <div class="detail-row"><span class="detail-label">Author</span><span class="detail-value">${c.anonymous ? "👤 Anonymous" : c.authorName || "Student"}</span></div>
    <div class="detail-row"><span class="detail-label">Date</span><span class="detail-value">${formatDate(c.createdAt)}</span></div>
    <hr class="divider"/>
    <p style="font-size:14px;color:var(--text-secondary);line-height:1.7">${c.description || ""}</p>
    ${c.aiSummary ? `<div style="margin-top:12px;padding:12px;background:rgba(212,175,55,0.1);border-radius:var(--radius-md)"><strong style="font-size:12px;color:var(--primary-light)">🤖 AI Summary</strong><p style="font-size:13px;margin-top:4px">${c.aiSummary}</p></div>` : ""}
    ${c.adminReply ? `<div style="margin-top:12px;padding:12px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.25);border-radius:var(--radius-md)"><div style="font-size:11px;font-weight:700;color:var(--primary-light);margin-bottom:6px">📨 Admin Response</div><p style="font-size:14px">${c.adminReply}</p></div>` : ""}
  `;
  document.getElementById("view-modal").classList.add("active");
};
window.closeViewModal = function () { document.getElementById("view-modal").classList.remove("active"); };

document.getElementById("complaint-modal")?.addEventListener("click", e => { if (e.target === document.getElementById("complaint-modal")) closeModal(); });
document.getElementById("view-modal")?.addEventListener("click", e => { if (e.target === document.getElementById("view-modal")) closeViewModal(); });

window.toggleSidebar = function () {
  document.querySelector(".sidebar")?.classList.toggle("open");
  document.querySelector(".sidebar-backdrop")?.classList.toggle("active");
};
