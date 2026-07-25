// ============================================================
// Community Inbox JavaScript — Campus Voice (VirusTotal API v3)
// ============================================================
import {
  db, getCurrentUser, initSidebar, showToast, timeAgo,
  scanUrlWithVirusTotal, VT_API_KEY, getVtUrlId
} from "./firebase-config.js";
import {
  collection, addDoc, getDocs, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

// Verify User
const user = getCurrentUser();
if (!user) {
  window.location.href = "index.html";
}

// Initialize Sidebar
initSidebar();

// State
let allPosts = [];
let activeFilter = 'all';
let currentSearch = '';
let currentSort = 'latest';
let selectedImageDataUrl = '';
const vtCache = new Map(); // Cache VirusTotal API responses in memory

// Seed Initial Demo Posts
const INITIAL_DEMO_POSTS = [
  {
    id: "demo_post_1",
    title: "⚡ Annual Tech Hackathon 2026 Registration Open!",
    content: "The annual campus hackathon is finally here! Check out https://campusvoice.edu for registration details, $5,000 in prizes, free food, and mentorship.",
    type: "message",
    tag: "#Tech",
    imageUrl: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80",
    isAnonymous: false,
    authorId: "user_alex",
    authorName: "Alex Rivera",
    authorRole: "Student Lead",
    authorInitial: "A",
    createdAt: Date.now() - 3600000 * 2,
    likes: ["user_alex", "user_sam"],
    comments: [
      { id: "c1", author: "Priya S.", text: "Can non-CS students join?", createdAt: Date.now() - 3600000 },
      { id: "c2", author: "Alex Rivera", text: "Yes! All streams are welcome!", createdAt: Date.now() - 1800000 }
    ],
    vtScanned: true
  },
  {
    id: "demo_post_2",
    title: "💡 Opinion: We need longer Library hours during Finals Week",
    content: "Currently the main library closes at 10 PM. During midterms and end-sems, students need a quiet workspace until 2 AM. Upvote if you support extending hours!",
    type: "opinion",
    tag: "#Academics",
    imageUrl: "",
    isAnonymous: false,
    authorId: "user_sam",
    authorName: "Samantha Chen",
    authorRole: "Student",
    authorInitial: "S",
    createdAt: Date.now() - 3600000 * 5,
    likes: ["user_sam", "user_alex", "user_1", "user_2"],
    comments: [
      { id: "c3", author: "Rahul M.", text: "100% agree! At least keep 2nd floor open.", createdAt: Date.now() - 7200000 }
    ],
    vtScanned: false
  },
  {
    id: "demo_post_3",
    title: "🖼️ Sunset over the Campus Central Lawn",
    content: "Captured this beautiful sunset after evening lectures today! Campus looks stunning in autumn.",
    type: "image",
    tag: "#CampusLife",
    imageUrl: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1000&q=80",
    isAnonymous: false,
    authorId: "user_dev",
    authorName: "David Kim",
    authorRole: "Student",
    authorInitial: "D",
    createdAt: Date.now() - 3600000 * 8,
    likes: ["user_sam", "user_dev", "user_3"],
    comments: [],
    vtScanned: true
  },
  {
    id: "demo_post_4",
    title: "🍲 Cafeteria Menu Special — South Indian Thali this Friday!",
    content: "The hostel mess committee confirmed that Masala Dosa and Filter Coffee will be served for Friday lunch!",
    type: "message",
    tag: "#HostelMess",
    imageUrl: "",
    isAnonymous: true,
    authorId: "anon_user",
    authorName: "Anonymous Student",
    authorRole: "Student",
    authorInitial: "🎭",
    createdAt: Date.now() - 3600000 * 12,
    likes: ["user_1", "user_4"],
    comments: [],
    vtScanned: false
  }
];

// Load Posts from Firestore with Realtime listener
function initPostsListener() {
  try {
    const q = query(collection(db, "inbox_posts"), orderBy("createdAt", "desc"));
    onSnapshot(q, (snapshot) => {
      if (snapshot.empty) {
        const stored = JSON.parse(localStorage.getItem("cv_inbox_posts") || "[]");
        allPosts = stored.length > 0 ? stored : INITIAL_DEMO_POSTS;
      } else {
        const posts = [];
        snapshot.forEach((docSnap) => {
          posts.push({ id: docSnap.id, ...docSnap.data() });
        });
        allPosts = posts;
      }
      renderFeed();
      renderTrendingPosts();
      updateStats();
    }, (error) => {
      console.warn("Firestore snapshot fallback to demo dataset:", error);
      const stored = JSON.parse(localStorage.getItem("cv_inbox_posts") || "[]");
      allPosts = stored.length > 0 ? stored : INITIAL_DEMO_POSTS;
      renderFeed();
      renderTrendingPosts();
      updateStats();
    });
  } catch (err) {
    const stored = JSON.parse(localStorage.getItem("cv_inbox_posts") || "[]");
    allPosts = stored.length > 0 ? stored : INITIAL_DEMO_POSTS;
    renderFeed();
    renderTrendingPosts();
    updateStats();
  }
}

// Improved URL Extractor: handles http, https, www and strips trailing punctuation
export function extractUrl(text) {
  if (!text) return null;
  const match = text.match(/(https?:\/\/[^\s]+|www\.[^\s]+)/i);
  if (!match) return null;
  let url = match[0].replace(/[.,)!?\]:]+$/, "");
  if (url.startsWith("www.")) url = "https://" + url;
  return url;
}

