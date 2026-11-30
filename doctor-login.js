/*
  CareSync — Specific Doctor Demo Login Helper
  Allows logging in as any doctor present in hms_doctors.
*/
(() => {
  "use strict";

  function syncDoctorUsers() {
    if (typeof DB === "undefined") return [];

    const doctors = DB.get("doctors") || [];
    const users = DB.get("users") || [];
    let usersChanged = false;
    let doctorsChanged = false;

    doctors.forEach((doc, index) => {
      const slug = String(doc.name || `doctor-${index + 1}`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ".")
        .replace(/^\.|\.$/g, "");

      let user =
        (doc.userId && users.find((u) => u.id === doc.userId)) ||
        users.find(
          (u) =>
            u.role === "doctor" &&
            String(u.name || "").toLowerCase() === String(doc.name || "").toLowerCase()
        );

      if (!user) {
        const userId = doc.userId || `doc_user_${doc.id || index + 1}`;
        user = {
          id: userId,
          name: doc.name,
          email: `${slug || "doctor"}@caresync.demo`,
          role: "doctor",
          phone: "+8801711000000"
        };
        users.push(user);
        usersChanged = true;
      }

      if (doc.userId !== user.id) {
        doc.userId = user.id;
        doctorsChanged = true;
      }
    });

    if (usersChanged) DB.set("users", users);
    if (doctorsChanged) DB.set("doctors", doctors);

    return doctors;
  }

  window.loginAsDoctor = function (doctorId) {
    const doctors = syncDoctorUsers();
    const users = DB.get("users") || [];
    const doc = doctors.find((d) => String(d.id) === String(doctorId));

    if (!doc) {
      alert("Doctor not found.");
      return;
    }

    const user = users.find((u) => u.id === doc.userId);
    if (!user || typeof routeUserToPortal !== "function") return;

    currentUser = { ...user, role: "doctor" };
    routeUserToPortal();
  };

  window.loginAsDoctorByName = function (nameQuery) {
    const doctors = syncDoctorUsers();
    const q = String(nameQuery || "").toLowerCase().trim();
    const match = doctors.find((d) => String(d.name || "").toLowerCase().includes(q));
    if (!match) {
      console.warn("No doctor matching:", nameQuery);
      return;
    }
    window.loginAsDoctor(match.id);
  };

  function mountDoctorSwitcher() {
    const doctors = syncDoctorUsers();
    const loginScreen = document.getElementById("loginScreen");
    if (!loginScreen || !doctors.length) return;

    const demoGrid = loginScreen.querySelector(".grid.grid-cols-3");
    if (!demoGrid || document.getElementById("csSpecificDoctorLogin")) return;

    const wrapper = document.createElement("div");
    wrapper.id = "csSpecificDoctorLogin";
    wrapper.className = "mt-3 flex gap-2";

    const select = document.createElement("select");
    select.id = "csDoctorLoginSelect";
    select.className = "flex-1 p-2 border border-slate-200 rounded-lg text-xs bg-white";

    doctors.forEach((doc) => {
      const option = document.createElement("option");
      option.value = doc.id;
      option.textContent = `${doc.name} (${doc.department || "General"})`;
      select.appendChild(option);
    });

    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Go";
    btn.className = "bg-cyan-600 hover:bg-cyan-700 text-white px-3 py-2 rounded-lg text-xs font-bold";
    btn.addEventListener("click", () => window.loginAsDoctor(select.value));

    wrapper.append(select, btn);
    demoGrid.parentElement.appendChild(wrapper);
  }

  window.addEventListener("DOMContentLoaded", () => {
    setTimeout(mountDoctorSwitcher, 50);
  });
})();