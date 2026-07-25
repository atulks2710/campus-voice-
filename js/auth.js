import { auth, db, showToast } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import {
  doc, setDoc, getDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

// Auto-redirect if already logged in
onAuthStateChanged(auth, async (user) => {
  if (user) {
    await redirectByRole(user.uid);
  }
});

async function redirectByRole(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  if (snap.exists()) {
    const role = snap.data().role;
    if (role === "faculty" || role === "admin") {
      window.location.href = "admin.html";
    } else {
      window.location.href = "home.html";
    }
  } else {
    window.location.href = "home.html";
  }
}

// Tab switching
window.switchTab = function (tab) {
  document.getElementById("login-form").style.display = tab === "login" ? "block" : "none";
  document.getElementById("signup-form").style.display = tab === "signup" ? "block" : "none";
  document.getElementById("tab-login").classList.toggle("active", tab === "login");
  document.getElementById("tab-signup").classList.toggle("active", tab === "signup");
};

// Login
window.handleLogin = async function (e) {
  e.preventDefault();
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;
  setLoading("login", true);
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    showToast("Welcome back! 🎉", "success");
    await redirectByRole(cred.user.uid);
  } catch (err) {
    showToast(friendlyError(err.code), "error");
  } finally {
    setLoading("login", false);
  }
};

// Signup
window.handleSignup = async function (e) {
  e.preventDefault();
  const name = document.getElementById("signup-name").value;
  const email = document.getElementById("signup-email").value;
  const role = document.getElementById("signup-role").value;
  const password = document.getElementById("signup-password").value;
  if (!role) { showToast("Please select your role", "warning"); return; }
  setLoading("signup", true);
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    await setDoc(doc(db, "users", cred.user.uid), {
      uid: cred.user.uid,
      name,
      email,
      role,
      createdAt: serverTimestamp(),
      photoURL: ""
    });
    showToast("Account created! Welcome 🚀", "success");
    setTimeout(() => redirectByRole(cred.user.uid), 1000);
  } catch (err) {
    showToast(friendlyError(err.code), "error");
  } finally {
    setLoading("signup", false);
  }
};

// Google Login
window.handleGoogleLogin = async function () {
  const provider = new GoogleAuthProvider();
  try {
    const cred = await signInWithPopup(auth, provider);
    const existing = await getDoc(doc(db, "users", cred.user.uid));
    if (!existing.exists()) {
      const role = prompt("Welcome! Are you a 'student', 'faculty', or 'admin'?") || "student";
      await setDoc(doc(db, "users", cred.user.uid), {
        uid: cred.user.uid,
        name: cred.user.displayName,
        email: cred.user.email,
        role,
        createdAt: serverTimestamp(),
        photoURL: cred.user.photoURL || ""
      });
    }
    showToast("Signed in with Google! 🎉", "success");
    await redirectByRole(cred.user.uid);
  } catch (err) {
    showToast(friendlyError(err.code), "error");
  }
};

// Toggle password
window.togglePassword = function (id) {
  const inp = document.getElementById(id);
  inp.type = inp.type === "password" ? "text" : "password";
};

// AI Key
window.toggleAIKey = function () {
  const panel = document.getElementById("ai-key-panel");
  panel.style.display = panel.style.display === "none" ? "block" : "none";
};
window.saveGroqKey = function () {
  const key = document.getElementById("groq-key-input").value.trim();
  if (key) {
    localStorage.setItem("groq_api_key", key);
    showToast("Groq API key saved! 🤖", "success");
    document.getElementById("ai-key-panel").style.display = "none";
  }
};

function setLoading(form, loading) {
  const btn = document.getElementById(`${form}-btn`);
  const text = document.getElementById(`${form}-btn-text`);
  const spinner = document.getElementById(`${form}-spinner`);
  btn.disabled = loading;
  text.style.display = loading ? "none" : "inline";
  spinner.style.display = loading ? "inline-block" : "none";
}

function friendlyError(code) {
  const map = {
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/email-already-in-use": "Email already registered.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/invalid-email": "Invalid email format.",
    "auth/popup-closed-by-user": "Popup was closed.",
    "auth/too-many-requests": "Too many attempts. Try again later.",
    "auth/invalid-credential": "Invalid credentials. Check email/password."
  };
  return map[code] || "Something went wrong. Please try again.";
}
