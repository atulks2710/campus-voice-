import { db, getCurrentUser, initSidebar, showToast, timeAgo } from "./firebase-config.js";
import {
  collection, addDoc, getDocs, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const user = getCurrentUser();
if (!user) throw new Error("redirect");
initSidebar();

let allItems = [];
let currentTab = "lost";
let searchTerm = "";
let catFilter = "all";
const catIcons = { electronics: "💻", documents: "📄", accessories: "👜", clothing: "👕", books: "📚", other: "📦" };

loadItems();

async function loadItems() {
  const grid = document.getElementById("lf-grid");
  grid.innerHTML = `<div class="loading-placeholder"><div class="spinner"></div><p>Loading...</p></div>`;
  try {
    const q = query(collection(db, "lostfound"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    allItems = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderItems();
  } catch {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:60px"><p>Could not load items</p></div>`;
  }
}

function renderItems() {
  const grid = document.getElementById("lf-grid");
  let filtered = allItems.filter(i => i.status === currentTab);
  if (catFilter !== "all") filtered = filtered.filter(i => i.category === catFilter);
  if (searchTerm) filtered = filtered.filter(i =>
    i.name?.toLowerCase().includes(searchTerm) ||
    i.description?.toLowerCase().includes(searchTerm) ||
    i.location?.toLowerCase().includes(searchTerm)
  );
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:60px"><div class="empty-icon">${currentTab === 'lost' ? '🔴' : '🟢'}</div><h3>No ${currentTab} items</h3><p>Be the first to post!</p></div>`;
    return;
  }
  grid.innerHTML = "";
  filtered.forEach(item => {
    grid.innerHTML += `
      <div class="lf-card">
        <div class="lf-card-type-bar ${item.status}"></div>
        <div class="lf-card-body">
          <div class="lf-card-header">
            <div class="lf-cat-icon">${catIcons[item.category] || "📦"}</div>
            <div>
              <div class="lf-item-name">${item.name}</div>
              ${item.location ? `<div class="lf-item-loc">📍 ${item.location}</div>` : ""}
            </div>
          </div>
          <div class="lf-item-desc">${item.description}</div>
          ${item.contact ? `<div style="font-size:12px;color:var(--text-muted);margin-top:6px">📞 ${item.contact}</div>` : ""}
        </div>
        <div class="lf-card-footer">
          <span>👤 ${item.authorName || "Student"}</span>
          <span>🕐 ${timeAgo(item.createdAt)}</span>
        </div>
      </div>`;
  });
}

window.switchLFTab = function (tab) {
  currentTab = tab;
  document.getElementById("tab-lost").classList.toggle("active", tab === "lost");
  document.getElementById("tab-found").classList.toggle("active", tab === "found");
  renderItems();
};
window.searchItems = function (val) { searchTerm = val.toLowerCase(); renderItems(); };
window.filterByCategory = function (cat) { catFilter = cat; renderItems(); };
window.openLFModal = function () { document.getElementById("lf-modal").classList.add("active"); };
window.closeLFModal = function () { document.getElementById("lf-modal").classList.remove("active"); document.getElementById("lf-form").reset(); };

window.submitLFItem = async function (e) {
  e.preventDefault();
  const status = document.querySelector('input[name="lf-type"]:checked').value;
  try {
    await addDoc(collection(db, "lostfound"), {
      name: document.getElementById("lf-name").value.trim(),
      description: document.getElementById("lf-desc").value.trim(),
      category: document.getElementById("lf-category").value,
      location: document.getElementById("lf-location").value.trim(),
      contact: document.getElementById("lf-contact").value.trim(),
      status,
      userId: user.id,
      authorName: user.name,
      createdAt: serverTimestamp()
    });
    showToast("Item posted! 🎉", "success");
    closeLFModal();
    loadItems();
  } catch { showToast("Failed to post item", "error"); }
};

document.getElementById("lf-modal")?.addEventListener("click", e => { if (e.target === document.getElementById("lf-modal")) closeLFModal(); });
window.toggleSidebar = function () {
  document.querySelector(".sidebar")?.classList.toggle("open");
  document.querySelector(".sidebar-backdrop")?.classList.toggle("active");
};
