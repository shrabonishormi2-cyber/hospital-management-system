
// ========================================
// CareSync Doctor Registration Portal
// doctor-registration.js
// ========================================

(function () {
  "use strict";

  const auth = window.auth;
  const db = window.db;

  if (!auth || !db) return;

  const style = document.createElement("style");

  style.textContent = `
    .cs-doctor-overlay {
      position: fixed;
      inset: 0;
      background: #0f172acc;
      z-index: 99999;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px;
      overflow-y: auto;
    }

    .cs-doctor-card {
      width: 100%;
      max-width: 480px;
      max-height: 90vh;
      overflow-y: auto;
      background: white;
      color: #1e293b;
      padding: 30px;
      border-radius: 20px;
      box-shadow: 0 20px 60px #0004;
      font-family: Arial, sans-serif;
    }

    .cs-doctor-card h2 {
      color: #0891b2;
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 12px;
    }

    .cs-doctor-card input,
    .cs-doctor-card select {
      width: 100%;
      padding: 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      margin: 7px 0 14px;
      color: #1e293b;
      background: white;
    }

    .cs-doctor-card button {
      padding: 12px 18px;
      background: #0891b2;
      color: white;
      border: none;
      border-radius: 8px;
      margin: 5px 0;
      cursor: pointer;
    }

    .cs-doctor-card button:disabled {
      opacity: .5;
      cursor: not-allowed;
    }

    .cs-doctor-card label {
      font-size: 14px;
      font-weight: bold;
    }

    .cs-doctor-message {
      background: #f1f5f9;
      padding: 12px;
      margin: 12px 0;
      border-radius: 8px;
      white-space: pre-wrap;
    }
  `;

  document.head.appendChild(style);

  function openDoctorRegistration() {

    if (document.getElementById("csDoctorPortal")) {
      return;
    }

    const overlay = document.createElement("div");

    overlay.id = "csDoctorPortal";
    overlay.className = "cs-doctor-overlay";

    overlay.innerHTML = `
      <div class="cs-doctor-card">

        <h2>CareSync+ Doctor Portal</h2>

        <p>
          Create an account or continue your
          existing doctor application.
        </p>

        <form id="csDoctorAccountForm">

          <label>Email address</label>

          <input type="email"
                 id="csDoctorEmail"
                 required>

          <label>Password</label>

          <input type="password"
                 id="csDoctorPassword"
                 minlength="6"
                 required>

          <button type="submit">
            Create Doctor Account
          </button>

          <button type="button"
                  id="csDoctorSignIn">
            Continue Existing Application
          </button>

        </form>

        <div id="csDoctorApplicationArea"
             style="display:none">

          <button id="csSendVerification">
            Send Verification Email
          </button>

          <button id="csCheckVerification">
            Check Email Verification
          </button>

          <form id="csDoctorApplicationForm"
                style="display:none">

            <label>Full name</label>

            <input id="csDoctorName" required>

            <label>Medical registration number</label>

            <input id="csDoctorLicense" required>

            <label>Select your existing profile</label>

            <select id="csDoctorProfile" required>
              <option value="">
                Select doctor
              </option>
            </select>

            <button type="submit">
              Submit for Admin Approval
            </button>

          </form>

        </div>

        <div id="csDoctorMessage"
             class="cs-doctor-message"
             role="status">
          Please create an account or sign in.
        </div>

        <button id="csCloseDoctorPortal">
          Close and Sign Out
        </button>

      </div>
    `;

    document.body.appendChild(overlay);

    const $ = id => document.getElementById(id);

    const message = text => {
      $("csDoctorMessage").textContent = text;
    };

    async function loadDoctorProfiles() {

      const snapshot = await db
        .collection("doctors")
        .get();

      const select = $("csDoctorProfile");

      select.replaceChildren(
        new Option("Select doctor", "")
      );

      snapshot.forEach(doc => {

        const doctor = doc.data();

        if (
          doctor.active === true &&
          doctor.userId === null
        ) {

          select.add(
            new Option(
              doctor.name + " - " +
              (doctor.specialty ||
               doctor.department || ""),
              doc.id
            )
          );

        }
      });
    }

    async function checkApplication() {

      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please sign in first.");
      }

      await user.reload();
      await user.getIdToken(true);

      $("csDoctorAccountForm").style.display = "none";

      $("csDoctorApplicationArea").style.display =
        "block";

      $("csDoctorApplicationForm").style.display =
        "none";

      if (!user.emailVerified) {

        message(
          "Please verify your email first. " +
          "Check your inbox and spam folder."
        );

        return;
      }

      const application = await db
        .collection("doctorApplications")
        .doc(user.uid)
        .get({ source: "server" });

      if (application.exists) {

        const status = application.data().status;

        if (status === "approved") {

          message(
            "Your account is approved! " +
            "Close this portal and use the main login."
          );

        } else if (status === "rejected") {

          message(
            "Your application was rejected. " +
            "Please contact the administrator."
          );

        } else {

          message(
            "Your application is pending. " +
            "Please wait for administrator approval."
          );
        }

        return;
      }

      const profile = await db
        .collection("users")
        .doc(user.uid)
        .get();

      if (profile.exists) {

        message(
          "This email already belongs to a " +
          "CareSync user. Use a separate doctor account."
        );

        return;
      }

      await loadDoctorProfiles();

      $("csDoctorApplicationForm").style.display =
        "block";

      message(
        "Email verified. Complete your application."
      );
    }

    async function run(button, action) {

      button.disabled = true;

      try {
        await action();
      } catch (error) {
        message(error.message);
        console.error(error);
      } finally {
        button.disabled = false;
      }
    }

    $("csDoctorAccountForm").onsubmit = event => {

      event.preventDefault();

      run(event.submitter, async () => {

        if (auth.currentUser) {
          await auth.signOut();
        }

        const result = await auth
          .createUserWithEmailAndPassword(
            $("csDoctorEmail").value.trim(),
            $("csDoctorPassword").value
          );

        $("csDoctorPassword").value = "";

        await checkApplication();

        await result.user.sendEmailVerification();

        message(
          "Account created. Verification email sent. " +
          "Verify your email and return here."
        );

      });
    };

    $("csDoctorSignIn").onclick = function () {

      run(this, async () => {

        if (auth.currentUser) {
          await auth.signOut();
        }

        await auth.signInWithEmailAndPassword(
          $("csDoctorEmail").value.trim(),
          $("csDoctorPassword").value
        );

        $("csDoctorPassword").value = "";

        await checkApplication();

      });
    };

    $("csSendVerification").onclick = function () {

      run(this, async () => {

        const user = auth.currentUser;

        if (!user) {
          throw new Error("Please sign in.");
        }

        await user.reload();

        if (user.emailVerified) {
          await checkApplication();
          return;
        }

        await user.sendEmailVerification();

        message("Verification email sent.");

      });
    };

    $("csCheckVerification").onclick = function () {
      run(this, checkApplication);
    };

    $("csDoctorApplicationForm").onsubmit = event => {

      event.preventDefault();

      run(event.submitter, async () => {

        const user = auth.currentUser;

        if (!user) {
          throw new Error("Please sign in.");
        }

        await user.reload();
        await user.getIdToken(true);

        if (!user.emailVerified) {
          throw new Error("Verify your email first.");
        }

        const name = $("csDoctorName").value.trim();

        const registrationNumber =
          $("csDoctorLicense").value.trim();

        const doctorId =
          $("csDoctorProfile").value;

        if (!name || !registrationNumber || !doctorId) {
          throw new Error("Complete all fields.");
        }

        await db
          .collection("doctorApplications")
          .doc(user.uid)
          .set({

            uid: user.uid,
            name: name,
            email: user.email,
            doctorId: doctorId,
            registrationNumber: registrationNumber,
            status: "pending",

            createdAt:
              firebase.firestore.FieldValue
                .serverTimestamp()

          });

        await checkApplication();

      });
    };

    $("csCloseDoctorPortal").onclick = function () {

      run(this, async () => {

        await auth.signOut();

        overlay.remove();

        location.reload();

      });
    };

    if (auth.currentUser) {

      checkApplication().catch(error => {
        message(error.message);
      });

    }
  }

  window.openDoctorRegistration =
    openDoctorRegistration;

  const button = document.createElement("button");

  button.textContent = "Doctor Registration";

  button.style.cssText = `
    position: fixed;
    bottom: 25px;
    left: 25px;
    background: #0891b2;
    color: white;
    padding: 13px 20px;
    border: none;
    border-radius: 10px;
    font-weight: bold;
    z-index: 9990;
    cursor: pointer;
  `;

  button.onclick = openDoctorRegistration;

  document.body.appendChild(button);

  auth.onAuthStateChanged(async user => {

    button.hidden = true;

    if (!user) {
      button.hidden = false;
      return;
    }

    try {

      const profile = await db
        .collection("users")
        .doc(user.uid)
        .get();

      if (auth.currentUser?.uid === user.uid) {
        button.hidden = profile.exists;
      }

    } catch (error) {
      console.error(error);
    }

  });

  console.log("Doctor Registration Portal Loaded!");

})();
