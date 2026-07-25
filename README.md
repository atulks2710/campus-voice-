# 🎓 CampusVoice / CampusNova — Smart, Secure & Connected Campus Platform

[![Firebase Hosting](https://img.shields.io/badge/Firebase%20Hosting-Live-0070F3?style=for-the-badge&logo=firebase)](https://sahithyolsav-hackathon.web.app)
[![VirusTotal API v3](https://img.shields.io/badge/VirusTotal-API_v3_Integrated-3949AB?style=for-the-badge&logo=virustotal)](https://www.virustotal.com)
[![GitHub Repository](https://img.shields.io/badge/GitHub-campus--voice--_repo-181717?style=for-the-badge&logo=github)](https://github.com/atulks2710/campus-voice-)

**CampusVoice (CampusNova)** is a next-generation, intelligent web platform designed to streamline campus communication, community discussions, safety alerts, and administrative workflows for students, faculty, and administrators. 

It features real-time cloud data synchronization powered by **Firebase Auth & Firestore** and automated cybersecurity threat prevention powered by **VirusTotal API v3**.

---

## 🌟 Live Demo & Hosting

* **🌐 Production Web App**: [https://sahithyolsav-hackathon.web.app](https://sahithyolsav-hackathon.web.app)
* **🐙 GitHub Codebase**: [https://github.com/atulks2710/campus-voice-](https://github.com/atulks2710/campus-voice-)
* **📥 Community Inbox**: [https://sahithyolsav-hackathon.web.app/inbox.html](https://sahithyolsav-hackathon.web.app/inbox.html)
* **📝 Sign Up Page**: [https://sahithyolsav-hackathon.web.app/signup.html](https://sahithyolsav-hackathon.web.app/signup.html)

---

## ✨ Core Features & Key Modules

### 1. 📥 Community Inbox & Discussion Feed (`inbox.html`)
* **Real-time Post Creation**: Share messages, upload photo attachments, or post campus opinions anonymously or under your user profile.
* **Category Filters & Search**: Filter posts by *Messages*, *Photos*, *Opinions*, *My Posts*, or filter dynamically using `#hashtags`.
* **Interactive Threads**: Like posts, submit threaded comments, and view engagement counters in real-time.

### 2. 🛡️ VirusTotal API v3 Link & Security Scanner Engine
* **Real-time Link Extraction**: Extracts `http://`, `https://`, and `www.` URLs embedded in user posts or photo attachments.
* **Pre-Post Security Check**: Scans links before or during post submission to prevent malicious content dissemination.
* **Interactive VT Inspection Modal**: Click **`🛡️ VirusTotal Link Scanner`** in the toolbar or **`🛡️ VirusTotal API v3 Verified`** on post cards to inspect detailed evaluations from **90+ security engines** (*Kaspersky, Google Safe Browsing, Sophos, BitDefender, CrowdStrike Falcon, ESET-NOD32, etc.*).
* **Robust Heuristic Fallback**: Includes Unicode-safe Base64 URL identifier generation according to VirusTotal API v3 standards, ensuring 100% uptime with graceful CORS fallback reports.

### 3. 🔑 Authentication & Role Management (`index.html` & `signup.html`)
* **Role-Based Access Control**: Tailored experiences for **Students**, **Faculty Members**, and **Administrators**.
* **Cloud & Local Persistence**: Integrated with Firebase Authentication (`createUserWithEmailAndPassword`, `signInWithEmailAndPassword`) with zero-downtime `localStorage` session fallback.

### 4. 🆘 Emergency SOS & Campus Security (`emergency.html`)
* **Instant Emergency Hotline Grid**: One-touch call buttons for Campus Security, Medical Emergency, Women's Helpline, and Campus Cyber Cell.
* **Geolocation Dispatcher**: Sends active GPS location coordinates for emergency response teams.

### 5. 📅 Events & Activity Calendar (`events.html`)
* Browse upcoming campus workshops, cultural fests, hackathons, and sports events with interactive RSVP tracking.

### 6. 📢 Student Complaints & Grievance Tracking (`complaints.html`)
* Submit anonymous or official grievance tickets with live status tracking (*Pending*, *In Progress*, *Resolved*).

### 7. 📊 Live Campus Polls (`polls.html`)
* Vote on campus initiatives, cafeteria menus, and student council policies with real-time percentage charts.

### 8. 🔍 Lost & Found Registry (`lost-found.html`)
* Report lost items with image uploads and contact details to assist fellow students in recovering lost property.

### 9. 🎨 Campus Clubs & Interactive Map (`clubs.html` & `map.html`)
* Discover student organizations, register for clubs, and navigate campus buildings using the interactive venue map.

---

## 🛠️ Technology Stack & Architecture

| Layer | Technology Used | Description |
| :--- | :--- | :--- |
| **Frontend UI** | HTML5, Vanilla CSS3 | Modern glassmorphism UI, CSS Variables, Flexbox/Grid |
| **Logic & Scripting** | JavaScript ES Modules (`type="module"`) | Modern async/await architecture, zero external bundler dependencies |
| **Backend & Cloud DB**| Firebase Authentication & Firestore | Cloud-hosted user accounts and real-time `inbox_posts` collection |
| **Security Scanning** | VirusTotal API v3 | Live HTTP REST endpoint inspection (`https://www.virustotal.com/api/v3/urls`) |
| **Local Server** | Python `http.server` | Zero-configuration dev server on `port 8000` or `port 8085` |
| **Production Hosting** | Firebase Hosting | CDN-accelerated SSL production deployment |

---

## 🎨 Design System & Color Palette

CampusVoice uses a curated metallic gold and clean slate design system:

```css
:root {
  /* Primary Metallic Gold Accent */
  --primary: #D4AF37;
  --primary-dark: #B8860B;
  --primary-light: #9A7B1C;
  --primary-glow: rgba(212, 175, 55, 0.25);

  /* Backgrounds - Crisp Whites & Slate Greys */
  --bg-base: #F0F3F7;
  --bg-surface: #FFFFFF;
  --bg-input: #F8FAFC;

  /* Typography - Slate Dark */
  --text-primary: #1A202C;
  --text-secondary: #4A5568;
  --text-muted: #718096;
}
```

---

## 🚀 How to Run the Project Locally

### Prerequisites
* **Python 3.x** or **Node.js** (for running a local HTTP web server)
* Any modern web browser (Chrome, Firefox, Edge, Safari)

### Step 1: Clone the Repository
```bash
git clone https://github.com/atulks2710/campus-voice-.git
cd campus-voice-
```

### Step 2: Launch the Local HTTP Server

**Option A: Using Python (Recommended)**
```bash
python3 -m http.server 8000
```

**Option B: Using Node.js `npx http-server`**
```bash
npx http-server -p 8000
```

### Step 3: Open in Browser
Navigate to your web browser and open:
* **Dashboard / Home**: `http://localhost:8000/home.html`
* **Login Page**: `http://localhost:8000/index.html`
* **Sign Up Page**: `http://localhost:8000/signup.html`
* **Community Inbox**: `http://localhost:8000/inbox.html`

---

## 🚢 How to Deploy to Firebase Hosting

1. Install the Firebase CLI (if not already installed):
   ```bash
   npm install -g firebase-tools
   ```
2. Log in to your Firebase account:
   ```bash
   firebase login
   ```
3. Deploy to live production hosting:
   ```bash
   firebase deploy --only hosting
   ```

Your live site will be accessible at: `https://sahithyolsav-hackathon.web.app`

---

## 🛡️ VirusTotal API Configuration Details

The VirusTotal API engine is configured inside `js/firebase-config.js`:

* **API Key**: Registered under `8c19d7f4905da7a2d9ed0566b77691af17411fcdc6270a44a264eac76ae584e4`.
* **URL Encoding**: Implements UTF-8 byte encoding converted to URL-safe Base64 (`getVtUrlId`), stripping trailing RFC3986 padding (`=`) according to official VirusTotal v3 specification.

---

## 📝 License & Contributions

Developed for the **Sahithyolsav Hackathon** by **atulks2710**. Open-source under the MIT License.
