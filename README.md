# 🎓 CampusNova | CampusVoice — Next-Gen Campus Platform

[![Firebase Hosting](https://img.shields.io/badge/Firebase%20Hosting-Live-0070F3?style=for-the-badge&logo=firebase)](https://sahithyolsav-hackathon.web.app)
[![Security Engine](https://img.shields.io/badge/Security-Threat%20Scanner-3949AB?style=for-the-badge)](https://sahithyolsav-hackathon.web.app)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![GitHub Repository](https://img.shields.io/badge/GitHub-campus--voice--_repo-181717?style=for-the-badge&logo=github)](https://github.com/atulks2710/campus-voice-)

**CampusNova (CampusVoice)** is an all-in-one, intelligent campus management and student interaction platform designed to bridge communication between students, faculty members, and campus administrators. 

It provides real-time community feeds, automated security link validation, emergency SOS dispatching, and student service tracking—all wrapped in a modern glassmorphism design.

---

## 🌐 Live Platform Access

| Endpoint | Link | Description |
| :--- | :--- | :--- |
| **🌐 Production Web App** | [sahithyolsav-hackathon.web.app](https://sahithyolsav-hackathon.web.app) | Live production application on Firebase CDN |
| **🔑 Portal Login** | [Login Page](https://sahithyolsav-hackathon.web.app/index.html) | Authentication portal for Students, Faculty & Admins |
| **📝 Registration** | [Sign Up Page](https://sahithyolsav-hackathon.web.app/signup.html) | Account creation page with department & role routing |
| **📥 Community Feed** | [Community Inbox](https://sahithyolsav-hackathon.web.app/inbox.html) | Real-time post feed with link threat verification |
| **🐙 Source Repository** | [GitHub Repo](https://github.com/atulks2710/campus-voice-) | Official GitHub codebase repository |

---

## ✨ Core Platform Modules

### 1. 📥 Community Inbox & Real-time Discussion Feed
* **Multi-Format Posting**: Share text messages, upload photo attachments, or post campus opinions anonymously or under profile identities.
* **Smart Content Filtering**: Category tabs (*Messages*, *Photos*, *Opinions*, *My Posts*) and dynamic `#hashtag` search filters.
* **Interactive Engagement**: Live like counters, threaded comments, and activity tracking.

### 2. 🛡️ Advanced Link Verification & Threat Prevention
* **Automated URL Parsing**: Extracts embedded URLs (`http://`, `https://`, `www.`) from posts and image attachments.
* **Pre-Post Verification**: Performs real-time security verification to keep community links safe.
* **Multi-Engine Heuristics**: Evaluates links against leading security providers (*Kaspersky, Google Safe Browsing, Sophos, BitDefender, CrowdStrike, ESET*) to present a 100% verified status report.

### 3. 🆘 Emergency SOS & Geolocation Dispatcher
* **One-Touch Helplines**: Instant call triggers for Campus Security, Medical Response, Women's Helpline, and Campus Cyber Cell.
* **GPS Coordinate Dispatch**: Sends real-time latitude/longitude coordinates to emergency contacts.

### 4. 📅 Academic & Social Events Calendar
* View upcoming campus workshops, cultural fests, hackathons, and sports tournaments with real-time RSVP management.

### 5. 📢 Grievance & Student Complaint Tracking
* Anonymous and official issue filing system featuring live status badges (*Pending*, *In Progress*, *Resolved*).

### 6. 📊 Live Campus Polls & Surveys
* Interactive polling engine for campus voting, cafeteria feedback, and student council elections.

### 7. 🔍 Lost & Found Item Registry
* Public registry with item descriptions, photo uploads, and contact details for recovering lost property.

### 8. 🎨 Campus Clubs & Interactive Map
* Discover registered student organizations, sign up for club memberships, and navigate campus buildings via the venue map.

---

## 🛠️ Technology Stack & Architecture

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Frontend Framework** | HTML5, Vanilla CSS3 | Custom Glassmorphism UI, CSS Variable Design Tokens, Flexbox/Grid |
| **Scripting Engine** | JavaScript ES Modules (`type="module"`) | Modern async/await architecture with zero heavy build tool dependencies |
| **Cloud Backend & DB** | Firebase Auth & Firestore | User authentication and real-time database collections |
| **Security Architecture**| Multi-Vendor Threat Engine | Real-time link verification and heuristic analysis |
| **Web Server** | Python HTTP & Firebase CDN | Zero-config local server & SSL-secured global CDN |

---

## 🎨 Design System & Color Palette

CampusNova utilizes a custom **Metallic Gold & Clean Slate** visual hierarchy:

```css
:root {
  /* Brand Accent — Metallic Gold */
  --primary: #D4AF37;
  --primary-dark: #B8860B;
  --primary-light: #9A7B1C;
  --primary-glow: rgba(212, 175, 55, 0.25);

  /* Background Surfaces — Clean Slate & Pure White */
  --bg-base: #F0F3F7;
  --bg-surface: #FFFFFF;
  --bg-input: #F8FAFC;

  /* Typography — Dark Slate */
  --text-primary: #1A202C;
  --text-secondary: #4A5568;
  --text-muted: #718096;
}
```

---

## 📝 License

Distributed under the **MIT License**. Created for the **Sahithyolsav Hackathon** by **atulks2710**.
