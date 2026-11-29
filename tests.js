
/*
  CareSync — Diagnostic Test Booking System
  File: tests.js

  Features:
  - Diagnostic test selection
  - Test fees in BDT
  - Date and time selection
  - Fasting and preparation information
  - Simulated bKash / Nagad payments
  - Automatic booking serial numbers
  - Printable confirmation
  - Patient booking history

  Academic prototype only.
  No real payments or laboratory reservations.
*/

(() => {
  "use strict";

  const STORAGE_KEY = "caresync_demo_test_bookings_v2";

  // ========================================
  // 1. AVAILABLE DIAGNOSTIC TESTS
  // ========================================

  const TESTS = [
    {
      id: "cbc",
      name: "Complete Blood Count (CBC)",
      price: 500,
      fasting: "No fasting usually required",
      preparation:
        "Fasting is generally not required. Confirm with the laboratory."
    },
    {
      id: "glucose",
      name: "Fasting Blood Glucose",
      price: 350,
      fasting: "Fasting required",
      preparation:
        "Ask the laboratory to confirm the fasting duration. Do not change prescribed medicines without medical advice."
    },
    {
      id: "lipid",
      name: "Lipid Profile",
      price: 900,
      fasting: "Depends on laboratory instructions",
      preparation:
        "Some lipid tests require fasting and others do not. Confirm with the laboratory."
    },
    {
      id: "thyroid",
      name: "Thyroid Function Test (TSH)",
      price: 750,
      fasting: "Usually no fasting required",
      preparation:
        "Confirm preparation and medication instructions with the laboratory."
    },
    {
      id: "urine",
      name: "Urine Routine Examination",
      price: 300,
      fasting: "Usually no fasting required",
      preparation:
        "Follow the laboratory's specimen collection instructions."
    },
    {
      id: "xray",
      name: "Chest X-ray",
      price: 800,
      fasting: "Usually no fasting required",
      preparation:
        "Follow radiology instructions and inform the team if pregnancy is possible."
    },
    {
      id: "ecg",
      name: "Electrocardiogram (ECG)",
      price: 600,
      fasting: "Usually no fasting required",
      preparation:
        "Follow the testing center's preparation instructions."
    },
    {
      id: "ultrasound",
      name: "Abdominal Ultrasound",
      price: 1300,
      fasting: "Depends on examination",
      preparation:
        "Fasting or bladder preparation may be required. Confirm the exact instructions with the testing center."
    }
  ];

  const TIME_SLOTS = [
    "09:00 AM",
    "09:30 AM",
    "10:00 AM",
    "10:30 AM",
    "11:00 AM",
    "11:30 AM",
    "12:00 PM",
    "02:00 PM",
    "02:30 PM",
    "03:00 PM",
    "03:30 PM",
    "04:00 PM"
  ];

  // ========================================
  // 2. HELPERS
  // ========================================

  function $(id) {
    return document.getElementById(id);
  }

  function element(tag, className = "", text = "") {
    const item = document.createElement(tag);
    item.className = className;
    item.textContent = text;
    return item;
  }

  function button(text, callback) {
    const item = element(
      "button",
      "cs-test-button",
      text
    );

    item.type = "button";
    item.addEventListener("click", callback);

    return item;
  }

  function currentPatient() {
    try {
      const account =
        typeof currentUser !== "undefined"
          ? currentUser
          : null;

      if (!account || account.role !== "patient") {
        return null;
      }

      const firebaseUser = window.auth?.currentUser;

      // Require the authenticated Firebase patient.
      if (!firebaseUser) return null;

      if (
        String(account.email || "").toLowerCase() !==
        String(firebaseUser.email || "").toLowerCase()
      ) {
        return null;
      }

      return {
        id: firebaseUser.uid,
        name: account.name || firebaseUser.displayName || "Patient",
        email: firebaseUser.email
      };
    } catch (error) {
      console.error("Patient session error:", error);
      return null;
    }
  }

  function readBookings() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "[]"
      );

      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function saveBookings(bookings) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(bookings)
    );
  }

  function formatDate(dateString) {
    return new Date(
      dateString + "T12:00:00"
    ).toLocaleDateString("en-BD", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  function localDateString(date) {
    return (
      date.getFullYear() +
      "-" +
      String(date.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(date.getDate()).padStart(2, "0")
    );
  }

  function createField(label, type, options = []) {
    const wrapper = element("label", "cs-test-field");

    wrapper.append(
      element("span", "", label)
    );

    const input = document.createElement(
      type === "select" ? "select" : "input"
    );

    if (type === "select") {
      options.forEach(([value, title]) => {
        const option = element("option", "", title);
        option.value = value;
        input.append(option);
      });
    } else {
      input.type = type;
    }

    input.required = true;
    wrapper.append(input);

    return { wrapper, input };
  }

  // ========================================
  // 3. DESIGN AND STYLING
  // ========================================

  function installStyles() {
    if ($("csTestStyles")) return;

    const style = document.createElement("style");
    style.id = "csTestStyles";

    style.textContent = `
      #csTestPanel {
        margin-top: 25px;
        background: #ffffff;
        color: #123047;
        border: 1px solid #dce9ef;
        border-radius: 22px;
        padding: 25px;
        box-shadow: 0 8px 30px rgba(0,0,0,.05);
      }

      #csTestPanel h2 {
        font-size: 23px;
        font-weight: 800;
        margin-bottom: 10px;
      }

      #csTestPanel h3 {
        font-size: 19px;
        font-weight: 800;
        margin-bottom: 15px;
      }

      #csTestPanel .cs-test-muted {
        font-size: 13px;
        color: #64748b;
        line-height: 1.7;
        margin-bottom: 15px;
      }

      #csTestPanel .cs-test-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 16px;
      }

      #csTestPanel .cs-test-field {
        display: flex;
        flex-direction: column;
        gap: 7px;
        font-size: 13px;
        font-weight: 700;
      }

      #csTestPanel input,
      #csTestPanel select {
        width: 100%;
        padding: 12px;
        border: 1px solid #cbd5e1;
        border-radius: 11px;
        background: white;
        color: #123047;
      }

      #csTestPanel .cs-test-button {
        background: #0895a9;
        color: white;
        border: none;
        border-radius: 11px;
        padding: 13px 19px;
        font-weight: 700;
        cursor: pointer;
        margin-top: 12px;
        margin-right: 8px;
      }

      #csTestPanel .cs-test-button:hover {
        background: #087c91;
      }

      #csTestPanel .cs-test-note {
        padding: 16px;
        border-radius: 12px;
        background: #eaf8fa;
        border: 1px solid #c6ebef;
        font-size: 13px;
        line-height: 1.8;
        margin: 20px 0;
      }

      #csTestPanel .cs-test-receipt {
        margin-top: 25px;
        padding: 22px;
        border: 1px dashed #0895a9;
        border-radius: 16px;
        background: #f4fbfd;
      }

      #csTestPanel .cs-test-row {
        border-bottom: 1px solid #e2e8f0;
        padding: 12px 0;
        font-size: 14px;
        line-height: 1.6;
      }

      #csTestPanel .cs-test-error {
        color: #b42318;
        font-size: 13px;
        margin: 12px 0;
      }

      #csTestPanel .cs-test-success {
        color: #047857;
        font-weight: 800;
        font-size: 15px;
        margin: 12px 0;
      }

      #csTestPanel .cs-test-history {
        margin-top: 35px;
      }

      @media (max-width: 650px) {
        #csTestPanel {
          padding: 17px;
        }

        #csTestPanel .cs-test-grid {
          grid-template-columns: 1fr;
        }
      }

      @media print {
        body * {
          visibility: hidden !important;
        }

        #csTestReceipt,
        #csTestReceipt * {
          visibility: visible !important;
        }

        #csTestReceipt {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          background: white !important;
        }
      }
    `;

    document.head.append(style);
  }

  // ========================================
  // 4. BOOKING SERIAL NUMBER
  // ========================================

  function generateSerial(bookings, date, time) {
    const sameSlot = bookings.filter(
      (booking) =>
        booking.date === date &&
        booking.time === time
    );

    return sameSlot.length + 1;
  }

  function generateBookingId() {
    const random = Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase();

    return "CS-TEST-" + Date.now() + "-" + random;
  }

  // ========================================
  // 5. BOOKING FORM
  // ========================================

  function renderTestBooking() {
    const root = $("csTestPanel");
    if (!root) return;

    root.replaceChildren();

    root.append(
      element("h2", "", "Diagnostic Test Booking"),
      element(
        "p",
        "cs-test-muted",
        "Select a diagnostic test, choose your testing schedule and complete the simulated payment process."
      )
    );

    const patient = currentPatient();

    if (!patient) {
      root.append(
        element(
          "p",
          "cs-test-error",
          "Please sign in with your registered Firebase patient account to book a test."
        )
      );
      return;
    }

    const form = document.createElement("form");
    const grid = element("div", "cs-test-grid");

    const test = createField(
      "Select Diagnostic Test",
      "select",
      TESTS.map((item) => [
        item.id,
        item.name + " — ৳" + item.price
      ])
    );

    const date = createField(
      "Testing Date",
      "date"
    );

    date.input.min = localDateString(new Date());

    const time = createField(
      "Testing Time",
      "select",
      TIME_SLOTS.map((item) => [item, item])
    );

    const payment = createField(
      "Payment Method",
      "select",
      [
        ["bKash", "bKash"],
        ["Nagad", "Nagad"],
        ["Cash", "Pay at Hospital Counter"]
      ]
    );

    grid.append(
      test.wrapper,
      date.wrapper,
      time.wrapper,
      payment.wrapper
    );

    form.append(grid);

    // ========================================
    // 6. TEST PREPARATION INSTRUCTIONS
    // ========================================

    const preparation = element(
      "div",
      "cs-test-note"
    );

    function updatePreparation() {
      const selected = TESTS.find(
        (item) => item.id === test.input.value
      );

      if (!selected) return;

      preparation.replaceChildren();

      preparation.append(
        element(
          "p",
          "",
          "Test: " + selected.name
        ),
        element(
          "p",
          "",
          "Test Fee: ৳" + selected.price
        ),
        element(
          "p",
          "",
          "Fasting: " + selected.fasting
        ),
        element(
          "p",
          "",
          "Preparation: " + selected.preparation
        )
      );
    }

    test.input.addEventListener(
      "change",
      updatePreparation
    );

    updatePreparation();
    form.append(preparation);

    const paymentNotice = element(
      "p",
      "cs-test-muted",
      "Payment simulation: Selecting bKash or Nagad records a simulated paid status. No money is transferred. Never enter a real PIN or OTP."
    );

    form.append(paymentNotice);

    const error = element(
      "p",
      "cs-test-error"
    );

    error.setAttribute("role", "alert");
    form.append(error);

    const submit = element(
      "button",
      "cs-test-button",
      "Confirm Test Booking & Payment"
    );

    submit.type = "submit";
    form.append(submit);

    const receipt = element("div");
    receipt.id = "csTestReceipt";

    // ========================================
    // 7. CONFIRM BOOKING
    // ========================================

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      error.textContent = "";

      const activePatient = currentPatient();

      if (
        !activePatient ||
        activePatient.id !== patient.id
      ) {
        error.textContent =
          "Your session has changed. Please sign in again.";
        return;
      }

      if (
        !date.input.value ||
        date.input.value < localDateString(new Date())
      ) {
        error.textContent =
          "Please select a valid testing date.";
        return;
      }

      const selectedTest = TESTS.find(
        (item) => item.id === test.input.value
      );

      if (!selectedTest) {
        error.textContent =
          "Please select a diagnostic test.";
        return;
      }

      const bookings = readBookings();

      const serial = generateSerial(
        bookings,
        date.input.value,
        time.input.value
      );

      const method = payment.input.value;

      const paymentStatus =
        method === "Cash"
          ? "Pending"
          : "Paid (Simulated)";

      const booking = {
        id: generateBookingId(),

        patientId: patient.id,
        patientName: patient.name,
        patientEmail: patient.email,

        testId: selectedTest.id,
        testName: selectedTest.name,
        price: selectedTest.price,

        fasting: selectedTest.fasting,
        preparation: selectedTest.preparation,

        date: date.input.value,
        time: time.input.value,
        serialNumber: serial,

        paymentMethod: method,
        paymentStatus: paymentStatus,

        bookingStatus: "Requested",
        createdAt: new Date().toISOString()
      };

      bookings.push(booking);
      saveBookings(bookings);

      showReceipt(receipt, booking);
      renderHistory();

      receipt.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });

    root.append(form, receipt);

    const history = element(
      "section",
      "cs-test-history"
    );

    history.id = "csTestHistory";

    root.append(history);

    renderHistory();
  }

  // ========================================
  // 8. BOOKING CONFIRMATION RECEIPT
  // ========================================

  function showReceipt(container, booking) {
    container.replaceChildren();

    const card = element(
      "div",
      "cs-test-receipt"
    );

    card.append(
      element(
        "h3",
        "",
        "CareSync Test Booking Confirmation"
      ),
      element(
        "p",
        "cs-test-success",
        "Booking request recorded successfully!"
      )
    );

    const information = [
      ["Booking ID", booking.id],
      ["Patient", booking.patientName],
      ["Test", booking.testName],
      ["Serial Number", "#" + booking.serialNumber],
      ["Testing Date", formatDate(booking.date)],
      ["Testing Time", booking.time],
      ["Test Fee", "৳" + booking.price],
      ["Payment Method", booking.paymentMethod],
      ["Payment Status", booking.paymentStatus],
      ["Booking Status", booking.bookingStatus],
      ["Fasting Requirement", booking.fasting],
      ["Preparation Instructions", booking.preparation]
    ];

    information.forEach(([label, value]) => {
      const row = element(
        "p",
        "cs-test-row"
      );

      const strong = element(
        "strong",
        "",
        label + ": "
      );

      row.append(
        strong,
        document.createTextNode(String(value))
      );

      card.append(row);
    });

    card.append(
      element(
        "p",
        "cs-test-muted",
        "Academic simulation: No real payment or laboratory reservation has been confirmed. Verify all preparation instructions with the laboratory."
      )
    );

    card.append(
      button(
        "Print Confirmation",
        () => window.print()
      )
    );

    container.append(card);
  }

  // ========================================
  // 9. PATIENT BOOKING HISTORY
  // ========================================

  function renderHistory() {
    const history = $("csTestHistory");
    const patient = currentPatient();

    if (!history) return;

    history.replaceChildren(
      element(
        "h2",
        "",
        "My Diagnostic Test Bookings"
      )
    );

    if (!patient) return;

    const bookings = readBookings()
      .filter(
        (booking) =>
          booking.patientId === patient.id
      )
      .reverse();

    if (bookings.length === 0) {
      history.append(
        element(
          "p",
          "cs-test-muted",
          "You have not booked any diagnostic tests yet."
        )
      );
      return;
    }

    bookings.forEach((booking) => {
      const row = element(
        "div",
        "cs-test-row"
      );

      row.append(
        element(
          "p",
          "",
          booking.testName
        ),
        element(
          "p",
          "",
          "Date: " +
            formatDate(booking.date) +
            " | Time: " +
            booking.time
        ),
        element(
          "p",
          "",
          "Serial Number: #" +
            booking.serialNumber
        ),
        element(
          "p",
          "",
          "Payment: " +
            booking.paymentStatus
        )
      );

      row.append(
        button(
          "View Confirmation",
          () => {
            showReceipt(
              $("csTestReceipt"),
              booking
            );

            $("csTestReceipt").scrollIntoView({
              behavior: "smooth"
            });
          }
        )
      );

      history.append(row);
    });
  }

  // ========================================
  // 10. ADD TO PATIENT DASHBOARD
  // ========================================

  function mountTestBooking() {
    installStyles();

    const patientScreen = $("patientScreen");

    if (!patientScreen) {
      console.warn(
        "CareSync: patientScreen not found."
      );
      return;
    }

    if (!$("csTestPanel")) {
      const panel = element("section");
      panel.id = "csTestPanel";

      patientScreen.append(panel);
    }

    renderTestBooking();
  }

  // ========================================
  // 11. CONNECT TO CARESYNC NAVIGATION
  // ========================================

  if (typeof window.showScreen === "function") {
    const originalShowScreen = window.showScreen;

    window.showScreen = function(screenId) {
      const result = originalShowScreen.apply(
        this,
        arguments
      );

      if (screenId === "patientScreen") {
        mountTestBooking();
      }

      return result;
    };
  }

  // Refresh when Firebase authentication changes.
  if (window.auth?.onAuthStateChanged) {
    window.auth.onAuthStateChanged(() => {
      if ($("csTestPanel")) {
        renderTestBooking();
      }
    });
  }

  // ========================================
  // 12. INITIALIZE
  // ========================================

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      mountTestBooking
    );
  } else {
    mountTestBooking();
  }

})();