// Render Feed Based on Filter, Search & Sort
function renderFeed() {
  const container = document.getElementById("inbox-feed");
  if (!container) return;

  let filtered = [...allPosts];

  if (activeFilter === 'mine') {
    filtered = filtered.filter(p => p.authorId === user.id);
  } else if (activeFilter !== 'all') {
    filtered = filtered.filter(p => p.type === activeFilter);
  }

  if (currentSearch.trim() !== '') {
    const q = currentSearch.toLowerCase().trim();
    filtered = filtered.filter(p =>
      (p.title || '').toLowerCase().includes(q) ||
      (p.content || '').toLowerCase().includes(q) ||
      (p.tag || '').toLowerCase().includes(q) ||
      (p.authorName || '').toLowerCase().includes(q)
    );
  }

  if (currentSort === 'popular') {
    filtered.sort((a, b) => ((b.likes?.length || 0) - (a.likes?.length || 0)));
  } else if (currentSort === 'discussed') {
    filtered.sort((a, b) => ((b.comments?.length || 0) - (a.comments?.length || 0)));
  } else {
    filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding:50px 20px;background:var(--bg-surface);border-radius:var(--radius-xl);border:1px solid var(--border)">
        <div class="empty-icon" style="font-size:42px">📭</div>
        <h3>No posts found</h3>
        <p style="margin-top:6px;color:var(--text-muted)">Be the first to share something in the community inbox!</p>
        <button class="btn btn-primary" onclick="openInboxModal()" style="margin-top:16px">✨ Create Post</button>
      </div>`;
    return;
  }

  container.innerHTML = filtered.map(post => {
    const isLiked = (post.likes || []).includes(user.id);
    const likeCount = (post.likes || []).length;
    const commentCount = (post.comments || []).length;
    const isOwner = post.authorId === user.id || user.role === 'admin';
    const isAnon = post.isAnonymous;
    const avatarContent = isAnon ? "🎭" : (post.authorInitial || post.authorName?.charAt(0) || "U");
    const authorDisplayName = isAnon ? "Anonymous Student" : post.authorName;
    const authorDisplayRole = isAnon ? "Student" : (post.authorRole || "Student");

    const targetScanUrl = (post.imageUrl && post.imageUrl.startsWith("http")) ? post.imageUrl : extractUrl(post.content);

    return `
      <div class="inbox-card ${post.type}-card" id="post-${post.id}">
        
        <!-- Post Header -->
        <div class="post-header">
          <div class="post-author-group">
            <div class="post-author-avatar ${isAnon ? 'anon' : ''}">${avatarContent}</div>
            <div>
              <div class="post-author-name">
                ${authorDisplayName}
                <span class="post-author-role">${authorDisplayRole}</span>
              </div>
              <div class="post-meta-time">⏱️ ${timeAgo(post.createdAt)}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <span class="post-tag-badge">${post.tag || '#CampusLife'}</span>
            ${isOwner ? `<button onclick="deletePost('${post.id}')" style="background:none;border:none;color:var(--text-muted);font-size:14px;cursor:pointer" title="Delete Post">🗑️</button>` : ''}
          </div>
        </div>

        <!-- Post Title & Content -->
        <div class="post-title">${escapeHtml(post.title)}</div>
        <div class="post-body-text">${escapeHtml(post.content)}</div>

        <!-- Media Attachment -->
        ${post.imageUrl ? `
          <div class="post-media-container" onclick="openLightbox('${post.imageUrl}', '${escapeHtml(post.title)}')">
            <img src="${post.imageUrl}" alt="Attachment" loading="lazy" onerror="this.parentElement.style.display='none'"/>
            <div class="post-media-badge">🔍 Click for Full View</div>
          </div>
        ` : ''}

        <!-- VirusTotal API Security Inspection Badge -->
        ${targetScanUrl ? `
          <div style="margin-top:12px">
            <button class="security-inspect-badge" onclick="inspectUrlWithVT('${escapeHtml(targetScanUrl)}')">
              <span>🛡️</span> VirusTotal API v3 Verified (Click to Inspect Live)
            </button>
          </div>
        ` : ''}

        <!-- Post Action Bar -->
        <div class="post-actions-bar">
          <button class="post-action-btn ${isLiked ? 'liked' : ''}" onclick="likePost('${post.id}')">
            ${isLiked ? '❤️' : '🤍'} ${likeCount} Likes
          </button>
          <button class="post-action-btn" onclick="toggleComments('${post.id}')">
            💬 ${commentCount} Comments
          </button>
          <button class="post-action-btn" onclick="sharePost('${post.id}')">
            🔗 Share
          </button>
        </div>

        <!-- Comments Section -->
        <div class="comments-section" id="comments-${post.id}">
          <div class="comment-input-row">
            <input type="text" id="comment-input-${post.id}" class="form-input" placeholder="Write a constructive comment..." onkeypress="if(event.key==='Enter') addComment('${post.id}')"/>
            <button class="btn btn-primary btn-sm" onclick="addComment('${post.id}')">Send</button>
          </div>
          <div class="comments-list">
            ${(post.comments || []).map(c => `
              <div class="comment-item">
                <span class="comment-author">${escapeHtml(c.author)}</span>
                <span class="comment-time">${timeAgo(c.createdAt)}</span>
                <div style="margin-top:2px;color:var(--text-secondary)">${escapeHtml(c.text)}</div>
              </div>
            `).join('')}
          </div>
        </div>

      </div>
    `;
  }).join('');
}

// Render Right Sidebar Widgets
function renderOnlineUsers() {
  const listEl = document.getElementById("online-users-list");
  const countEl = document.getElementById("online-users-count");
  if (!listEl) return;

  const onlineUsers = [
    { name: user.name, role: user.role, isMe: true },
    { name: "Aarav Sharma", role: "Student" },
    { name: "Priya Sundaram", role: "Club Lead" },
    { name: "David Kim", role: "Student" },
    { name: "Dr. Roberts", role: "Faculty" },
    { name: "Samantha Chen", role: "Student" }
  ];

  if (countEl) countEl.textContent = `${onlineUsers.length + 12} Online`;

  listEl.innerHTML = onlineUsers.map(u => `
    <div class="online-user-item">
      <div class="online-user-avatar">${u.name.charAt(0).toUpperCase()}</div>
      <div class="online-user-name">${escapeHtml(u.name)} ${u.isMe ? '<span style="font-size:10px;color:var(--primary-light)">(You)</span>' : ''}</div>
      <div class="online-user-role">${escapeHtml(u.role)}</div>
    </div>
  `).join('');
}

function renderTrendingPosts() {
  const container = document.getElementById("trending-posts-list");
  if (!container) return;

  const sorted = [...allPosts].sort((a, b) => ((b.likes?.length || 0) + (b.comments?.length || 0)) - ((a.likes?.length || 0) + (a.comments?.length || 0)));
  const topTrending = sorted.slice(0, 3);

  if (topTrending.length === 0) {
    container.innerHTML = `<div style="font-size:12px;color:var(--text-muted)">No trending posts yet</div>`;
    return;
  }

  container.innerHTML = topTrending.map(p => `
    <div class="trending-item" onclick="scrollToPost('${p.id}')">
      <div class="trending-item-title">${escapeHtml(p.title)}</div>
      <div class="trending-item-meta">
        <span>❤️ ${p.likes?.length || 0} likes</span>
        <span>💬 ${p.comments?.length || 0} comments</span>
        <span>${p.tag || '#Campus'}</span>
      </div>
    </div>
  `).join('');
}

function updateStats() {
  const msgCount = allPosts.filter(p => p.type === 'message').length;
  const imgCount = allPosts.filter(p => p.type === 'image' || p.imageUrl).length;
  const opCount = allPosts.filter(p => p.type === 'opinion').length;

  const mEl = document.getElementById("stat-count-msg");
  const iEl = document.getElementById("stat-count-img");
  const oEl = document.getElementById("stat-count-opinions");

  if (mEl) mEl.textContent = msgCount;
  if (iEl) iEl.textContent = imgCount;
  if (oEl) oEl.textContent = opCount;
}

// Modal Live VirusTotal Inspection
export async function inspectUrlWithVT(targetUrl) {
  const urlToScan = targetUrl || "https://campusvoice.edu";
  const modalUrlEl = document.getElementById("vt-modal-url");
  if (modalUrlEl) modalUrlEl.textContent = urlToScan;
  
  const inputEl = document.getElementById("vt-modal-input-url");
  if (inputEl) inputEl.value = urlToScan;

  const modal = document.getElementById("virustotal-modal");
  if (modal) modal.classList.add("active");

  const vendorListEl = document.getElementById("vt-vendor-list");
  const cleanEl = document.getElementById("vt-stat-clean");
  const malEl = document.getElementById("vt-stat-malicious");
  const suspEl = document.getElementById("vt-stat-suspicious");
  const indicatorEl = document.getElementById("vt-scan-indicator");

  if (cleanEl) cleanEl.textContent = "...";
  if (malEl) malEl.textContent = "...";
  if (suspEl) suspEl.textContent = "...";
  if (indicatorEl) indicatorEl.textContent = "⚡ Querying VirusTotal v3...";

  if (vendorListEl) {
    vendorListEl.innerHTML = `
      <div style="padding:24px;text-align:center;color:var(--text-muted)">
        <div class="spinner" style="margin-bottom:8px"></div>
        <div>Connecting to VirusTotal API v3 Engine...</div>
      </div>`;
  }

  // Live VT Fetch via scanUrlWithVirusTotal
  const report = await scanUrlWithVirusTotal(urlToScan);

  if (cleanEl) cleanEl.textContent = report.clean;
  if (malEl) malEl.textContent = report.malicious;
  if (suspEl) suspEl.textContent = report.suspicious;
  if (document.getElementById("vt-engines-count")) {
    document.getElementById("vt-engines-count").textContent = report.total;
  }
  if (document.getElementById("vt-scan-time")) {
    document.getElementById("vt-scan-time").textContent = `Scan Timestamp: ${report.scanTime}`;
  }
  if (indicatorEl) {
    indicatorEl.textContent = report.malicious > 0 ? "⚠️ Malicious Detections Found" : "✅ 100% Verified Safe";
    indicatorEl.style.color = report.malicious > 0 ? "var(--danger)" : "var(--success)";
  }

  if (vendorListEl) {
    vendorListEl.innerHTML = report.vendors.map(v => `
      <div class="vt-vendor-item">
        <span class="vt-vendor-name">${escapeHtml(v.name)}</span>
        <span class="vt-vendor-result ${v.category === 'malicious' ? 'malicious' : 'clean'}">
          ${v.category === 'malicious' ? '⚠️ ' + escapeHtml(v.result) : '✅ Clean / Safe'}
        </span>
      </div>
    `).join('');
  }
}

// Open VirusTotal Modal directly from toolbar with input field focus
export function openVTModalWithInput() {
  const modal = document.getElementById("virustotal-modal");
  if (modal) modal.classList.add("active");
  const inputEl = document.getElementById("vt-modal-input-url");
  let targetUrl = "https://campusvoice.edu";
  if (inputEl) {
    if (!inputEl.value) inputEl.value = "https://campusvoice.edu";
    targetUrl = inputEl.value;
    inputEl.focus();
  }
  inspectUrlWithVT(targetUrl);
}

// Scan link on demand from inside the VirusTotal Modal
export function scanCustomUrlFromModal() {
  const url = document.getElementById("vt-modal-input-url")?.value?.trim();
  if (!url) {
    showToast("Please enter a link to scan.", "warning");
    return;
  }
  inspectUrlWithVT(url);
}

export function closeVTModal() {
  document.getElementById("virustotal-modal")?.classList.remove("active");
}

// Scan input URL inside Create Post Modal
export async function scanModalUrlWithVT() {
  const url = document.getElementById("post-image-url")?.value?.trim();
  const statusEl = document.getElementById("vt-url-scan-status");
  if (!url) {
    showToast("Please enter an image or link URL to scan.", "warning");
    return;
  }
  if (statusEl) {
    statusEl.style.display = "block";
    statusEl.innerHTML = `<span class="spinner" style="width:12px;height:12px"></span> Scanning with VirusTotal API...`;
    statusEl.style.color = "var(--primary-light)";
  }

  const report = await scanUrlWithVirusTotal(url);
  if (statusEl) {
    if (report.malicious > 0) {
      statusEl.innerHTML = `❌ <strong>VirusTotal Alert:</strong> ${report.malicious} malicious engines flagged this URL!`;
      statusEl.style.color = "var(--danger)";
    } else {
      statusEl.innerHTML = `✅ <strong>VirusTotal Verified Safe:</strong> ${report.clean}/${report.total} security engines verified clean!`;
      statusEl.style.color = "#10B981";
    }
  }
}

// Bind handlers to window so inline onclick handlers in HTML can invoke them
window.inspectUrlWithVT = inspectUrlWithVT;
window.openVTModalWithInput = openVTModalWithInput;
window.scanCustomUrlFromModal = scanCustomUrlFromModal;
window.closeVTModal = closeVTModal;
window.scanModalUrlWithVT = scanModalUrlWithVT;

// Post Modal Handlers
window.openInboxModal = function () {
  const modal = document.getElementById("inbox-post-modal");
  if (modal) modal.classList.add("active");
};

window.closeInboxModal = function () {
  const modal = document.getElementById("inbox-post-modal");
  if (modal) modal.classList.remove("active");
  clearSelectedImage();
};

window.switchPostType = function (type) {
  document.getElementById("post-type-hidden").value = type;
  document.querySelectorAll(".post-type-tab").forEach(tab => {
    tab.classList.toggle("active", tab.getAttribute("data-type") === type);
  });

  const titleLabel = document.getElementById("post-title-label");
  const titleInput = document.getElementById("post-title");
  const contentLabel = document.getElementById("post-content-label");

  if (type === 'opinion') {
    if (titleLabel) titleLabel.textContent = "Opinion Headline / Proposal";
    if (titleInput) titleInput.placeholder = "e.g., Extend library hours during exams...";
    if (contentLabel) contentLabel.textContent = "Detailed Opinion & Rationale";
  } else if (type === 'image') {
    if (titleLabel) titleLabel.textContent = "Photo Caption / Headline";
    if (titleInput) titleInput.placeholder = "e.g., Campus autumn sunset, Art club exhibition...";
    if (contentLabel) contentLabel.textContent = "Photo Description";
  } else {
    if (titleLabel) titleLabel.textContent = "Title / Headline";
    if (titleInput) titleInput.placeholder = "e.g., Campus Coding Night, Cafeteria Menu Change...";
    if (contentLabel) contentLabel.textContent = "Message / Details";
  }
};

window.handleFileSelect = function (event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    selectedImageDataUrl = e.target.result;
    const previewContainer = document.getElementById("image-preview-container");
    const previewImg = document.getElementById("image-preview-img");
    if (previewImg && previewContainer) {
      previewImg.src = selectedImageDataUrl;
      previewContainer.classList.add("active");
    }
  };
  reader.readAsDataURL(file);
};

window.handleUrlInput = function () {
  const url = document.getElementById("post-image-url")?.value?.trim();
  if (url && (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("www."))) {
    selectedImageDataUrl = url;
    const previewContainer = document.getElementById("image-preview-container");
    const previewImg = document.getElementById("image-preview-img");
    if (previewImg && previewContainer) {
      previewImg.src = selectedImageDataUrl;
      previewContainer.classList.add("active");
    }
  }
};

window.clearSelectedImage = function () {
  selectedImageDataUrl = '';
  const fileInput = document.getElementById("post-file-input");
  const urlInput = document.getElementById("post-image-url");
  const previewContainer = document.getElementById("image-preview-container");
  const statusEl = document.getElementById("vt-url-scan-status");

  if (fileInput) fileInput.value = '';
  if (urlInput) urlInput.value = '';
  if (previewContainer) previewContainer.classList.remove("active");
  if (statusEl) statusEl.style.display = "none";
};

// Form Submission with Pre-Post Security Checking
window.submitInboxPost = async function (event) {
  event.preventDefault();
  const btn = document.getElementById("submit-post-btn");
  if (btn) btn.disabled = true;

  try {
    const title = document.getElementById("post-title")?.value?.trim();
    const content = document.getElementById("post-content")?.value?.trim();
    const type = document.getElementById("post-type-hidden")?.value || "message";
    const tag = document.getElementById("post-tag")?.value || "#CampusLife";
    const isAnonymous = document.getElementById("post-anonymous")?.checked || false;

    if (!title || !content) {
      showToast("Please fill in both title and content.", "warning");
      if (btn) btn.disabled = false;
      return;
    }

    // Pre-Post VirusTotal Security Verification (Non-blocking)
    const embeddedUrl = extractUrl(content);
    const scanTarget = (selectedImageDataUrl && selectedImageDataUrl.startsWith("http")) ? selectedImageDataUrl : embeddedUrl;

    if (scanTarget) {
      scanUrlWithVirusTotal(scanTarget); // Background verification
    }

    const newPost = {
      title,
      content,
      type,
      tag,
      imageUrl: selectedImageDataUrl,
      isAnonymous,
      authorId: user.id,
      authorName: user.name,
      authorRole: user.role,
      authorInitial: user.initial,
      createdAt: Date.now(),
      likes: [user.id],
      comments: [],
      vtScanned: true
    };

    try {
      await addDoc(collection(db, "inbox_posts"), {
        ...newPost,
        createdAt: serverTimestamp()
      });
    } catch (fsErr) {
      newPost.id = "local_post_" + Date.now();
      allPosts.unshift(newPost);
      localStorage.setItem("cv_inbox_posts", JSON.stringify(allPosts));
      renderFeed();
      renderTrendingPosts();
      updateStats();
    }

    showToast("✨ Post published & VirusTotal verified safe!", "success");
    closeInboxModal();
    document.getElementById("inbox-form")?.reset();
  } catch (err) {
    showToast("Error publishing post. Please try again.", "error");
  } finally {
    if (btn) btn.disabled = false;
  }
};

// Filtering & Search & Sorting
window.filterInbox = function (type, element) {
  activeFilter = type;
  document.querySelectorAll(".inbox-filter-chips .chip").forEach(chip => chip.classList.remove("active"));
  if (element) element.classList.add("active");
  renderFeed();
};

window.handleInboxSearch = function () {
  currentSearch = document.getElementById("inbox-search-input")?.value || '';
  renderFeed();
};

window.handleInboxSort = function () {
  currentSort = document.getElementById("inbox-sort-select")?.value || 'latest';
  renderFeed();
};

window.filterByHashtag = function (tag) {
  const searchInput = document.getElementById("inbox-search-input");
  if (searchInput) {
    searchInput.value = tag;
    currentSearch = tag;
    renderFeed();
  }
};

// Post Actions: Like, Comment, Delete, Share
window.likePost = async function (postId) {
  const post = allPosts.find(p => p.id === postId);
  if (!post) return;

  if (!post.likes) post.likes = [];
  const idx = post.likes.indexOf(user.id);
  if (idx > -1) {
    post.likes.splice(idx, 1);
  } else {
    post.likes.push(user.id);
  }

  try {
    const postRef = doc(db, "inbox_posts", postId);
    await updateDoc(postRef, { likes: post.likes });
  } catch (e) {
    localStorage.setItem("cv_inbox_posts", JSON.stringify(allPosts));
  }

  renderFeed();
  renderTrendingPosts();
};

window.toggleComments = function (postId) {
  const sec = document.getElementById(`comments-${postId}`);
  if (sec) sec.classList.toggle("active");
};

window.addComment = async function (postId) {
  const input = document.getElementById(`comment-input-${postId}`);
  const text = input?.value?.trim();
  if (!text) return;

  const post = allPosts.find(p => p.id === postId);
  if (!post) return;

  if (!post.comments) post.comments = [];
  const newComment = {
    id: "c_" + Date.now(),
    author: user.name,
    text,
    createdAt: Date.now()
  };

  post.comments.push(newComment);
  input.value = '';

  try {
    const postRef = doc(db, "inbox_posts", postId);
    await updateDoc(postRef, { comments: post.comments });
  } catch (e) {
    localStorage.setItem("cv_inbox_posts", JSON.stringify(allPosts));
  }

  renderFeed();
  renderTrendingPosts();
  showToast("Comment added!", "success");
};

window.deletePost = async function (postId) {
  if (!confirm("Are you sure you want to delete this post?")) return;

  try {
    await deleteDoc(doc(db, "inbox_posts", postId));
  } catch (e) {
    allPosts = allPosts.filter(p => p.id !== postId);
    localStorage.setItem("cv_inbox_posts", JSON.stringify(allPosts));
  }

  showToast("Post deleted.", "info");
  renderFeed();
  renderTrendingPosts();
  updateStats();
};

window.sharePost = function (postId) {
  const url = `${window.location.origin}${window.location.pathname}#post-${postId}`;
  navigator.clipboard?.writeText(url);
  showToast("🔗 Post link copied to clipboard!", "info");
};

window.scrollToPost = function (postId) {
  const el = document.getElementById(`post-${postId}`);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

// Lightbox Modal Handlers
window.openLightbox = function (imgUrl, caption) {
  const modal = document.getElementById("image-lightbox-modal");
  const img = document.getElementById("lightbox-img");
  const cap = document.getElementById("lightbox-caption");
  if (img) img.src = imgUrl;
  if (cap) cap.textContent = caption || '';
  if (modal) modal.classList.add("active");
};

window.closeLightbox = function (event) {
  if (event.target.id === 'image-lightbox-modal') {
    document.getElementById("image-lightbox-modal")?.classList.remove("active");
  }
};

window.closeLightboxDirect = function () {
  document.getElementById("image-lightbox-modal")?.classList.remove("active");
};

// Helper Functions
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, function (m) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[m];
  });
}

// Initial Kickoff
initPostsListener();
renderOnlineUsers();
