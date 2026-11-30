
// ==========================================
// CareSync HMS - Firestore Authentication
// File: firestore-auth.js
// ==========================================

(function () {
  "use strict";

  const auth = window.auth;
  const db = window.db;

  if (!auth || !db) {
    console.error("Firebase is not connected.");
    return;
  }

  // Retrieve actual user profile from Firestore

  async function getUserProfile(uid) {

    const snapshot = await db
      .collection("users")
      .doc(uid)
      .get({ source: "server" });

    if (!snapshot.exists) {
      throw new Error("User profile not found.");
    }

    const profile = snapshot.data();

    const allowedRoles = [
      "patient",
      "doctor",
      "admin"
    ];

    if (!allowedRoles.includes(profile.role)) {
      throw new Error("Invalid account role.");
    }

    return {
      ...profile,
      id: uid,
      uid: uid
    };
  }

  // Secure Firebase login

  window.handleFirebaseLogin = async function (event) {

    event.preventDefault();

    const emailInput =
      document.getElementById("loginEmail");

    const passwordInput =
      document.getElementById("loginPassword");

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      alert("Please enter email and password.");
      return;
    }

    const button = event.target.querySelector(
      'button[type="submit"]'
    );

    const originalText = button
      ? button.innerHTML
      : "";

    if (button) {
      button.disabled = true;
      button.textContent = "Signing in...";
    }

    try {

      // Firebase Authentication

      const credential =
        await auth.signInWithEmailAndPassword(
          email,
          password
        );

      const firebaseUser = credential.user;

      console.log("Firebase Authentication successful.");

      // Retrieve verified database role

      const profile = await getUserProfile(
        firebaseUser.uid
      );

     
// Require verified email for staff

await firebaseUser.reload();

if (
  ["admin", "doctor"].includes(profile.role)
  && !firebaseUser.emailVerified
) {

  await firebaseUser.sendEmailVerification();

  alert(
    "Verification email has been sent. " +
    "Please check your Gmail inbox or spam folder. " +
    "Verify your email and then log in again."
  );

  await auth.signOut();

  currentUser = null;

  return;
}


      // Use Firestore profile instead of localStorage

      currentUser = profile;

      console.log("Firestore profile loaded.");
      console.log("Account role:", profile.role);

      // Open the correct dashboard

      routeUserToPortal();

    } catch (error) {

      currentUser = null;

      await auth.signOut().catch(() => {});

      console.error("Login failed:", error);

      alert("Login failed: " + error.message);

    } finally {

      if (button) {
        button.disabled = false;
        button.innerHTML = originalText;
      }

    }
  };

  // Disable demo login bypass

  window.directLogin = function () {

    alert(
      "Please sign in using your registered email and password."
    );

    showScreen("loginScreen");
  };

  // Secure logout

  window.handleLogout = async function () {

    try {

      await auth.signOut();

      currentUser = null;

      showScreen("welcomeScreen");

      console.log("Logout successful.");

    } catch (error) {

      alert("Logout failed: " + error.message);

    }
  };

  // Remove demo login buttons

  function removeDemoButtons() {

    document.querySelectorAll(
      '[onclick*="directLogin"]'
    ).forEach(button => {

      button.style.display = "none";

    });
  }

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      removeDemoButtons
    );

  } else {

    removeDemoButtons();

  }

  // Make profile retrieval available to other modules

  window.CareSyncAuth = {
    getUserProfile
  };

  console.log(
    "CareSync Firestore Authentication Loaded!"
  );

})();
