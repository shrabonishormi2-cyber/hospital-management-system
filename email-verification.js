
/*
 CareSync — Firebase Email Verification
 Uses Firebase Authentication Compat SDK
*/

(() => {
  "use strict";

  function getAuth() {
    return window.auth || null;
  }

  async function sendVerificationEmail() {
    const auth = getAuth();

    if (!auth || !auth.currentUser) {
      alert("Please register or log in first.");
      return;
    }

    const user = auth.currentUser;

    await user.reload();

    if (user.emailVerified) {
      alert("Your email is already verified.");
      return;
    }

    try {
      await user.sendEmailVerification();

      alert(
        "Verification email sent! Please check your inbox and spam folder."
      );
    } catch (error) {
      console.error(error);

      alert(
        "Unable to send verification email: " +
        error.message
      );
    }
  }

  async function checkEmailVerification() {
    const auth = getAuth();

    if (!auth || !auth.currentUser) {
      alert("Please log in first.");
      return false;
    }

    await auth.currentUser.reload();

    if (auth.currentUser.emailVerified) {
      alert("Email successfully verified!");
      return true;
    }

    alert(
      "Your email is not verified yet. " +
      "Please open the verification link in your email."
    );

    return false;
  }

  window.CareSyncEmailVerification = {
    send: sendVerificationEmail,
    check: checkEmailVerification
  };

  // Send a verification email when a new account is created.
  // This listener detects newly created accounts.
  const auth = getAuth();

  if (auth) {
    auth.onAuthStateChanged(async (user) => {
      if (!user || user.emailVerified) return;

      // Avoid repeated automatic emails on every page refresh.
      const key = "cs_verification_sent_" + user.uid;

      if (sessionStorage.getItem(key)) return;

      const creationTime = user.metadata?.creationTime;

      if (!creationTime) return;

      const accountAge =
        Date.now() - new Date(creationTime).getTime();

      // Send automatically only for accounts created
      // during the last 30 seconds.
      if (accountAge >= 0 && accountAge < 30000) {
        sessionStorage.setItem(key, "1");

        try {
          await user.sendEmailVerification();
          console.log("CareSync verification email sent.");
        } catch (error) {
          sessionStorage.removeItem(key);
          console.error(
            "Verification email error:",
            error
          );
        }
      }
    });
  }
})();
