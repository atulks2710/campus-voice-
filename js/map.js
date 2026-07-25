import { db, getCurrentUser, initSidebar } from "./firebase-config.js";

const user = getCurrentUser();
if (!user) throw new Error("redirect");
initSidebar();

const locations = [
  { id: 1, name: "Main Block", icon: "🏛️", cat: "academic", desc: "Administrative offices & Principal's chamber", x: 48, y: 38 },
  { id: 2, name: "Library", icon: "📚", cat: "academic", desc: "Central library with digital resources & reading rooms", x: 62, y: 28 },
  { id: 3, name: "CS Department", icon: "💻", cat: "academic", desc: "Computer Science labs and classrooms", x: 35, y: 52 },
  { id: 4, name: "Boys Hostel", icon: "🏠", cat: "hostel", desc: "Block A, B, C — student accommodation", x: 20, y: 65 },
  { id: 5, name: "Girls Hostel", icon: "🏠", cat: "hostel", desc: "Block D, E — women's accommodation", x: 75, y: 65 },
  { id: 6, name: "Canteen", icon: "🍽️", cat: "amenity", desc: "Main canteen — breakfast, lunch & dinner served daily", x: 50, y: 58 },
  { id: 7, name: "Sports Ground", icon: "⚽", cat: "sports", desc: "Football, cricket, and athletics track", x: 25, y: 30 },
  { id: 8, name: "Health Center", icon: "🏥", cat: "medical", desc: "Campus medical center — open 24/7 for emergencies", x: 70, y: 45 },
  { id: 9, name: "ATM & Bank", icon: "🏦", cat: "amenity", desc: "SBI ATM and banking services on campus", x: 55, y: 72 },
  { id: 10, name: "Auditorium", icon: "🎭", cat: "academic", desc: "Events, seminars & cultural programs", x: 40, y: 18 },
  { id: 11, name: "Parking", icon: "🅿️", cat: "amenity", desc: "Two-wheeler and four-wheeler parking", x: 10, y: 48 },
  { id: 12, name: "Indoor Gym", icon: "💪", cat: "sports", desc: "Fitness center and indoor sports facility", x: 82, y: 28 },
];

let currentCat = "all";
let searchTerm = "";

initMap();

function initMap() {
  renderMapVisual();
  renderLocationsList();
}

function renderMapVisual() {
  const container = document.getElementById("campus-map-iframe");
  container.innerHTML = `
    <div class="campus-map-visual" id="campus-map-visual">
      <div class="campus-map-grid"></div>
      <!-- Roads -->
      <div class="road" style="left:0;top:50%;width:100%;height:10px;transform:translateY(-50%)"></div>
      <div class="road" style="left:50%;top:0;width:10px;height:100%;transform:translateX(-50%)"></div>
      <div class="road" style="left:20%;top:20%;width:60%;height:7px;transform:rotate(-3deg);opacity:.6"></div>
      <div class="road" style="left:25%;top:62%;width:50%;height:7px;opacity:.6"></div>
      <!-- Campus outline -->
      <div style="position:absolute;left:8%;top:8%;width:84%;height:84%;border:2px dashed rgba(212,175,55,0.2);border-radius:16px;background:rgba(212,175,55,0.02)"></div>
      <!-- Pins -->
      ${locations.map(loc => `
        <div class="map-pin cat-${loc.cat}" style="left:${loc.x}%;top:${loc.y}%" onclick="selectLocation(${loc.id})" id="pin-${loc.id}" title="${loc.name}">
          <div class="pin-icon"><span>${loc.icon}</span></div>
          <div class="pin-label">${loc.name}</div>
        </div>`).join("")}
    </div>`;
}

function renderLocationsList() {
  const list = document.getElementById("locations-list");
  let filtered = locations;
  if (currentCat !== "all") filtered = filtered.filter(l => l.cat === currentCat);
  if (searchTerm) filtered = filtered.filter(l =>
    l.name.toLowerCase().includes(searchTerm) || l.desc.toLowerCase().includes(searchTerm)
  );
  list.innerHTML = filtered.map(loc => `
    <div class="location-item" id="loc-item-${loc.id}" onclick="selectLocation(${loc.id})">
      <div class="location-icon">${loc.icon}</div>
      <div>
        <div class="location-name">${loc.name}</div>
        <div class="location-cat">${loc.cat}</div>
      </div>
    </div>`).join("");
}

window.selectLocation = function (id) {
  const loc = locations.find(l => l.id === id);
  if (!loc) return;
  document.querySelectorAll(".location-item").forEach(el => el.classList.remove("active"));
  document.getElementById(`loc-item-${loc.id}`)?.classList.add("active");
  // Scroll into view on mobile
  document.getElementById(`loc-item-${loc.id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  // Show info card
  const card = document.getElementById("map-info-card");
  document.getElementById("map-info-icon").textContent = loc.icon;
  document.getElementById("map-info-name").textContent = loc.name;
  document.getElementById("map-info-desc").textContent = loc.desc;
  card.style.display = "block";
  // Highlight pin
  document.querySelectorAll(".map-pin").forEach(p => { p.style.zIndex = "5"; p.style.filter = ""; });
  const pin = document.getElementById(`pin-${id}`);
  if (pin) { pin.style.zIndex = "20"; pin.style.filter = "drop-shadow(0 0 12px rgba(212,175,55,0.85))"; setTimeout(() => pin.style.filter = "", 1800); }
};

window.filterMapCat = function (cat, btn) {
  currentCat = cat;
  document.querySelectorAll(".map-filter-chips .chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  renderLocationsList();
};

window.searchLocation = function (val) {
  searchTerm = val.toLowerCase();
  renderLocationsList();
};

window.toggleSidebar = function () {
  document.querySelector(".sidebar")?.classList.toggle("open");
  document.querySelector(".sidebar-backdrop")?.classList.toggle("active");
};
