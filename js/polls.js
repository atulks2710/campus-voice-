import { db, getCurrentUser, initSidebar, showToast } from "./firebase-config.js";
import {
  collection, addDoc, getDocs, query, orderBy, where,
  serverTimestamp, doc, getDoc, updateDoc, arrayUnion
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const user = getCurrentUser();
if (!user) throw new Error("redirect");
initSidebar();
if (user.role !== "student") document.getElementById("admin-create-poll").style.display = "flex";

let allPolls = [];
let selectedVotes = {};

loadPolls();

async function loadPolls() {
  const grid = document.getElementById("polls-grid");
  try {
    const q = query(collection(db, "polls"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    allPolls = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderPolls();
  } catch {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:60px"><div class="empty-icon">📊</div><p>Could not load polls</p></div>`;
  }
}

function renderPolls() {
  const grid = document.getElementById("polls-grid");
  if (allPolls.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:60px"><div class="empty-icon">📊</div><h3>No polls yet</h3><p>Admin will create polls soon.</p></div>`;
    return;
  }
  grid.innerHTML = "";
  allPolls.forEach(poll => {
    const votedKey = `voted_${poll.id}`;
    const hasVoted = (poll.voters || []).includes(user.id) || localStorage.getItem(votedKey);
    const total = (poll.options || []).reduce((s, o) => s + (o.votes || 0), 0);
    const isEnded = poll.endDate && (poll.endDate?.toDate ? poll.endDate.toDate() : new Date(poll.endDate)) < new Date();
    const showResults = hasVoted || isEnded;

    if (showResults) {
      const maxVotes = Math.max(...(poll.options || []).map(o => o.votes || 0));
      grid.innerHTML += `
        <div class="poll-card">
          <div class="poll-card-header">
            <div class="poll-question-text">${poll.question}</div>
            <span class="badge ${isEnded ? 'badge-danger' : 'badge-success'}">${isEnded ? 'Ended' : 'Active'}</span>
          </div>
          ${(poll.options || []).map(opt => {
            const pct = total > 0 ? Math.round(((opt.votes || 0) / total) * 100) : 0;
            const isWinner = (opt.votes || 0) === maxVotes && maxVotes > 0;
            return `<div class="poll-option ${isWinner ? 'winner' : ''}">
              <div class="poll-option-label">
                <span class="poll-option-text">${isWinner ? '🏆 ' : ''}${opt.text}</span>
                <span class="poll-option-pct">${pct}%</span>
              </div>
              <div class="poll-option-bar"><div class="poll-option-fill" style="width:${pct}%"></div></div>
            </div>`;
          }).join("")}
          <div class="poll-action-row">
            <span class="poll-total-votes">👥 ${total} votes total</span>
            ${hasVoted ? `<span style="font-size:12px;color:var(--success);font-weight:600">✅ You voted</span>` : ""}
          </div>
        </div>`;
    } else {
      grid.innerHTML += `
        <div class="poll-card">
          <div class="poll-card-header">
            <div class="poll-question-text">${poll.question}</div>
            <span class="badge badge-success">Active</span>
          </div>
          <div class="poll-vote-options" id="vote-opts-${poll.id}">
            ${(poll.options || []).map((opt, i) => `
              <button type="button" class="poll-vote-opt-btn" onclick="selectVote('${poll.id}', ${i})" data-poll="${poll.id}" data-opt="${i}">
                <div class="opt-radio"></div>${opt.text}
              </button>`).join("")}
          </div>
          <button class="btn btn-primary btn-full" onclick="castVote('${poll.id}')">🗳️ Cast Vote</button>
          <div class="poll-action-row" style="margin-top:10px;padding-top:10px">
            <span class="poll-total-votes">👥 ${total} votes so far</span>
          </div>
        </div>`;
    }
  });
}

window.selectVote = function (pollId, optIdx) {
  selectedVotes[pollId] = optIdx;
  document.querySelectorAll(`[data-poll="${pollId}"]`).forEach((btn, i) => btn.classList.toggle("selected", i === optIdx));
};

window.castVote = async function (pollId) {
  const optIdx = selectedVotes[pollId];
  if (optIdx === undefined) { showToast("Please select an option first!", "warning"); return; }
  const pollRef = doc(db, "polls", pollId);
  const snap = await getDoc(pollRef);
  if (!snap.exists()) return;
  const data = snap.data();
  if ((data.voters || []).includes(user.id)) { showToast("You already voted!", "warning"); return; }
  const newOptions = [...(data.options || [])];
  newOptions[optIdx] = { ...newOptions[optIdx], votes: (newOptions[optIdx].votes || 0) + 1 };
  try {
    await updateDoc(pollRef, { options: newOptions, voters: arrayUnion(user.id) });
    localStorage.setItem(`voted_${pollId}`, "1");
    showToast("Vote cast! 🗳️", "success");
    loadPolls();
  } catch { showToast("Failed to cast vote", "error"); }
};

window.openPollModal = function () { document.getElementById("poll-modal").classList.add("active"); };
window.closePollModal = function () { document.getElementById("poll-modal").classList.remove("active"); };
window.addPollOption = function () {
  const container = document.getElementById("poll-options-container");
  const count = container.querySelectorAll(".poll-option-input").length + 1;
  const inp = document.createElement("input");
  inp.type = "text"; inp.className = "form-input poll-option-input";
  inp.placeholder = `Option ${count}`; inp.style.marginBottom = "8px";
  container.appendChild(inp);
};

window.submitPoll = async function (e) {
  e.preventDefault();
  const question = document.getElementById("p-question").value.trim();
  const endInput = document.getElementById("p-end").value;
  const options = Array.from(document.querySelectorAll(".poll-option-input"))
    .map(i => ({ text: i.value.trim(), votes: 0 }))
    .filter(o => o.text);
  if (options.length < 2) { showToast("Add at least 2 options", "warning"); return; }
  try {
    await addDoc(collection(db, "polls"), {
      question, options, active: true,
      endDate: endInput ? new Date(endInput) : null,
      voters: [], createdBy: user.id, createdByName: user.name,
      createdAt: serverTimestamp()
    });
    showToast("Poll created! 📊", "success");
    closePollModal();
    loadPolls();
  } catch { showToast("Failed to create poll", "error"); }
};

document.getElementById("poll-modal")?.addEventListener("click", e => { if (e.target === document.getElementById("poll-modal")) closePollModal(); });
window.toggleSidebar = function () {
  document.querySelector(".sidebar")?.classList.toggle("open");
  document.querySelector(".sidebar-backdrop")?.classList.toggle("active");
};
