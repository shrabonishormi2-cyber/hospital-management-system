
// ========================================
// CareSync Doctor Approval System
// doctor-approval.js
// ========================================

(function () {
  "use strict";

  const auth = window.auth;
  const db = window.db;

  if (!auth || !db) return;

  const timestamp = () =>
    firebase.firestore.FieldValue.serverTimestamp();

  async function requireAdmin() {

    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please log in.");
    }

    await user.reload();
    await user.getIdToken(true);

    const profile = await db
      .collection("users")
      .doc(user.uid)
      .get({ source: "server" });

    if (
      !user.emailVerified ||
      !profile.exists ||
      profile.data().role !== "admin"
    ) {
      throw new Error("Administrator access required.");
    }

    return user;
  }

  // Approve doctor using an atomic transaction

  async function approveDoctor(uid) {

    const admin = await requireAdmin();

    await db.runTransaction(async transaction => {

      const applicationRef = db
        .collection("doctorApplications")
        .doc(uid);

      const applicationDoc =
        await transaction.get(applicationRef);

      if (!applicationDoc.exists) {
        throw new Error("Application not found.");
      }

      const application = applicationDoc.data();

      if (application.status !== "pending") {
        throw new Error("Already reviewed.");
      }

      const doctorRef = db
        .collection("doctors")
        .doc(application.doctorId);

      const userRef = db
        .collection("users")
        .doc(uid);

      const doctorDoc =
        await transaction.get(doctorRef);

      const userDoc =
        await transaction.get(userRef);

      if (!doctorDoc.exists) {
        throw new Error("Doctor profile not found.");
      }

      if (
        doctorDoc.data().active !== true ||
        doctorDoc.data().userId !== null
      ) {
        throw new Error(
          "Doctor profile is unavailable or already linked."
        );
      }

      if (userDoc.exists) {
        throw new Error(
          "Applicant already has a user profile."
        );
      }

      // 1. Approve application

      transaction.update(applicationRef, {

        status: "approved",
        reviewedBy: admin.uid,
        reviewedAt: timestamp()

      });

      // 2. Link existing doctor profile

      transaction.update(doctorRef, {

        userId: uid,
        registrationStatus: "approved",
        updatedAt: timestamp()

      });

      // 3. Create authorized doctor user profile

      transaction.set(userRef, {

        name: doctorDoc.data().name,
        email: application.email,
        role: "doctor",
        doctorId: application.doctorId,
        createdAt: timestamp()

      });

    });

    alert("Doctor approved successfully!");
  }

  // Reject doctor application

  async function rejectDoctor(uid) {

    const admin = await requireAdmin();

    const ref = db
      .collection("doctorApplications")
      .doc(uid);

    await db.runTransaction(async transaction => {

      const snapshot = await transaction.get(ref);

      if (
        !snapshot.exists ||
        snapshot.data().status !== "pending"
      ) {
        throw new Error("Application unavailable.");
      }

      transaction.update(ref, {

        status: "rejected",
        reviewedBy: admin.uid,
        reviewedAt: timestamp()

      });

    });

    alert("Application rejected.");
  }

  let unsubscribe = null;

  async function openApprovalPanel() {

    await requireAdmin();

    if (document.getElementById("csApprovalPanel")) {
      return;
    }

    const overlay = document.createElement("div");

    overlay.id = "csApprovalPanel";
    overlay.className = "cs-doctor-overlay";

    overlay.innerHTML = `
      <div class="cs-doctor-card"
           style="max-width:850px">

        <h2>Doctor Applications</h2>

        <p>
          Verify the applicant's identity and
          medical registration before approval.
        </p>

        <div id="csApplicationList">
          Loading applications...
        </div>

        <button id="csCloseApprovalPanel">
          Close
        </button>

      </div>
    `;

    document.body.appendChild(overlay);

    const list = document.getElementById(
      "csApplicationList"
    );

    document.getElementById(
      "csCloseApprovalPanel"
    ).onclick = closePanel;

    unsubscribe = db
      .collection("doctorApplications")
      .onSnapshot(snapshot => {

        list.replaceChildren();

        if (snapshot.empty) {

          list.textContent =
            "No doctor applications yet.";

          return;
        }

        snapshot.forEach(doc => {

          const application = doc.data();

          const card = document.createElement("div");

          card.style.cssText = `
            padding: 20px;
            margin: 15px 0;
            border: 1px solid #cbd5e1;
            border-radius: 12px;
            background: #f8fafc;
          `;

          function addLine(label, value) {

            const line = document.createElement("p");

            line.style.margin = "7px 0";

            line.textContent =
              label + ": " + (value || "");

            card.appendChild(line);
          }

          addLine("Name", application.name);
          addLine("Email", application.email);
          addLine("Doctor ID", application.doctorId);

          addLine(
            "Medical registration",
            application.registrationNumber
          );

          addLine("Status", application.status);

          if (application.status === "pending") {

            const approve = document.createElement(
              "button"
            );

            approve.textContent = "Approve Doctor";

            approve.style.background = "#15803d";

            approve.onclick = async () => {

              const confirmed = confirm(
                "Have you verified this doctor's identity " +
                "and medical registration against the " +
                "selected doctor profile?"
              );

              if (!confirmed) return;

              approve.disabled = true;

              try {

                await approveDoctor(doc.id);

              } catch (error) {

                alert(error.message);

              } finally {

                approve.disabled = false;
              }
            };

            const reject = document.createElement(
              "button"
            );

            reject.textContent = "Reject";

            reject.style.background = "#dc2626";
            reject.style.marginLeft = "10px";

            reject.onclick = async () => {

              if (!confirm("Reject this application?")) {
                return;
              }

              reject.disabled = true;

              try {

                await rejectDoctor(doc.id);

              } catch (error) {

                alert(error.message);

              } finally {

                reject.disabled = false;
              }
            };

            card.append(approve, reject);
          }

          list.appendChild(card);

        });

      }, error => {

        list.textContent = error.message;

      });
  }

  function closePanel() {

    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }

    document.getElementById(
      "csApprovalPanel"
    )?.remove();
  }

  auth.onAuthStateChanged(async user => {

    closePanel();

    document.getElementById(
      "csAdminApprovalButton"
    )?.remove();

    if (!user) return;

    try {

      await requireAdmin();

      if (auth.currentUser?.uid !== user.uid) {
        return;
      }

      const button = document.createElement("button");

      button.id = "csAdminApprovalButton";

      button.textContent = "Doctor Applications";

      button.style.cssText = `
        position: fixed;
        bottom: 85px;
        right: 25px;
        background: #7c3aed;
        color: white;
        padding: 14px 20px;
        border: none;
        border-radius: 10px;
        font-weight: bold;
        z-index: 9990;
        cursor: pointer;
      `;

      button.onclick = () => {

        openApprovalPanel().catch(error => {
          alert(error.message);
        });

      };

      document.body.appendChild(button);

    } catch (error) {

      // Non-admin users cannot access this panel.

    }
  });

  window.CareSyncDoctorApproval = {
    approveDoctor,
    rejectDoctor,
    openApprovalPanel
  };

  console.log("Doctor Approval System Loaded!");

})();
