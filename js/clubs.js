import { db, getCurrentUser, initSidebar, showToast, timeAgo } from "./firebase-config.js";
import { collection, addDoc, getDocs, query, orderBy, where, serverTimestamp, limit } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const user = getCurrentUser();
if (!user) throw new Error("redirect");
initSidebar();
if (user.role !== "student") document.getElementById("admin-add-club").style.display = "flex";

let allClubs = [];
let catFilter = "all";
const catIcons = { tech: "💻", arts: "🎨", sports: "⚽", cultural: "🎭", social: "🌍" };

loadAnnouncements();
loadClubs();

async function loadAnnouncements() {
  const list = document.getElementById("announcements-list");
  try {
    const q = query(collection(db, "clubs"), where("type", "==", "announcement"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    if (snap.empty) { list.innerHTML = `<div style="color:var(--text-muted);font-size:13px;padding:8px 0">No announcements yet.</div>`; return; }
    list.innerHTML = "";
    snap.forEach(d => {
      const item = d.data();
      list.innerHTML += `
        <div class="announcement-card">
          <div class="ann-icon">${catIcons[item.category] || "📢"}</div>
          <div class="ann-content">
            <div class="ann-title">${item.name}</div>
            <div class="ann-desc">${item.description}</div>
            <div class="ann-meta">By ${item.postedBy || "Admin"} · ${timeAgo(item.createdAt)}</div>
          </div>
        </div>`;
    });
  } catch { list.innerHTML = `<div style="color:var(--text-muted);font-size:13px">No announcements</div>`; }
}

async function loadClubs() {
  const grid = document.getElementById("clubs-grid");
  try {
    const q = query(collection(db, "clubs"), where("type", "==", "club"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    if (!snap.empty) {
      allClubs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } else {
      // Default clubs
      allClubs = [
        { id: "1", name: "Tech Club", description: "Coding, hackathons, and tech enthusiasts.", category: "tech", contact: "techclub@campus.edu" },
        { id: "2", name: "Drama Society", description: "Theater, plays, and performing arts.", category: "arts", contact: "@drama_campus" },
        { id: "3", name: "Sports Council", description: "Football, cricket, and athletics.", category: "sports", contact: "sports@campus.edu" },
        { id: "4", name: "Cultural Club", description: "Celebrating diversity and cultural events.", category: "cultural", contact: "cultural@campus.edu" },
        { id: "5", name: "NSS", description: "National Service Scheme — community service.", category: "social", contact: "nss@campus.edu" },
        { id: "6", name: "Robotics Club", description: "Build robots and compete in national events.", category: "tech", contact: "robotics@campus.edu" },
      ];
    }
    renderClubs();
  } catch { renderDefaultClubs(); }
}

function renderDefaultClubs() {
  allClubs = [
    { id: "1", name: "Tech Club", description: "Coding & hackathons.", category: "tech", contact: "" },
    { id: "2", name: "Drama Society", description: "Theater & arts.", category: "arts", contact: "" },
    { id: "3", name: "Sports Council", description: "Sports & athletics.", category: "sports", contact: "" },
  ];
  renderClubs();
}

function renderClubs() {
  const grid = document.getElementById("clubs-grid");
  let filtered = catFilter === "all" ? allClubs : allClubs.filter(c => c.category === catFilter);
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:60px"><div class="empty-icon">🎭</div><h3>No clubs in this category</h3></div>`;
    return;
  }
  grid.innerHTML = "";
  filtered.forEach(club => {
    grid.innerHTML += `
      <div class="club-card ${club.category || 'tech'}">
        <div class="club-icon-wrap">${catIcons[club.category] || "🎭"}</div>
        <div class="club-name">${club.name}</div>
        <div class="club-desc">${club.description}</div>
        <div class="club-card-footer">
          <span class="badge badge-primary">${club.category}</span>
          ${club.contact ? `<a href="mailto:${club.contact}" class="btn btn-secondary btn-sm">📬 Contact</a>` : ""}
        </div>
      </div>`;
  });
}

window.filterClubs = function (cat, btn) {
  catFilter = cat;
  document.querySelectorAll(".filter-chips .chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  renderClubs();
};

window.openClubModal = function () { document.getElementById("club-modal").classList.add("active"); };
window.closeClubModal = function () { document.getElementById("club-modal").classList.remove("active"); document.getElementById("club-form").reset(); };

window.submitClub = async function (e) {
  e.preventDefault();
  try {
    await addDoc(collection(db, "clubs"), {
      type: document.getElementById("cl-type").value,
      name: document.getElementById("cl-name").value.trim(),
      description: document.getElementById("cl-desc").value.trim(),
      category: document.getElementById("cl-category").value,
      contact: document.getElementById("cl-contact").value.trim(),
      postedBy: user.name, postedById: user.id,
      createdAt: serverTimestamp()
    });
    showToast("Published! 🎉", "success");
    closeClubModal();
    loadAnnouncements();
    loadClubs();
  } catch { showToast("Failed to publish", "error"); }
};

document.getElementById("club-modal")?.addEventListener("click", e => { if (e.target === document.getElementById("club-modal")) closeClubModal(); });
window.toggleSidebar = function () {
  document.querySelector(".sidebar")?.classList.toggle("open");
  document.querySelector(".sidebar-backdrop")?.classList.toggle("active");
};
