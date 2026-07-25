import { db, getCurrentUser, initSidebar, showToast, timeAgo, sendWhatsAppSOS } from "./firebase-config.js";
import {
  collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const user = getCurrentUser();
if (!user) throw new Error("redirect");

initSidebar();
loadRegisteredContact();
loadRecentSOS();

// ============================================================
// WhatsApp Contact Registration
// ============================================================
function loadRegisteredContact() {
  const number = localStorage.getItem("cv_sos_number");
  const name = localStorage.getItem("cv_sos_contact_name");
  if (number) {
    document.getElementById("whatsapp-setup-card").style.display = "none";
    document.getElementById("registered-contact-card").style.display = "flex";
    document.getElementById("rc-name-display").textContent = name || "Emergency Contact";
    document.getElementById("rc-num-display").textContent = `+91 ${number}`;
  }
}

window.saveWhatsAppNumber = function () {
  const num = document.getElementById("whatsapp-number-input").value.trim();
  const name = document.getElementById("contact-name-input").value.trim();
  if (!num || num.length !== 10 || !/^\d+$/.test(num)) {
    showToast("Please enter a valid 10-digit mobile number", "error");
    document.getElementById("whatsapp-number-input").focus();
    return;
  }
  if (!name) {
    showToast("Please enter the contact name (e.g. Mom, Warden)", "warning");
    document.getElementById("contact-name-input").focus();
    return;
  }
  localStorage.setItem("cv_sos_number", num);
  localStorage.setItem("cv_sos_contact_name", name);
  showToast(`✅ Emergency contact saved: ${name}`, "success");
  loadRegisteredContact();
};

window.editContact = function () {
  localStorage.removeItem("cv_sos_number");
  localStorage.removeItem("cv_sos_contact_name");
  document.getElementById("registered-contact-card").style.display = "none";
  document.getElementById("whatsapp-setup-card").style.display = "flex";
};

// ============================================================
// SOS Button — sends WhatsApp message to registered number
// ============================================================
let sosTimer = null;

window.triggerSOS = async function () {
  const number = localStorage.getItem("cv_sos_number");
  if (!number) {
    showToast("⚠️ Please register your emergency WhatsApp number first!", "warning");
    document.getElementById("whatsapp-number-input")?.scrollIntoView({ behavior: "smooth" });
    return;
  }

  const btn = document.getElementById("sos-main-btn");
  btn.disabled = true;
  document.getElementById("sos-status").innerHTML = `<span style="color:var(--danger);font-weight:700">🔴 Getting your location & sending SOS...</span>`;

  // Try to get location
  let locationText = "Campus (location unavailable)";
  try {
    const pos = await new Promise((res, rej) =>
      navigator.geolocation.getCurrentPosition(res, rej, { timeout: 5000 })
    );
    locationText = `Lat: ${pos.coords.latitude.toFixed(5)}, Lng: ${pos.coords.longitude.toFixed(5)}`;
  } catch {
    locationText = "Campus (GPS not available)";
  }

  const contactName = localStorage.getItem("cv_sos_contact_name") || "Emergency Contact";

  // Build WhatsApp message URL
  const msg = encodeURIComponent(
    `🆘 *SOS ALERT — Campus Voice*\n\n` +
    `*Student Name:* ${user.name}\n` +
    `*Location:* ${locationText}\n` +
    `*Time:* ${new Date().toLocaleString("en-IN")}\n\n` +
    `⚠️ *${user.name} needs immediate help on campus!*\n` +
    `Please contact campus security or call 100 immediately.\n\n` +
    `_Sent via Campus Voice Emergency SOS_`
  );
  let num = number.replace(/[\s\-\(\)]/g, "");
  if (!num.startsWith("91")) num = "91" + num;
  const waURL = `https://wa.me/${num}?text=${msg}`;

  // Open WhatsApp
  window.open(waURL, "_blank");

  // Log to Firestore
  try {
    await addDoc(collection(db, "sos_alerts"), {
      userId: user.id,
      senderName: user.name,
      location: locationText,
      contactName,
      contactNumber: number,
      status: "active",
      createdAt: serverTimestamp()
    });
  } catch { /* silent */ }

  // Show confirmation modal
  document.getElementById("sos-confirm-details").innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px">
      <div>👤 <strong>${user.name}</strong></div>
      <div>📱 Sent to: <strong>${contactName}</strong> (+91 ${number})</div>
      <div>📍 <strong>${locationText}</strong></div>
      <div>🕐 <strong>${new Date().toLocaleTimeString("en-IN")}</strong></div>
    </div>`;
  document.getElementById("sos-wa-link").href = waURL;
  document.getElementById("sos-confirm-modal").classList.add("active");

  document.getElementById("sos-status").innerHTML = `<span style="color:var(--success)">✅ SOS sent to ${contactName} via WhatsApp!</span>`;

  loadRecentSOS();

  setTimeout(() => {
    btn.disabled = false;
  }, 10000); // prevent spam — 10 sec cooldown
};

window.closeSosModal = function () {
  document.getElementById("sos-confirm-modal").classList.remove("active");
};
document.getElementById("sos-confirm-modal")?.addEventListener("click", function (e) {
  if (e.target === this) closeSosModal();
});

// ============================================================
// Incident Report
// ============================================================
window.submitIncident = async function (e) {
  e.preventDefault();
  const type = document.getElementById("inc-type").value;
  const location = document.getElementById("inc-location").value.trim();
  const desc = document.getElementById("inc-desc").value.trim();
  if (!location) { showToast("Please enter the location", "warning"); return; }
  try {
    await addDoc(collection(db, "incidents"), {
      type, location, description: desc,
      userId: user.id,
      senderName: user.name,
      status: "open",
      createdAt: serverTimestamp()
    });
    showToast("Incident reported to admin! 🚨", "success");
    document.getElementById("inc-location").value = "";
    document.getElementById("inc-desc").value = "";
    loadRecentSOS();
  } catch { showToast("Failed to submit report. Check connection.", "error"); }
};

// ============================================================
// Recent SOS Alerts
// ============================================================
async function loadRecentSOS() {
  const list = document.getElementById("recent-sos-list");
  if (!list) return;
  try {
    const q = query(collection(db, "sos_alerts"), orderBy("createdAt", "desc"), limit(5));
    const snap = await getDocs(q);
    if (snap.empty) {
      list.innerHTML = `<div class="empty-state" style="padding:16px 0"><div class="empty-icon" style="font-size:28px">✅</div><p>All clear — no alerts</p></div>`;
      return;
    }
    list.innerHTML = "";
    snap.forEach(d => {
      const data = d.data();
      list.innerHTML += `
        <div class="sos-alert-item">
          <div class="sos-alert-dot ${data.status || 'active'}"></div>
          <div style="flex:1">
            <div style="font-size:13px;font-weight:600">${data.senderName || "Student"} sent SOS</div>
            <div style="font-size:12px;color:var(--text-muted)">📍 ${data.location || "Campus"}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:2px">${timeAgo(data.createdAt)}</div>
          </div>
          <span class="badge badge-${data.status === 'resolved' ? 'success' : 'danger'}">${data.status || "active"}</span>
        </div>`;
    });
  } catch { /* silent */ }
}

// ============================================================
// Call number
// ============================================================
window.callNumber = function (num) {
  window.location.href = `tel:${num}`;
};

// ============================================================
// Sidebar / Nav
// ============================================================
window.toggleSidebar = function () {
  document.querySelector(".sidebar")?.classList.toggle("open");
  document.querySelector(".sidebar-backdrop")?.classList.toggle("active");
};
