
/*
  CareSync — Modern Welcome Page
  Separate file: welcome.js

  Uses the existing #welcomeScreen element.
  Does not change Firebase Authentication or Firestore.
*/

(() => {
  "use strict";

  const STYLE_ID = "cs-welcome-styles";

  // Replace this image path with your own doctor photograph.
  // Save the image inside an "images" folder.
  const DOCTOR_IMAGE = "images/bengali-doctor.png";

  const services = [
    {
      icon: "fa-calendar-check",
      title: "Book Appointments",
      description: "Find a specialist and choose a consultation slot.",
      action: "appointment"
    },
    {
      icon: "fa-file-prescription",
      title: "Digital Prescriptions",
      description: "Access prescriptions through your patient portal.",
      action: "login"
    },
    {
      icon: "fa-pills",
      title: "Medicine Requests",
      description: "Request prescribed medicines in the demo portal.",
      action: "login"
    },
    {
      icon: "fa-heart-pulse",
      title: "Patient Records",
      description: "Manage your healthcare information in one place.",
      action: "login"
    }
  ];

  const demoDoctors = [
    {
      name: "Dr. Ayesha Rahman",
      department: "Cardiology",
      degree: "MBBS, MD (Cardiology)",
      fee: 1000
    },
    {
      name: "Dr. Tanvir Ahmed",
      department: "Neurology",
      degree: "MBBS, MD (Neurology)",
      fee: 1200
    },
    {
      name: "Dr. Nusrat Jahan",
      department: "Pediatrics",
      degree: "MBBS, DCH",
      fee: 800
    },
    {
      name: "Dr. Farzana Islam",
      department: "Gynecology",
      degree: "MBBS, FCPS (OBGYN)",
      fee: 1000
    }
  ];

  function addStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;

    style.textContent = `
      #welcomeScreen {
        font-family: Inter, system-ui, Arial, sans-serif;
        color: #11274a;
      }

      #welcomeScreen .cw-hero {
        position: relative;
        overflow: hidden;
        min-height: 465px;
        border-radius: 28px;
        background:
          radial-gradient(circle at 80% 15%, #b7e9f3 0, transparent 40%),
          linear-gradient(115deg, #f0f9ff 0%, #e1f4fb 60%, #c8edf2 100%);
        display: grid;
        grid-template-columns: 1.15fr 0.85fr;
        align-items: center;
        gap: 20px;
        padding: 55px 48px;
      }

      #welcomeScreen .cw-hero::after {
        content: "";
        position: absolute;
        width: 420px;
        height: 420px;
        right: -100px;
        top: -180px;
        border-radius: 50%;
        background: rgba(6, 182, 212, .12);
        pointer-events: none;
      }

      #welcomeScreen .cw-copy {
        position: relative;
        z-index: 2;
        animation: cwSlide .7s ease both;
      }

      #welcomeScreen .cw-label {
        display: inline-block;
        background: #d7edf9;
        color: #116b86;
        padding: 9px 14px;
        border-radius: 30px;
        font-size: 12px;
        font-weight: 700;
        margin-bottom: 22px;
      }

      #welcomeScreen .cw-heading {
        font-size: clamp(31px, 4vw, 53px);
        line-height: 1.12;
        letter-spacing: -1.5px;
        font-weight: 850;
        margin-bottom: 20px;
      }

      #welcomeScreen .cw-heading span {
        color: #07969a;
      }

      #welcomeScreen .cw-description {
        max-width: 530px;
        color: #526780;
        line-height: 1.8;
        font-size: 15px;
        margin-bottom: 25px;
      }

      #welcomeScreen .cw-buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 11px;
      }

      #welcomeScreen .cw-btn {
        border: 1px solid #c8dce6;
        border-radius: 12px;
        padding: 13px 19px;
        font-size: 13px;
        font-weight: 750;
        background: white;
        color: #164060;
        cursor: pointer;
        transition: transform .2s, box-shadow .2s, background .2s;
      }

      #welcomeScreen .cw-btn:hover {
        transform: translateY(-3px);
        box-shadow: 0 10px 22px rgba(0, 100, 140, .13);
      }

      #welcomeScreen .cw-btn-primary {
        background: #079a9e;
        border-color: #079a9e;
        color: white;
      }

      #welcomeScreen .cw-photo {
        position: relative;
        z-index: 1;
        align-self: end;
        height: 395px;
        display: flex;
        align-items: end;
        justify-content: center;
      }

      #welcomeScreen .cw-photo::before {
        content: "";
        position: absolute;
        width: 310px;
        height: 310px;
        bottom: 20px;
        border-radius: 50%;
        background: #b7e7ee;
      }

      #welcomeScreen .cw-photo img {
        position: relative;
        max-height: 100%;
        max-width: 100%;
        object-fit: contain;
        filter: drop-shadow(0 12px 18px rgba(0,0,0,.13));
        animation: cwFloat 5s ease-in-out infinite;
      }

      #welcomeScreen .cw-photo-fallback {
        position: relative;
        z-index: 2;
        width: 230px;
        height: 230px;
        border-radius: 50%;
        background: #d7f1f5;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        color: #087f94;
        font-size: 14px;
        font-weight: 700;
        text-align: center;
        gap: 12px;
      }

      #welcomeScreen .cw-photo-fallback i {
        font-size: 76px;
      }

      #welcomeScreen .cw-section {
        margin-top: 42px;
      }

      #welcomeScreen .cw-section-heading {
        font-size: clamp(23px, 3vw, 30px);
        font-weight: 850;
        margin-bottom: 9px;
      }

      #welcomeScreen .cw-section-heading span {
        color: #079a9e;
      }

      #welcomeScreen .cw-section-sub {
        font-size: 14px;
        color: #64748b;
        margin-bottom: 22px;
      }

      #welcomeScreen .cw-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 17px;
      }

      #welcomeScreen .cw-card {
        background: white;
        border: 1px solid #e3edf2;
        border-radius: 19px;
        padding: 22px;
        box-shadow: 0 8px 22px rgba(14, 72, 108, .05);
        transition: transform .25s, box-shadow .25s;
      }

      #welcomeScreen .cw-card:hover {
        transform: translateY(-6px);
        box-shadow: 0 14px 30px rgba(14, 72, 108, .12);
      }

      #welcomeScreen .cw-card-icon {
        width: 48px;
        height: 48px;
        border-radius: 14px;
        background: #e0f7f7;
        color: #079a9e;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 21px;
        margin-bottom: 18px;
      }

      #welcomeScreen .cw-card h3 {
        font-size: 15px;
        font-weight: 800;
        margin-bottom: 10px;
      }

      #welcomeScreen .cw-card p {
        font-size: 12px;
        color: #64748b;
        line-height: 1.7;
      }

      #welcomeScreen .cw-service {
        cursor: pointer;
        text-align: left;
        width: 100%;
      }

      #welcomeScreen .cw-doctor {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }

      #welcomeScreen .cw-doctor-avatar {
        width: 60px;
        height: 60px;
        border-radius: 15px;
        background: linear-gradient(135deg, #d9f4fa, #b9e5e8);
        color: #087e92;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 26px;
      }

      #welcomeScreen .cw-department {
        color: #078e9b;
        font-size: 12px;
        font-weight: 700;
      }

      #welcomeScreen .cw-fee {
        display: inline-block;
        background: #e2f5f3;
        color: #096d6f;
        border-radius: 25px;
        padding: 7px 12px;
        font-size: 12px;
        font-weight: 800;
        width: fit-content;
      }

      #welcomeScreen .cw-banner {
        margin-top: 42px;
        padding: 32px;
        border-radius: 22px;
        background: linear-gradient(110deg, #073d64, #079c9c);
        color: white;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 20px;
        flex-wrap: wrap;
      }

      #welcomeScreen .cw-banner h2 {
        font-size: 24px;
        font-weight: 800;
        margin-bottom: 7px;
      }

      #welcomeScreen .cw-banner p {
        color: #d2f0f2;
        font-size: 13px;
      }

      #welcomeScreen .cw-banner .cw-btn {
        color: #075a70;
      }

      #welcomeScreen .cw-footer {
        margin-top: 30px;
        padding: 20px 0;
        text-align: center;
        font-size: 12px;
        color: #64748b;
      }

      #welcomeScreen .cw-reveal {
        opacity: 0;
        transform: translateY(22px);
        transition: opacity .65s ease, transform .65s ease;
      }

      #welcomeScreen .cw-reveal.cw-visible {
        opacity: 1;
        transform: translateY(0);
      }

      @keyframes cwSlide {
        from { opacity: 0; transform: translateY(20px); }
        to { opacity: 1; transform: translateY(0); }
      }

      @keyframes cwFloat {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-10px); }
      }

      @media (max-width: 900px) {
        #welcomeScreen .cw-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        #welcomeScreen .cw-hero {
          padding: 35px 25px;
        }
      }

      @media (max-width: 640px) {
        #welcomeScreen .cw-hero {
          grid-template-columns: 1fr;
          text-align: center;
          padding: 35px 18px 0;
        }

        #welcomeScreen .cw-description {
          margin-left: auto;
          margin-right: auto;
        }

        #welcomeScreen .cw-buttons {
          justify-content: center;
        }

        #welcomeScreen .cw-photo {
          height: 280px;
        }

        #welcomeScreen .cw-photo::before {
          width: 240px;
          height: 240px;
        }

        #welcomeScreen .cw-grid {
          grid-template-columns: 1fr;
        }

        #welcomeScreen .cw-banner {
          text-align: center;
          justify-content: center;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        #welcomeScreen *,
        #welcomeScreen *::before,
        #welcomeScreen *::after {
          animation: none !important;
          transition: none !important;
        }

        #welcomeScreen .cw-reveal {
          opacity: 1;
          transform: none;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function navigate(action) {
    if (typeof window.showScreen !== "function") {
      alert("CareSync navigation is not available.");
      return;
    }

    if (action === "register") {
      window.showScreen("registerScreen");
      return;
    }

    if (action === "doctor") {
      const doctorRegistration =
        document.getElementById("doctorRegisterScreen");

      if (doctorRegistration) {
        window.showScreen("doctorRegisterScreen");
      } else {
        alert(
          "Doctor registration is not connected yet. Admin invitation verification must be configured first."
        );
      }
      return;
    }

    if (action === "appointment") {
      // Appointment booking requires a patient login.
      window.showScreen("loginScreen");
      return;
    }

    window.showScreen("loginScreen");
  }

  function makeButton(text, action, primary = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className =
      "cw-btn" + (primary ? " cw-btn-primary" : "");
    button.textContent = text;
    button.addEventListener("click", () => navigate(action));
    return button;
  }

  function makeServiceCard(service) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "cw-card cw-service cw-reveal";

    const icon = document.createElement("div");
    icon.className = "cw-card-icon";

    const iconElement = document.createElement("i");
    iconElement.className = "fa-solid " + service.icon;
    icon.appendChild(iconElement);

    const title = document.createElement("h3");
    title.textContent = service.title;

    const description = document.createElement("p");
    description.textContent = service.description;

    card.append(icon, title, description);
    card.addEventListener("click", () => navigate(service.action));

    return card;
  }

  function makeDoctorCard(doctor) {
    const card = document.createElement("div");
    card.className = "cw-card cw-doctor cw-reveal";

    const avatar = document.createElement("div");
    avatar.className = "cw-doctor-avatar";
    avatar.innerHTML = '<i class="fa-solid fa-user-doctor"></i>';

    const name = document.createElement("h3");
    name.textContent = doctor.name;

    const department = document.createElement("p");
    department.className = "cw-department";
    department.textContent = doctor.department;

    const degree = document.createElement("p");
    degree.textContent = doctor.degree;

    const fee = document.createElement("span");
    fee.className = "cw-fee";
    fee.textContent = "৳ " + doctor.fee;

    card.append(avatar, name, department, degree, fee);
    return card;
  }

  function makeSection(title, subtitle) {
    const section = document.createElement("section");
    section.className = "cw-section";

    const heading = document.createElement("h2");
    heading.className = "cw-section-heading";
    heading.innerHTML = title;

    const description = document.createElement("p");
    description.className = "cw-section-sub";
    description.textContent = subtitle;

    section.append(heading, description);
    return section;
  }

  function setupAnimations(root) {
    const elements = root.querySelectorAll(".cw-reveal");

    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      elements.forEach((el) => el.classList.add("cw-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("cw-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    elements.forEach((el) => observer.observe(el));
  }

  function renderWelcomePage() {
    const root = document.getElementById("welcomeScreen");

    if (!root) {
      console.warn("CareSync: #welcomeScreen was not found.");
      return;
    }

    addStyles();
    root.replaceChildren();
    root.classList.remove("space-y-8");

    // HERO SECTION
    const hero = document.createElement("section");
    hero.className = "cw-hero";

    const copy = document.createElement("div");
    copy.className = "cw-copy";

    const label = document.createElement("div");
    label.className = "cw-label";
    label.textContent = "A Smarter Hospital for a Healthier Bangladesh";

    const heading = document.createElement("h1");
    heading.className = "cw-heading";
    heading.innerHTML =
      'Manage Your Healthcare Smarter with <span>CareSync</span>';

    const description = document.createElement("p");
    description.className = "cw-description";
    description.textContent =
      "Book appointments, access digital prescriptions, " +
      "request prescribed medicines, and manage your " +
      "healthcare information through one convenient platform.";

    const buttons = document.createElement("div");
    buttons.className = "cw-buttons";

    buttons.append(
      makeButton("Book Appointment", "appointment", true),
      makeButton("Patient Registration", "register"),
      makeButton("Doctor Registration", "doctor")
    );

    copy.append(label, heading, description, buttons);

    const photo = document.createElement("div");
    photo.className = "cw-photo";

    const img = document.createElement("img");
    img.src = DOCTOR_IMAGE;
    img.alt = "Bengali doctor in a white medical coat";

    img.addEventListener("error", () => {
      photo.replaceChildren();

      const fallback = document.createElement("div");
      fallback.className = "cw-photo-fallback";

      const icon = document.createElement("i");
      icon.className = "fa-solid fa-user-doctor";

      const text = document.createElement("span");
      text.textContent = "Your CareSync Doctor Image";

      fallback.append(icon, text);
      photo.appendChild(fallback);
    });

    photo.append(img);
    hero.append(copy, photo);
    root.append(hero);

    // SERVICES
    const serviceSection = makeSection(
      'Our <span>Healthcare Services</span>',
      "Explore convenient digital healthcare services."
    );

    const serviceGrid = document.createElement("div");
    serviceGrid.className = "cw-grid";

    services.forEach((service) => {
      serviceGrid.append(makeServiceCard(service));
    });

    serviceSection.append(serviceGrid);
    root.append(serviceSection);

    // DOCTORS
    const doctorSection = makeSection(
      'Meet Our <span>Specialist Doctors</span>',
      "Fictional doctor profiles for the CareSync academic demonstration."
    );

    const doctorGrid = document.createElement("div");
    doctorGrid.className = "cw-grid";

    demoDoctors.forEach((doctor) => {
      doctorGrid.append(makeDoctorCard(doctor));
    });

    doctorSection.append(doctorGrid);

    const allDoctors = document.createElement("div");
    allDoctors.style.marginTop = "20px";

    allDoctors.append(
      makeButton("View All Doctors", "appointment", true)
    );

    doctorSection.append(allDoctors);
    root.append(doctorSection);

    // CALL TO ACTION
    const banner = document.createElement("section");
    banner.className = "cw-banner cw-reveal";

    const bannerText = document.createElement("div");

    const bannerHeading = document.createElement("h2");
    bannerHeading.textContent = "Your Health, Our Priority";

    const bannerDescription = document.createElement("p");
    bannerDescription.textContent =
      "Create your patient account and explore CareSync today.";

    bannerText.append(bannerHeading, bannerDescription);

    banner.append(
      bannerText,
      makeButton("Create Patient Account", "register")
    );

    root.append(banner);

    // FOOTER
    const footer = document.createElement("footer");
    footer.className = "cw-footer";
    footer.textContent =
      "© " +
      new Date().getFullYear() +
      " CareSync Hospital Management System | Academic Demonstration";

    root.append(footer);

    setupAnimations(root);
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      renderWelcomePage
    );
  } else {
    renderWelcomePage();
  }
})();
