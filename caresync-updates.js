
/*
  CareSync Hospital Management System
  Additional Features Module

  Features:
  1. Enhanced doctor management
  2. Custom doctor appointment slots
  3. Dynamic doctor department filtering
  4. Prescription-based medicine requests
  5. Patient medicine request history
  6. Admin medicine request management

  IMPORTANT:
  Academic demonstration only.
  Medicine requests use localStorage.
  No real pharmacy orders, payments, or deliveries.
*/

(() => {
  "use strict";

  // ==========================================
  // 1. HELPER FUNCTIONS
  // ==========================================

  const $ = (id) => document.getElementById(id);

  function createElement(tag, className = "", text = "") {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  }

  function createButton(text, callback, className = "") {
    const button = createElement(
      "button",
      className ||
        "bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded-xl text-xs font-bold",
      text
    );

    button.type = "button";
    button.addEventListener("click", callback);

    return button;
  }

  function createCard(title) {
    const card = createElement(
      "div",
      "bg-white text-slate-800 border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3"
    );

    card.append(
      createElement("h3", "font-bold text-lg", title)
    );

    return card;
  }

  function createInput(label, type = "text", value = "") {
    const wrapper = createElement(
      "label",
      "block text-xs font-semibold text-slate-700"
    );

    wrapper.append(
      createElement("span", "block mb-1", label)
    );

    const input = createElement(
      "input",
      "w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
    );

    input.type = type;
    input.value = value;

    wrapper.append(input);

    return {
      wrapper,
      input
    };
  }

  function createSelect(label, options) {
    const wrapper = createElement(
      "label",
      "block text-xs font-semibold text-slate-700"
    );

    wrapper.append(
      createElement("span", "block mb-1", label)
    );

    const select = createElement(
      "select",
      "w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
    );

    options.forEach((value) => {
      const option = createElement("option", "", value);
      option.value = value;
      select.append(option);
    });

    wrapper.append(select);

    return {
      wrapper,
      input: select
    };
  }

  function getCurrentUser() {
    try {
      return typeof currentUser !== "undefined"
        ? currentUser
        : null;
    } catch {
      return null;
    }
  }

  function getDatabase(key) {
    try {
      return typeof DB !== "undefined"
        ? DB.get(key)
        : [];
    } catch {
      return [];
    }
  }

  function saveDatabase(key, data) {
    if (typeof DB !== "undefined") {
      DB.set(key, data);
    }
  }

  function notify(message) {
    if (typeof showToast === "function") {
      showToast(message);
    } else {
      alert(message);
    }
  }

  // ==========================================
  // 2. MEDICINE REQUEST STORAGE
  // ==========================================

  const medicineStore = {
    get() {
      try {
        return JSON.parse(
          localStorage.getItem("hms_medicine_orders") || "[]"
        );
      } catch {
        return [];
      }
    },

    set(orders) {
      localStorage.setItem(
        "hms_medicine_orders",
        JSON.stringify(orders)
      );
    }
  };

  // ==========================================
  // 3. MORE DOCTOR OPTIONS
  // ==========================================

  function setupDoctorOptions() {
    const form = $("doctorForm");

    if (form && !$("csExtraDoctorOptions")) {
      const extra = createElement(
        "div",
        "space-y-3"
      );

      extra.id = "csExtraDoctorOptions";

      const slots = createInput(
        "Available time slots (separate with commas)",
        "text",
        "05:00 PM, 05:30 PM, 06:00 PM"
      );

      slots.input.id = "csDoctorSlots";

      extra.append(slots.wrapper);

      const submit = form.querySelector(
        '[type="submit"]'
      );

      if (submit) {
        form.insertBefore(extra, submit);
      } else {
        form.append(extra);
      }
    }

    // Update patient department filter
    const filter = $("filterSpecialty");

    if (filter) {
      const previousValue = filter.value;

      const departments = [
        ...new Set(
          getDatabase("doctors")
            .map((doctor) => doctor.department)
            .filter(Boolean)
        )
      ].sort();

      filter.replaceChildren();

      const all = createElement(
        "option",
        "",
        "All Departments"
      );

      all.value = "ALL";
      filter.append(all);

      departments.forEach((department) => {
        const option = createElement(
          "option",
          "",
          department
        );

        option.value = department;
        filter.append(option);
      });

      const exists = [...filter.options].some(
        (option) => option.value === previousValue
      );

      filter.value = exists
        ? previousValue
        : "ALL";
    }

    // Admin instructions
    const admin = $("adminScreen");

    if (admin && !$("csDoctorHelp")) {
      const help = createCard(
        "More Doctor Options"
      );

      help.id = "csDoctorHelp";

      help.append(
        createElement(
          "p",
          "text-sm text-slate-600",
          "Use Add Doctor to enter any department, degree, consultation fee, chamber room and custom appointment slots. New doctors appear in the patient directory. Demo data is saved in this browser."
        )
      );

      admin.prepend(help);
    }
  }

  // ==========================================
  // 4. EXTEND ADD DOCTOR FUNCTION
  // ==========================================

  if (typeof handleSaveDoctor === "function") {
    const originalSaveDoctor = handleSaveDoctor;

    window.handleSaveDoctor = function(event) {
      const user = getCurrentUser();

      if (!user || user.role !== "admin") {
        event.preventDefault();
        notify(
          "Admin view required for this demo."
        );
        return;
      }

      const slotsText =
        $("csDoctorSlots")?.value || "";

      const before = getDatabase("doctors")
        .map((doctor) => doctor.id);

      originalSaveDoctor(event);

      const doctors = getDatabase("doctors");

      const newDoctor = doctors.find(
        (doctor) => !before.includes(doctor.id)
      );

      if (newDoctor) {
        const slots = slotsText
          .split(",")
          .map((slot) => slot.trim())
          .filter(Boolean)
          .slice(0, 20);

        if (slots.length) {
          newDoctor.timeSlots = slots;
        }

        saveDatabase("doctors", doctors);

        notify(
          "Doctor added successfully to the demo directory."
        );
      }

      setupDoctorOptions();
    };
  }

  // ==========================================
  // 5. GET PATIENT PRESCRIPTIONS
  // ==========================================

  function getPatientPrescriptions() {
    const user = getCurrentUser();

    if (!user || user.role !== "patient") {
      return [];
    }

    return getDatabase("prescriptions").filter(
      (prescription) =>
        prescription.patientId === user.id &&
        Array.isArray(prescription.medicines) &&
        prescription.medicines.length > 0
    );
  }

  // ==========================================
  // 6. OPEN MEDICINE REQUEST WINDOW
  // ==========================================

  function openMedicineOrder(prescription) {
    const user = getCurrentUser();

    if (
      !user ||
      user.role !== "patient" ||
      prescription.patientId !== user.id
    ) {
      notify(
        "Please sign in as the patient who owns this prescription."
      );
      return;
    }

    const modal = $("csOrderModal");

    if (!modal) return;

    modal.replaceChildren();
    modal.classList.remove("hidden");

    const panel = createCard(
      "Request Prescribed Medicines (DEMO)"
    );

    panel.classList.add(
      "max-w-lg",
      "w-full",
      "max-h-[90vh]",
      "overflow-y-auto"
    );

    panel.append(
      createElement(
        "p",
        "text-xs text-amber-700",
        "Demonstration request only. No real pharmacy fulfillment, payment, medical verification or delivery. Use fictional information."
      )
    );

    panel.append(
      createElement(
        "p",
        "text-sm",
        "Prescription: " +
          (prescription.doctorName || "Doctor") +
          " • " +
          (prescription.date || "")
      )
    );

    const selectedItems = [];

    prescription.medicines.forEach((medicine) => {
      const label = createElement(
        "label",
        "flex items-start gap-3 p-2 border rounded-lg text-sm"
      );

      const checkbox = document.createElement(
        "input"
      );

      checkbox.type = "checkbox";
      checkbox.checked = true;
      checkbox.className = "mt-1";

      const medicineName =
        medicine.name || "Medicine";

      const medicineDose =
        medicine.dose || "";

      const medicineDuration =
        medicine.duration || "";

      label.append(
        checkbox,
        createElement(
          "span",
          "",
          medicineName +
            " — " +
            medicineDose +
            " — " +
            medicineDuration
        )
      );

      panel.append(label);

      selectedItems.push({
        checkbox,
        medicine: {
          name: String(medicineName),
          dose: String(medicineDose),
          duration: String(medicineDuration)
        }
      });
    });

    const note = createInput(
      "Optional request note (demo)",
      "text"
    );

    panel.append(note.wrapper);

    const actions = createElement(
      "div",
      "flex flex-wrap gap-2"
    );

    actions.append(
      createButton(
        "Submit Demo Request",
        () => {
          const selectedMedicines = selectedItems
            .filter((item) => item.checkbox.checked)
            .map((item) => item.medicine);

          if (!selectedMedicines.length) {
            notify(
              "Please select at least one prescribed medicine."
            );
            return;
          }

          const orders = medicineStore.get();

          orders.push({
            id: "MED-" + Date.now(),
            patientId: user.id,
            patientName: user.name || "Patient",
            prescriptionId: prescription.id,
            medicines: selectedMedicines,
            note: note.input.value.trim().slice(0, 250),
            status: "Requested",
            createdAt: new Date().toISOString()
          });

          medicineStore.set(orders);

          modal.classList.add("hidden");

          renderMedicineOrders();

          notify(
            "Demo medicine request saved in this browser."
          );
        }
      )
    );

    actions.append(
      createButton(
        "Cancel",
        () => modal.classList.add("hidden"),
        "bg-slate-100 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold"
      )
    );

    panel.append(actions);
    modal.append(panel);
  }

  // ==========================================
  // 7. PATIENT MEDICINE REQUEST HISTORY
  // ==========================================

  function renderMedicineOrders() {
    const user = getCurrentUser();

    const patientPanel = $("csPatientOrders");
    const adminPanel = $("csAdminOrders");

    if (patientPanel) {
      patientPanel.replaceChildren(
        createElement(
          "h3",
          "text-lg font-bold",
          "Prescription Medicine Requests"
        )
      );

      patientPanel.append(
        createElement(
          "p",
          "text-xs text-slate-500",
          "Academic demonstration only. Requests are stored locally, not sent to a pharmacy or Firebase."
        )
      );

      if (user?.role === "patient") {
        const prescriptions =
          getPatientPrescriptions();

        if (!prescriptions.length) {
          patientPanel.append(
            createElement(
              "p",
              "text-sm text-slate-500",
              "No prescriptions containing medicines are available for this account in this browser."
            )
          );
        }

        prescriptions.forEach((prescription) => {
          const row = createElement(
            "div",
            "flex flex-wrap items-center justify-between gap-2 p-3 border rounded-xl"
          );

          row.append(
            createElement(
              "div",
              "text-sm",
              (prescription.doctorName || "Doctor") +
                " • " +
                (prescription.date || "") +
                " • " +
                prescription.medicines.length +
                " medicine(s)"
            )
          );

          row.append(
            createButton(
              "Request Medicines",
              () => openMedicineOrder(prescription)
            )
          );

          patientPanel.append(row);
        });

        const orders = medicineStore
          .get()
          .filter((order) => order.patientId === user.id)
          .reverse();

        patientPanel.append(
          createElement(
            "h4",
            "font-semibold text-sm mt-3",
            "My Requests"
          )
        );

        if (!orders.length) {
          patientPanel.append(
            createElement(
              "p",
              "text-sm text-slate-500",
              "No medicine requests yet."
            )
          );
        }

        orders.forEach((order) => {
          patientPanel.append(
            createElement(
              "p",
              "text-sm p-2 bg-slate-50 rounded-lg",
              order.id +
                " • " +
                order.status +
                " • " +
                order.medicines
                  .map((medicine) => medicine.name)
                  .join(", ")
            )
          );
        });
      }
    }

    // ==========================================
    // 8. ADMIN MEDICINE REQUEST MANAGEMENT
    // ==========================================

    if (adminPanel) {
      adminPanel.replaceChildren(
        createElement(
          "h3",
          "text-lg font-bold",
          "Medicine Requests — Demo Management"
        )
      );

      adminPanel.append(
        createElement(
          "p",
          "text-xs text-slate-500",
          "Status changes are local demo records only. No real pharmacy fulfillment is performed."
        )
      );

      if (user?.role === "admin") {
        const orders = medicineStore
          .get()
          .slice()
          .reverse();

        if (!orders.length) {
          adminPanel.append(
            createElement(
              "p",
              "text-sm text-slate-500",
              "No medicine requests yet on this browser."
            )
          );
        }

        orders.forEach((order) => {
          const row = createElement(
            "div",
            "p-3 border rounded-xl space-y-2"
          );

          row.append(
            createElement(
              "p",
              "text-sm font-semibold",
              order.id +
                " • " +
                order.patientName +
                " • " +
                order.medicines
                  .map((medicine) => medicine.name)
                  .join(", ")
            )
          );

          const status = createSelect(
            "Request Status",
            [
              "Requested",
              "Reviewed",
              "Unavailable",
              "Cancelled"
            ]
          );

          status.input.value = order.status;

          status.input.addEventListener(
            "change",
            () => {
              const allOrders = medicineStore.get();

              const target = allOrders.find(
                (item) => item.id === order.id
              );

              if (target) {
                target.status = status.input.value;

                medicineStore.set(allOrders);

                renderMedicineOrders();
              }
            }
          );

          row.append(status.wrapper);
          adminPanel.append(row);
        });
      }
    }
  }

  // ==========================================
  // 9. ADD NEW DASHBOARD SECTIONS
  // ==========================================

  function mountUpdates() {
    const patientScreen = $("patientScreen");

    if (patientScreen && !$("csPatientOrders")) {
      const panel = createCard(
        "Prescription Medicine Requests"
      );

      panel.id = "csPatientOrders";

      patientScreen.append(panel);
    }

    const adminScreen = $("adminScreen");

    if (adminScreen && !$("csAdminOrders")) {
      const panel = createCard(
        "Medicine Requests"
      );

      panel.id = "csAdminOrders";

      adminScreen.append(panel);
    }

    if (!$("csOrderModal")) {
      const modal = createElement(
        "div",
        "hidden fixed inset-0 z-[60] bg-slate-900/60 flex items-center justify-center p-4"
      );

      modal.id = "csOrderModal";

      document.body.append(modal);
    }

    setupDoctorOptions();
    renderMedicineOrders();
  }

  // ==========================================
  // 10. CONNECT TO EXISTING CARESYNC SCREENS
  // ==========================================

  if (typeof showScreen === "function") {
    const originalShowScreen = showScreen;

    window.showScreen = function(screenId) {
      const result = originalShowScreen(screenId);

      if (
        screenId === "patientScreen" ||
        screenId === "adminScreen"
      ) {
        setupDoctorOptions();
        renderMedicineOrders();
      }

      return result;
    };
  }

  if (typeof renderPatientDoctorList === "function") {
    const originalDoctorList =
      renderPatientDoctorList;

    window.renderPatientDoctorList = function(...args) {
      setupDoctorOptions();

      return originalDoctorList(...args);
    };
  }

  // ==========================================
  // 11. START THE UPDATE MODULE
  // ==========================================

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      mountUpdates
    );
  } else {
    mountUpdates();
  }

  // ==========================================
  // 12 ADDITIONAL DEMO DOCTORS
  // ==========================================

  function addDemoDoctors() {
    const doctors = getDatabase("doctors");

    const newDoctors = [
      {
        id: "CS-DOC-101",
        name: "Dr. Ayesha Rahman",
        department: "Cardiology",
        degree: "MBBS, MD (Cardiology)",
        room: "C-101",
        fee: 1000,
        timeSlots: ["10:00 AM", "10:30 AM", "11:00 AM"]
      },
      {
        id: "CS-DOC-102",
        name: "Dr. Tanvir Ahmed",
        department: "Neurology",
        degree: "MBBS, MD (Neurology)",
        room: "C-102",
        fee: 1200,
        timeSlots: ["11:00 AM", "11:30 AM", "12:00 PM"]
      },
      {
        id: "CS-DOC-103",
        name: "Dr. Nusrat Jahan",
        department: "Pediatrics",
        degree: "MBBS, DCH",
        room: "C-103",
        fee: 800,
        timeSlots: ["09:00 AM", "09:30 AM", "10:00 AM"]
      },
      {
        id: "CS-DOC-104",
        name: "Dr. Farzana Islam",
        department: "Gynecology",
        degree: "MBBS, FCPS (OBGYN)",
        room: "C-104",
        fee: 1000,
        timeSlots: ["03:00 PM", "03:30 PM", "04:00 PM"]
      },
      {
        id: "CS-DOC-105",
        name: "Dr. Rafiul Karim",
        department: "Dermatology",
        degree: "MBBS, DDV",
        room: "C-105",
        fee: 900,
        timeSlots: ["04:00 PM", "04:30 PM", "05:00 PM"]
      },
      {
        id: "CS-DOC-106",
        name: "Dr. Imran Hossain",
        department: "Orthopedics",
        degree: "MBBS, MS (Orthopedics)",
        room: "C-106",
        fee: 1100,
        timeSlots: ["05:00 PM", "05:30 PM", "06:00 PM"]
      },
      {
        id: "CS-DOC-107",
        name: "Dr. Samira Chowdhury",
        department: "ENT",
        degree: "MBBS, MS (ENT)",
        room: "C-107",
        fee: 800,
        timeSlots: ["10:00 AM", "10:30 AM", "11:00 AM"]
      },
      {
        id: "CS-DOC-108",
        name: "Dr. Mahmud Hasan",
        department: "Ophthalmology",
        degree: "MBBS, DO",
        room: "C-108",
        fee: 900,
        timeSlots: ["02:00 PM", "02:30 PM", "03:00 PM"]
      },
      {
        id: "CS-DOC-109",
        name: "Dr. Sabrina Akter",
        department: "Gastroenterology",
        degree: "MBBS, MD (Gastroenterology)",
        room: "C-109",
        fee: 1200,
        timeSlots: ["06:00 PM", "06:30 PM", "07:00 PM"]
      },
      {
        id: "CS-DOC-110",
        name: "Dr. Fahim Rahman",
        department: "Psychiatry",
        degree: "MBBS, MD (Psychiatry)",
        room: "C-110",
        fee: 1000,
        timeSlots: ["03:00 PM", "03:30 PM", "04:00 PM"]
      },
      {
        id: "CS-DOC-111",
        name: "Dr. Sadia Sultana",
        department: "General Medicine",
        degree: "MBBS, FCPS (Medicine)",
        room: "C-111",
        fee: 700,
        timeSlots: ["09:00 AM", "09:30 AM", "10:00 AM"]
      },
      {
        id: "CS-DOC-112",
        name: "Dr. Arif Uddin",
        department: "Dentistry",
        degree: "BDS, FCPS",
        room: "C-112",
        fee: 800,
        timeSlots: ["04:00 PM", "04:30 PM", "05:00 PM"]
      }
    ];

    let added = 0;

    newDoctors.forEach((doctor) => {
      const exists = doctors.some(
        (existing) => String(existing.id) === doctor.id
      );

      if (!exists) {
        doctors.push({
          ...doctor,
          specialty: doctor.department,
          qualification: doctor.degree,
          chamber: doctor.room,
          consultationFee: doctor.fee,
          slots: doctor.timeSlots,
          status: "Active",
          active: true
        });

        added++;
      }
    });

    if (added > 0) {
      saveDatabase("doctors", doctors);
      console.log(
        "CareSync: Added " + added + " demo doctors."
      );
    }
  }

  // Run once on page load; IDs prevent duplicates.
  addDemoDoctors();

  // Refresh the directory after adding doctors.
  if (typeof renderPatientDoctorList === "function") {
    renderPatientDoctorList();
  }

})();
