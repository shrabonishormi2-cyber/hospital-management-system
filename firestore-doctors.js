
// ==========================================
// CareSync HMS - Firestore Doctor Migration
// File: firestore-doctors.js
// ==========================================

(function () {
  "use strict";

  const auth = window.auth;
  const db = window.db;

  if (!auth || !db) {
    console.error("Firebase is not connected.");
    return;
  }

  // Check administrator permission

  async function requireAdmin() {

    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please log in first.");
    }

    const profile = await db
      .collection("users")
      .doc(user.uid)
      .get({ source: "server" });

    if (
      !profile.exists ||
      profile.data().role !== "admin"
    ) {
      throw new Error(
        "Only administrators can migrate doctors."
      );
    }

    return user;
  }

  // Read existing doctor profiles

  function getLocalDoctors() {

    const data = localStorage.getItem(
      "hms_doctors"
    );

    return data ? JSON.parse(data) : [];
  }

  // Migrate doctors without creating duplicates

  async function migrateDoctors() {

    await requireAdmin();

    const doctors = getLocalDoctors();

    if (!Array.isArray(doctors) || !doctors.length) {
      throw new Error("No local doctors found.");
    }

    let added = 0;
    let skipped = 0;

    for (const doctor of doctors) {

      const id = String(doctor.id || "");

      if (!id || id.includes("/")) {
        throw new Error("Invalid doctor ID.");
      }

      const ref = db
        .collection("doctors")
        .doc(id);

      const created = await db.runTransaction(
        async function (transaction) {

          const existing = await transaction.get(ref);

          if (existing.exists) {
            return false;
          }

          transaction.set(ref, {

            id: id,

            name: doctor.name || "",

            department:
              doctor.department ||
              doctor.specialty ||
              "Medicine",

            specialty:
              doctor.department ||
              doctor.specialty ||
              "Medicine",

            degree:
              doctor.degree ||
              doctor.qualification ||
              "MBBS",

            qualification:
              doctor.degree ||
              doctor.qualification ||
              "MBBS",

            fee: Number(
              doctor.fee ??
              doctor.consultationFee ??
              0
            ),

            chamberRoom:
              doctor.chamberRoom ||
              doctor.room ||
              doctor.chamber ||
              "",

            timeSlots:
              doctor.timeSlots ||
              doctor.slots ||
              [],

            active: doctor.active !== false,

            // No Firebase doctor account yet
            userId: null,

            registrationStatus: "unregistered",

            createdAt:
              firebase.firestore.FieldValue
                .serverTimestamp()

          });

          return true;
        }
      );

      if (created) {
        added++;
      } else {
        skipped++;
      }
    }

    console.log("Doctor migration successful!");
    console.log("New doctors:", added);
    console.log("Existing doctors:", skipped);

    alert(
      "Doctor migration successful!\n\n" +
      "New doctors: " + added + "\n" +
      "Already existing: " + skipped
    );

    return { added, skipped };
  }

  // Retrieve doctors from Firestore

  async function getDoctors() {

    if (!auth.currentUser) {
      throw new Error("Please log in first.");
    }

    const snapshot = await db
      .collection("doctors")
      .get({ source: "server" });

    return snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    }));
  }

  // Make functions available globally

  window.CareSyncDoctors = {
    migrateDoctors,
    getDoctors,
    getLocalDoctors
  };

  // Administrator migration button

  function showMigrationButton() {

    if (
      document.getElementById(
        "firestoreMigrationButton"
      )
    ) {
      return;
    }

    const button = document.createElement("button");

    button.id = "firestoreMigrationButton";

    button.textContent = "Sync Doctors to Firestore";

    button.style.cssText = `
      position: fixed;
      bottom: 25px;
      right: 25px;
      background: #0891b2;
      color: white;
      padding: 14px 22px;
      border: none;
      border-radius: 12px;
      font-weight: bold;
      cursor: pointer;
      z-index: 9999;
      box-shadow: 0 5px 15px #0003;
    `;

    button.onclick = async function () {

      button.disabled = true;
      button.textContent = "Synchronizing...";

      try {

        await migrateDoctors();

      } catch (error) {

        console.error(error);

        alert(
          "Migration failed: " + error.message
        );

      } finally {

        button.disabled = false;
        button.textContent =
          "Sync Doctors to Firestore";

      }
    };

    document.body.appendChild(button);
  }

  // Show button only for administrators

  auth.onAuthStateChanged(async function (user) {

    const oldButton = document.getElementById(
      "firestoreMigrationButton"
    );

    if (oldButton) {
      oldButton.remove();
    }

    if (!user) return;

    try {

      const profile = await db
        .collection("users")
        .doc(user.uid)
        .get({ source: "server" });

      if (
        auth.currentUser?.uid === user.uid &&
        profile.exists &&
        profile.data().role === "admin"
      ) {
        showMigrationButton();
      }

    } catch (error) {

      console.error(
        "Doctor module error:",
        error.message
      );
    }
  });

  console.log(
    "CareSync Firestore Doctor Module Loaded!"
  );

})();
