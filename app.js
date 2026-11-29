/**
 * CareSync Hospital Management System (HMS)
 * Clean State Controller & Firebase Auth / LocalStorage State Machine
 */

// ================= 1. LOCAL DATABASE SEEDER =================
const SEED_USERS = [
  { id: 'u1', name: 'Dr. Rafiqul Islam', email: 'admin@caresync.com', role: 'admin', phone: '+8801711000001' },
  { id: 'u2', name: 'Dr. Farhana Yasmin', email: 'doctor@caresync.com', role: 'doctor', phone: '+8801711000002' },
  { id: 'u3', name: 'Dr. Mahbubur Rahman', email: 'mahbub@caresync.com', role: 'doctor', phone: '+8801711000003' },
  { id: 'u4', name: 'Tanvir Ahmed', email: 'patient@caresync.com', role: 'patient', phone: '+8801711223344', age: 32, gender: 'Male', bloodGroup: 'A+' }
];

const SEED_DOCTORS = [
  { 
    id: 'doc1', 
    userId: 'u2', 
    name: 'Dr. Farhana Yasmin', 
    department: 'Cardiology', 
    degree: 'MBBS, FCPS (Cardiology), FACC', 
    fee: 1200, 
    chamberRoom: 'Chamber 302, Level 3', 
    active: true,
    timeSlots: ['05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM', '07:00 PM'] 
  },
  { 
    id: 'doc2', 
    userId: 'u3', 
    name: 'Dr. Mahbubur Rahman', 
    department: 'Medicine', 
    degree: 'MBBS, FCPS (Medicine), MACP (USA)', 
    fee: 1000, 
    chamberRoom: 'Chamber 205, Level 2', 
    active: true,
    timeSlots: ['06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM', '08:00 PM'] 
  }
];

let currentUser = null;

function initDatabase() {
  if (!localStorage.getItem('hms_doctors')) {
    localStorage.setItem('hms_doctors', JSON.stringify(SEED_DOCTORS));
  }
  if (!localStorage.getItem('hms_users')) {
    localStorage.setItem('hms_users', JSON.stringify(SEED_USERS));
  }
  if (!localStorage.getItem('hms_appointments')) {
    localStorage.setItem('hms_appointments', JSON.stringify([
      {
        id: 'apt-101',
        patientId: 'u4',
        patientName: 'Tanvir Ahmed',
        doctorId: 'doc1',
        doctorName: 'Dr. Farhana Yasmin',
        department: 'Cardiology',
        date: '2026-11-10',
        timeSlot: '05:30 PM',
        reason: 'Frequent palpitation & mild chest tightness',
        status: 'Upcoming',
        paymentStatus: 'Paid',
        fee: 1200
      }
    ]));
  }
  if (!localStorage.getItem('hms_prescriptions')) {
    localStorage.setItem('hms_prescriptions', JSON.stringify([]));
  }
  if (!localStorage.getItem('hms_transactions')) {
    localStorage.setItem('hms_transactions', JSON.stringify([
      {
        id: 'trx-901',
        appointmentId: 'apt-101',
        patientId: 'u4',
        patientName: 'Tanvir Ahmed',
        amount: 1200,
        method: 'bKash',
        trxId: 'BKASH88392019',
        timestamp: '2026-11-08 10:15 AM',
        status: 'Success'
      }
    ]));
  }
}

const DB = {
  get: (key) => JSON.parse(localStorage.getItem(`hms_${key}`) || '[]'),
  set: (key, data) => localStorage.setItem(`hms_${key}`, JSON.stringify(data))
};

// ================= SCREEN NAVIGATION =================
function showScreen(screenId) {
  document.querySelectorAll('.app-screen').forEach(s => s.classList.add('hidden'));
  const target = document.getElementById(screenId);
  if (target) target.classList.remove('hidden');
  window.scrollTo(0, 0);

  const navGuest = document.getElementById('navGuestArea');
  const navUser = document.getElementById('navUserArea');

  if (currentUser && navGuest && navUser) {
    navGuest.classList.add('hidden');
    navUser.classList.remove('hidden');
    const nameEl = document.getElementById('navUserName');
    const roleEl = document.getElementById('navUserRole');
    if (nameEl) nameEl.innerText = currentUser.name;
    if (roleEl) roleEl.innerText = currentUser.role.toUpperCase();
  } else if (navGuest && navUser) {
    navGuest.classList.remove('hidden');
    navUser.classList.add('hidden');
  }
}

// ================= AUTHENTICATION (FIREBASE & DEMO) =================
function handleFirebaseLogin(e) {
  e.preventDefault();
  const emailInput = document.getElementById('loginEmail');
  const passwordInput = document.getElementById('loginPassword');
  if (!emailInput || !passwordInput) return;

  const email = emailInput.value;
  const password = passwordInput.value;

  // Sign in using Firebase Authentication
  auth.signInWithEmailAndPassword(email, password)
    .then((userCredential) => {
      const firebaseUser = userCredential.user;
      console.log("✅ Firebase Auth Success:", firebaseUser.email);
      
      const users = DB.get('users');
      currentUser = users.find(u => u.email === email) || {
        id: firebaseUser.uid,
        name: firebaseUser.email.split('@')[0],
        email: firebaseUser.email,
        role: email.includes('admin') ? 'admin' : email.includes('doctor') ? 'doctor' : 'patient',
        phone: '+8801700000000',
        age: 30,
        gender: 'Male',
        bloodGroup: 'A+'
      };

      routeUserToPortal();
    })
    .catch((error) => {
      alert("❌ Authentication Failed: " + error.message);
    });
}

function directLogin(role) {
  const users = DB.get('users');
  currentUser = users.find(u => u.role === role) || users[0];
  routeUserToPortal();
}

function handleLogout() {
  if (typeof auth !== 'undefined' && auth.signOut) {
    auth.signOut().catch(() => {});
  }
  currentUser = null;
  showScreen('welcomeScreen');
}

function routeUserToPortal() {
  if (!currentUser) {
    showScreen('loginScreen');
    return;
  }

  if (currentUser.role === 'doctor') {
    showScreen('doctorScreen');
    renderDoctorDashboard();
  } else if (currentUser.role === 'patient') {
    showScreen('patientScreen');
    renderPatientDashboard();
  } else if (currentUser.role === 'admin') {
    showScreen('adminScreen');
    renderAdminDashboard();
  }
}

// ================= DOCTOR PORTAL =================
function renderDoctorDashboard() {
  const doctors = DB.get('doctors');
  const doc = doctors.find(d => d.userId === currentUser.id) || doctors[0];
  if (!doc) return;

  const nameEl = document.getElementById('docProfileName');
  const specEl = document.getElementById('docProfileSpecialty');
  const countEl = document.getElementById('docQueueCount');

  if (nameEl) nameEl.innerText = doc.name;
  if (specEl) specEl.innerText = `${doc.degree} • ${doc.chamberRoom}`;

  const appointments = DB.get('appointments');
  const docAppointments = appointments.filter(a => a.doctorId === doc.id);
  if (countEl) countEl.innerText = docAppointments.length;

  const tbody = document.getElementById('doctorQueueTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  docAppointments.forEach((apt, index) => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition';

    let statusBadge = '';
    if (apt.status === 'Upcoming') statusBadge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">Upcoming</span>';
    else if (apt.status === 'In-Chamber') statusBadge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 animate-pulse">In Chamber</span>';
    else statusBadge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">Completed</span>';

    tr.innerHTML = `
      <td class="p-4 font-mono">#${index + 1} (${apt.timeSlot})</td>
      <td class="p-4 font-semibold text-slate-800">${apt.patientName}<span class="block text-[11px] text-slate-400 font-normal">Reason: ${apt.reason}</span></td>
      <td class="p-4">
        <span class="px-2 py-0.5 rounded text-[10px] font-bold ${apt.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
          ${apt.paymentStatus}
        </span>
      </td>
      <td class="p-4">${statusBadge}</td>
      <td class="p-4 text-right space-x-1 sm:space-x-2">
        <button onclick="viewPatientHistory('${apt.patientId}')" class="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-medium transition">
          <i class="fa-solid fa-notes-medical mr-1 text-cyan-600"></i> History
        </button>
        ${apt.status === 'Upcoming' ? `<button onclick="updateAppointmentStatus('${apt.id}', 'In-Chamber')" class="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded text-[11px] font-medium">Call In</button>` : ''}
        ${apt.status === 'In-Chamber' ? `<button onclick="openPrescriptionModal('${apt.id}')" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-medium">Prescribe</button>` : ''}
        ${apt.status === 'Completed' ? `<button onclick="viewPrescriptionByAppointment('${apt.id}')" class="px-2.5 py-1 bg-slate-700 hover:bg-slate-800 text-white rounded text-[11px] font-medium">View Rx</button>` : ''}
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function updateAppointmentStatus(aptId, newStatus) {
  const appointments = DB.get('appointments');
  const apt = appointments.find(a => a.id === aptId);
  if (apt) {
    apt.status = newStatus;
    DB.set('appointments', appointments);
    renderDoctorDashboard();
  }
}

function viewPatientHistory(patientId) {
  const users = DB.get('users');
  const patient = users.find(u => u.id === patientId) || { name: 'Patient Record', age: '32', bloodGroup: 'A+', phone: '+8801700000000' };

  const nameEl = document.getElementById('historyPatientName');
  const cardEl = document.getElementById('historyPatientCard');
  if (nameEl) nameEl.innerText = `Record for: ${patient.name}`;
  if (cardEl) {
    cardEl.innerHTML = `
      <div><span class="text-slate-400 block text-[10px] uppercase font-bold">Age</span><span class="font-semibold text-slate-800">${patient.age || '32'} Yrs</span></div>
      <div><span class="text-slate-400 block text-[10px] uppercase font-bold">Blood Group</span><span class="font-bold text-rose-600">${patient.bloodGroup || 'A+'}</span></div>
      <div><span class="text-slate-400 block text-[10px] uppercase font-bold">Contact</span><span class="font-semibold text-slate-800">${patient.phone}</span></div>
      <div><span class="text-slate-400 block text-[10px] uppercase font-bold">Record ID</span><span class="font-mono text-slate-600">${patient.id}</span></div>
    `;
  }

  const prescriptions = DB.get('prescriptions').filter(p => p.patientId === patientId);
  const timeline = document.getElementById('historyTimeline');
  if (timeline) {
    timeline.innerHTML = '';

    if (prescriptions.length === 0) {
      timeline.innerHTML = `<p class="text-xs text-slate-400 text-center py-6">No previous prescriptions recorded.</p>`;
    } else {
      prescriptions.forEach((rx, index) => {
        const rxCard = document.createElement('div');
        rxCard.className = 'border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2';
        const medicinesList = rx.medicines.map(m => `<span class="inline-block bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded text-[11px] mr-1 mb-1 font-medium">${m.name} (${m.dose})</span>`).join('');

        rxCard.innerHTML = `
          <div class="flex justify-between items-start border-b border-slate-200/60 pb-2">
            <div>
              <span class="text-xs font-bold text-slate-800">Visit #${prescriptions.length - index} • ${rx.date}</span>
              <p class="text-[11px] text-slate-500">Doctor: ${rx.doctorName}</p>
            </div>
            <div class="text-right text-[11px] text-slate-500 font-mono">BP: ${rx.vitals.bp} | Pulse: ${rx.vitals.pulse} bpm</div>
          </div>
          <div><p class="text-xs font-semibold text-slate-700"><span class="text-slate-400 font-normal">Diagnosis:</span> ${rx.diagnosis}</p></div>
          <div>${medicinesList}</div>
        `;
        timeline.appendChild(rxCard);
      });
    }
  }

  const modal = document.getElementById('historyModal');
  if (modal) modal.classList.remove('hidden');
}

function openPrescriptionModal(aptId) {
  const apt = DB.get('appointments').find(a => a.id === aptId);
  if (!apt) return;

  const aptIdEl = document.getElementById('prescAppointmentId');
  const patIdEl = document.getElementById('prescPatientId');
  const headerEl = document.getElementById('prescPatientHeader');

  if (aptIdEl) aptIdEl.value = apt.id;
  if (patIdEl) patIdEl.value = apt.patientId;
  if (headerEl) headerEl.innerText = `Patient: ${apt.patientName} • Reason: ${apt.reason}`;

  const form = document.getElementById('prescriptionForm');
  if (form) form.reset();
  const container = document.getElementById('medicineRowsContainer');
  if (container) {
    container.innerHTML = '';
    addMedicineRow();
  }

  const modal = document.getElementById('prescriptionModal');
  if (modal) modal.classList.remove('hidden');
}

function addMedicineRow() {
  const container = document.getElementById('medicineRowsContainer');
  if (!container) return;
  const div = document.createElement('div');
  div.className = 'grid grid-cols-12 gap-2 items-center';
  div.innerHTML = `
    <input type="text" placeholder="Medicine Name" class="col-span-5 text-xs p-2 rounded-lg border border-slate-200 med-name" required>
    <input type="text" placeholder="Dose (1+0+1)" class="col-span-3 text-xs p-2 rounded-lg border border-slate-200 med-dose" required>
    <input type="text" placeholder="Duration (7 days)" class="col-span-3 text-xs p-2 rounded-lg border border-slate-200 med-duration" required>
    <button type="button" onclick="this.parentElement.remove()" class="col-span-1 text-rose-500 hover:text-rose-700 text-center text-sm"><i class="fa-solid fa-trash"></i></button>
  `;
  container.appendChild(div);
}

function handleSavePrescription(e) {
  e.preventDefault();
  const aptIdEl = document.getElementById('prescAppointmentId');
  if (!aptIdEl) return;
  const aptId = aptIdEl.value;
  const apt = DB.get('appointments').find(a => a.id === aptId);
  if (!apt) return;

  const medRows = document.querySelectorAll('#medicineRowsContainer > div');
  const medicines = [];
  medRows.forEach(row => {
    const nameInput = row.querySelector('.med-name');
    const doseInput = row.querySelector('.med-dose');
    const durInput = row.querySelector('.med-duration');
    if (nameInput && doseInput && durInput) {
      medicines.push({
        name: nameInput.value,
        dose: doseInput.value,
        duration: durInput.value
      });
    }
  });

  const bpInput = document.getElementById('vitalsBp');
  const pulseInput = document.getElementById('vitalsPulse');
  const weightInput = document.getElementById('vitalsWeight');
  const diagInput = document.getElementById('prescDiagnosis');
  const adviceInput = document.getElementById('prescAdvice');

  const prescriptions = DB.get('prescriptions');
  const newRx = {
    id: 'rx_' + Date.now(),
    appointmentId: aptId,
    patientId: apt.patientId,
    patientName: apt.patientName,
    doctorId: apt.doctorId,
    doctorName: apt.doctorName,
    date: new Date().toISOString().split('T')[0],
    vitals: {
      bp: bpInput ? bpInput.value : '120/80',
      pulse: pulseInput ? pulseInput.value : '75',
      weight: weightInput ? weightInput.value : '70'
    },
    diagnosis: diagInput ? diagInput.value : 'General Checkup',
    medicines: medicines,
    advice: adviceInput ? adviceInput.value : ''
  };

  prescriptions.push(newRx);
  DB.set('prescriptions', prescriptions);

  // Sync to Cloud Firestore if db is available
  if (typeof db !== 'undefined') {
    db.collection('prescriptions').add(newRx).catch(err => console.log('Firestore write error:', err));
  }

  const appointments = DB.get('appointments');
  const targetApt = appointments.find(a => a.id === aptId);
  if (targetApt) targetApt.status = 'Completed';
  DB.set('appointments', appointments);

  closeModal('prescriptionModal');
  renderDoctorDashboard();
}

// ================= PATIENT PORTAL =================
function renderPatientDashboard() {
  const nameEl = document.getElementById('patProfileName');
  const detailsEl = document.getElementById('patProfileDetails');

  if (nameEl) nameEl.innerText = currentUser.name;
  if (detailsEl) detailsEl.innerText = `Age: ${currentUser.age || 32} • Gender: ${currentUser.gender || 'Male'} • Blood Group: ${currentUser.bloodGroup || 'A+'} • Phone: ${currentUser.phone}`;

  renderPatientAppointments();
  renderPatientDoctorList();
}

function renderPatientAppointments() {
  const appointments = DB.get('appointments').filter(a => a.patientId === currentUser.id);
  const tbody = document.getElementById('patientAppointmentsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (appointments.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-400">No appointments scheduled yet.</td></tr>`;
    return;
  }

  appointments.forEach(apt => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition';

    let actionBtn = '';
    if (apt.paymentStatus === 'Unpaid') {
      actionBtn = `<button onclick="openMfsPayment('${apt.id}')" class="px-2.5 py-1 bg-pink-600 hover:bg-pink-700 text-white rounded text-[11px] font-medium transition">Pay Now</button>`;
    } else if (apt.status === 'Completed') {
      actionBtn = `<button onclick="viewPrescriptionByAppointment('${apt.id}')" class="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded text-[11px] font-medium transition">View Rx</button>`;
    } else {
      actionBtn = `<span class="text-xs text-slate-400 font-medium">Chamber Confirmed</span>`;
    }

    tr.innerHTML = `
      <td class="p-4 font-medium text-slate-800">${apt.date} <span class="block text-[11px] text-slate-400">${apt.timeSlot}</span></td>
      <td class="p-4 font-semibold text-slate-800">${apt.doctorName} <span class="block text-[11px] text-slate-400 font-normal">${apt.department}</span></td>
      <td class="p-4 font-semibold text-slate-800">৳ ${apt.fee}</td>
      <td class="p-4">
        <span class="px-2 py-0.5 rounded text-[10px] font-bold ${apt.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
          ${apt.paymentStatus}
        </span>
      </td>
      <td class="p-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">${apt.status}</span></td>
      <td class="p-4 text-right">${actionBtn}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderPatientDoctorList() {
  const specialtyEl = document.getElementById('filterSpecialty');
  const searchEl = document.getElementById('searchDoctorInput');
  const specialty = specialtyEl ? specialtyEl.value : 'ALL';
  const search = searchEl ? searchEl.value.toLowerCase() : '';

  let doctors = DB.get('doctors').filter(d => d.active);

  if (specialty !== 'ALL') doctors = doctors.filter(d => d.department === specialty);
  if (search) doctors = doctors.filter(d => d.name.toLowerCase().includes(search));

  const grid = document.getElementById('patientDoctorsGrid');
  if (!grid) return;
  grid.innerHTML = '';

  doctors.forEach(doc => {
    const card = document.createElement('div');
    card.className = 'border border-slate-200 rounded-2xl p-5 hover:shadow-md transition bg-white flex flex-col justify-between';
    card.innerHTML = `
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-50 text-cyan-700 border border-cyan-100">${doc.department}</span>
          <span class="text-xs font-bold text-slate-800">৳ ${doc.fee}</span>
        </div>
        <h4 class="font-bold text-slate-800 text-base">${doc.name}</h4>
        <p class="text-xs text-slate-500 mt-1">${doc.degree}</p>
        <p class="text-xs text-slate-600 mt-2 font-medium"><i class="fa-solid fa-location-dot text-cyan-600 mr-1"></i> ${doc.chamberRoom}</p>
      </div>
      <button onclick="openBookingModal('${doc.id}')" class="mt-4 w-full py-2 bg-slate-900 hover:bg-cyan-600 text-white rounded-xl text-xs font-semibold transition">
        Book Chamber Visit
      </button>
    `;
    grid.appendChild(card);
  });
}

function scrollToDoctorList() {
  const section = document.getElementById('doctorDirectorySection');
  if (section) section.scrollIntoView({ behavior: 'smooth' });
}

// ================= BOOKING & PAYMENT =================
function openBookingModal(doctorId) {
  const doc = DB.get('doctors').find(d => d.id === doctorId);
  if (!doc) return;

  const docIdEl = document.getElementById('bookDoctorId');
  const docNameEl = document.getElementById('bookDoctorName');
  const dateEl = document.getElementById('bookDate');

  if (docIdEl) docIdEl.value = doc.id;
  if (docNameEl) docNameEl.value = `${doc.name} (${doc.department}) - Fee: ৳${doc.fee}`;

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (dateEl) dateEl.value = tomorrow.toISOString().split('T')[0];

  const slotSelect = document.getElementById('bookTimeSlot');
  if (slotSelect) {
    slotSelect.innerHTML = '';
    doc.timeSlots.forEach(slot => {
      const opt = document.createElement('option');
      opt.value = slot;
      opt.innerText = slot;
      slotSelect.appendChild(opt);
    });
  }

  const modal = document.getElementById('bookingModal');
  if (modal) modal.classList.remove('hidden');
}

function handleBookAppointment(e) {
  e.preventDefault();
  const docIdEl = document.getElementById('bookDoctorId');
  if (!docIdEl) return;
  const docId = docIdEl.value;
  const doc = DB.get('doctors').find(d => d.id === docId);
  if (!doc) return;

  const dateEl = document.getElementById('bookDate');
  const slotEl = document.getElementById('bookTimeSlot');
  const reasonEl = document.getElementById('bookReason');

  const appointments = DB.get('appointments');
  const newAppointment = {
    id: 'apt-' + Date.now(),
    patientId: currentUser.id,
    patientName: currentUser.name,
    doctorId: doc.id,
    doctorName: doc.name,
    department: doc.department,
    date: dateEl ? dateEl.value : '2026-11-10',
    timeSlot: slotEl ? slotEl.value : '05:00 PM',
    reason: reasonEl ? reasonEl.value : 'Checkup',
    status: 'Upcoming',
    paymentStatus: 'Unpaid',
    fee: doc.fee
  };

  appointments.push(newAppointment);
  DB.set('appointments', appointments);

  // Sync to Cloud Firestore if db is available
  if (typeof db !== 'undefined') {
    db.collection('appointments').add(newAppointment).catch(err => console.log('Firestore write error:', err));
  }

  closeModal('bookingModal');
  renderPatientAppointments();
  openMfsPayment(newAppointment.id);
}

let currentPaymentAppointment = null;
let selectedMfsMethod = 'bKash';

function openMfsPayment(appointmentId) {
  const apt = DB.get('appointments').find(a => a.id === appointmentId);
  if (!apt) return;
  currentPaymentAppointment = apt;
  showMfsStep1();
  const modal = document.getElementById('mfsModal');
  if (modal) modal.classList.remove('hidden');
}

function showMfsStep1() {
  const container = document.getElementById('mfsModalContainer');
  if (!container) return;
  const isBkash = selectedMfsMethod === 'bKash';
  const headerBg = isBkash ? 'bg-pink-600' : 'bg-orange-600';

  container.innerHTML = `
    <div class="${headerBg} text-white p-5 text-center relative">
      <button onclick="closeModal('mfsModal')" class="absolute top-4 right-4 text-white/80 hover:text-white"><i class="fa-solid fa-xmark"></i></button>
      <h3 class="font-bold text-lg tracking-wide uppercase">${selectedMfsMethod} Checkout</h3>
      <p class="text-xs text-white/80 mt-1">Amount: ৳ ${currentPaymentAppointment.fee}</p>
    </div>
    <div class="p-6 space-y-4">
      <div class="flex gap-2">
        <button type="button" onclick="selectedMfsMethod='bKash'; showMfsStep1();" class="flex-1 py-1.5 text-xs font-bold rounded-lg border ${selectedMfsMethod==='bKash'?'border-pink-600 bg-pink-50 text-pink-600':'border-slate-200 text-slate-500'}">bKash</button>
        <button type="button" onclick="selectedMfsMethod='Nagad'; showMfsStep1();" class="flex-1 py-1.5 text-xs font-bold rounded-lg border ${selectedMfsMethod==='Nagad'?'border-orange-600 bg-orange-50 text-orange-600':'border-slate-200 text-slate-500'}">Nagad</button>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1">Mobile Account Number</label>
        <input type="tel" id="mfsPhone" placeholder="017XXXXXXXX" value="${currentUser.phone || ''}" class="w-full text-xs p-2.5 rounded-lg border border-slate-200 font-mono">
      </div>
      <button onclick="showMfsStep2()" class="w-full py-2.5 ${headerBg} text-white font-semibold text-xs rounded-xl shadow-md transition">Next: Enter OTP</button>
    </div>
  `;
}

function showMfsStep2() {
  const container = document.getElementById('mfsModalContainer');
  if (!container) return;
  const isBkash = selectedMfsMethod === 'bKash';
  const headerBg = isBkash ? 'bg-pink-600' : 'bg-orange-600';

  container.innerHTML = `
    <div class="${headerBg} text-white p-5 text-center relative">
      <button onclick="closeModal('mfsModal')" class="absolute top-4 right-4 text-white/80 hover:text-white"><i class="fa-solid fa-xmark"></i></button>
      <h3 class="font-bold text-lg uppercase">Verify OTP</h3>
      <p class="text-xs text-white/80 mt-1">Enter code sent to mobile</p>
    </div>
    <div class="p-6 space-y-4">
      <div>
        <input type="text" id="mfsOtp" value="123456" class="w-full text-center tracking-widest text-base font-bold p-2.5 rounded-lg border border-slate-200">
        <span class="block text-[11px] text-slate-400 text-center mt-1">Default demo OTP: 123456</span>
      </div>
      <button onclick="showMfsStep3()" class="w-full py-2.5 ${headerBg} text-white font-semibold text-xs rounded-xl shadow-md transition">Confirm OTP</button>
    </div>
  `;
}

function showMfsStep3() {
  const container = document.getElementById('mfsModalContainer');
  if (!container) return;
  const isBkash = selectedMfsMethod === 'bKash';
  const headerBg = isBkash ? 'bg-pink-600' : 'bg-orange-600';

  container.innerHTML = `
    <div class="${headerBg} text-white p-5 text-center relative">
      <button onclick="closeModal('mfsModal')" class="absolute top-4 right-4 text-white/80 hover:text-white"><i class="fa-solid fa-xmark"></i></button>
      <h3 class="font-bold text-lg uppercase">Enter PIN</h3>
      <p class="text-xs text-white/80 mt-1">Confirm payment of ৳ ${currentPaymentAppointment.fee}</p>
    </div>
    <div class="p-6 space-y-4">
      <input type="password" maxlength="5" value="12345" class="w-full text-center tracking-widest text-lg font-bold p-2.5 rounded-lg border border-slate-200">
      <button onclick="finalizeMfsPayment()" class="w-full py-2.5 ${headerBg} text-white font-semibold text-xs rounded-xl shadow-md transition">Pay ৳ ${currentPaymentAppointment.fee}</button>
    </div>
  `;
}

function finalizeMfsPayment() {
  const appointments = DB.get('appointments');
  const apt = appointments.find(a => a.id === currentPaymentAppointment.id);
  if (apt) apt.paymentStatus = 'Paid';
  DB.set('appointments', appointments);

  const transactions = DB.get('transactions');
  const randomTrx = `${selectedMfsMethod.toUpperCase()}${Math.floor(10000000 + Math.random() * 90000000)}`;
  const newTrx = {
    id: 'trx-' + Date.now(),
    appointmentId: apt.id,
    patientId: apt.patientId,
    patientName: apt.patientName,
    amount: apt.fee,
    method: selectedMfsMethod,
    trxId: randomTrx,
    timestamp: new Date().toLocaleString(),
    status: 'Success'
  };
  transactions.unshift(newTrx);
  DB.set('transactions', transactions);

  // Sync transaction to Cloud Firestore if db is available
  if (typeof db !== 'undefined') {
    db.collection('transactions').add(newTrx).catch(err => console.log('Firestore write error:', err));
  }

  closeModal('mfsModal');
  renderPatientAppointments();
}

// ================= ADMIN PORTAL =================
function renderAdminDashboard() {
  const patients = DB.get('users').filter(u => u.role === 'patient');
  const doctors = DB.get('doctors');
  const appointments = DB.get('appointments');
  const transactions = DB.get('transactions');

  const totalRevenue = transactions.reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const pEl = document.getElementById('statTotalPatients');
  const dEl = document.getElementById('statTotalDoctors');
  const aEl = document.getElementById('statTodayAppointments');
  const rEl = document.getElementById('statTotalRevenue');

  if (pEl) pEl.innerText = patients.length;
  if (dEl) dEl.innerText = doctors.filter(d => d.active).length;
  if (aEl) aEl.innerText = appointments.length;
  if (rEl) rEl.innerText = `৳ ${totalRevenue.toLocaleString()}`;

  renderAdminDoctorsList();
  renderAdminLedger();
}

function renderAdminDoctorsList() {
  const doctors = DB.get('doctors');
  const tbody = document.getElementById('adminDoctorsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  doctors.forEach(doc => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition';
    tr.innerHTML = `
      <td class="p-4 font-semibold text-slate-800">${doc.name}</td>
      <td class="p-4">${doc.department} <span class="text-slate-400 block text-[11px]">${doc.degree}</span></td>
      <td class="p-4">${doc.chamberRoom}</td>
      <td class="p-4 font-medium text-slate-800">৳ ${doc.fee}</td>
      <td class="p-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${doc.active ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">${doc.active ? 'ACTIVE' : 'INACTIVE'}</span></td>
      <td class="p-4 text-right">
        <button onclick="toggleDoctorStatus('${doc.id}')" class="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-medium">${doc.active ? 'Deactivate' : 'Activate'}</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function toggleDoctorStatus(docId) {
  const doctors = DB.get('doctors');
  const doc = doctors.find(d => d.id === docId);
  if (doc) {
    doc.active = !doc.active;
    DB.set('doctors', doctors);
    renderAdminDoctorsList();
  }
}

function openDoctorModal() {
  const form = document.getElementById('doctorForm');
  if (form) form.reset();
  const modal = document.getElementById('doctorModal');
  if (modal) modal.classList.remove('hidden');
}

function handleSaveDoctor(e) {
  e.preventDefault();
  const nameInput = document.getElementById('docFormName');
  const deptInput = document.getElementById('docFormDept');
  const feeInput = document.getElementById('docFormFee');
  const degreeInput = document.getElementById('docFormDegree');
  const roomInput = document.getElementById('docFormRoom');

  const doctors = DB.get('doctors');
  doctors.push({
    id: 'doc_' + Date.now(),
    name: nameInput ? nameInput.value : 'Dr. New',
    department: deptInput ? deptInput.value : 'Medicine',
    fee: feeInput ? Number(feeInput.value) : 1000,
    degree: degreeInput ? degreeInput.value : 'MBBS',
    chamberRoom: roomInput ? roomInput.value : 'Room 101',
    active: true,
    timeSlots: ['05:00 PM', '05:30 PM', '06:00 PM']
  });
  DB.set('doctors', doctors);
  closeModal('doctorModal');
  renderAdminDoctorsList();
}

function renderAdminLedger() {
  const filterEl = document.getElementById('filterPaymentMethod');
  const methodFilter = filterEl ? filterEl.value : 'ALL';
  let transactions = DB.get('transactions');
  if (methodFilter !== 'ALL') transactions = transactions.filter(t => t.method === methodFilter);

  const tbody = document.getElementById('adminLedgerTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  transactions.forEach(t => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition';
    tr.innerHTML = `
      <td class="p-4 font-mono font-bold text-cyan-600">${t.trxId}</td>
      <td class="p-4 font-medium text-slate-700">${t.patientName}</td>
      <td class="p-4"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${t.method === 'bKash' ? 'bg-pink-100 text-pink-700' : 'bg-orange-100 text-orange-700'}">${t.method}</span></td>
      <td class="p-4 font-bold text-slate-800">৳ ${t.amount}</td>
      <td class="p-4 text-slate-500">${t.timestamp}</td>
      <td class="p-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">Success</span></td>
    `;
    tbody.appendChild(tr);
  });
}

// ================= PRESCRIPTION VIEWER =================
function viewPrescriptionByAppointment(aptId) {
  const rx = DB.get('prescriptions').find(p => p.appointmentId === aptId);
  if (!rx) {
    alert('No prescription prepared yet.');
    return;
  }

  const container = document.getElementById('printablePrescriptionContent');
  if (!container) return;

  let medRows = rx.medicines.map((m, i) => `
    <tr class="border-b border-slate-100">
      <td class="py-2 font-bold text-slate-800 text-xs">${i + 1}. ${m.name}</td>
      <td class="py-2 text-xs text-slate-600 font-mono">${m.dose}</td>
      <td class="py-2 text-xs text-slate-600">${m.duration}</td>
    </tr>
  `).join('');

  container.innerHTML = `
    <div class="border-b-2 border-slate-900 pb-4 mb-4 flex justify-between items-start">
      <div>
        <h2 class="text-xl font-black text-slate-900">CareSync Hospital</h2>
        <p class="text-xs text-slate-500">Clinical & Chamber Services • Sylhet, Bangladesh</p>
      </div>
      <div class="text-right">
        <h3 class="text-sm font-bold text-cyan-800">${rx.doctorName}</h3>
        <p class="text-xs text-slate-500">Date: ${rx.date}</p>
      </div>
    </div>
    <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 mb-4 flex justify-between text-xs">
      <div><strong>Patient:</strong> ${rx.patientName}</div>
      <div><strong>BP:</strong> ${rx.vitals.bp}</div>
      <div><strong>Pulse:</strong> ${rx.vitals.pulse} bpm</div>
      <div><strong>Weight:</strong> ${rx.vitals.weight} kg</div>
    </div>
    <div class="space-y-3">
      <p class="text-xs"><strong>Diagnosis:</strong> ${rx.diagnosis}</p>
      <table class="w-full text-left text-xs">
        <thead><tr class="border-b border-slate-200 text-slate-400 uppercase text-[10px]"><th class="pb-1">Medicine</th><th class="pb-1">Dosage</th><th class="pb-1">Duration</th></tr></thead>
        <tbody>${medRows}</tbody>
      </table>
      <p class="text-xs pt-2"><strong>Advice:</strong> ${rx.advice || 'Follow medication schedule carefully.'}</p>
    </div>
  `;

  const modal = document.getElementById('viewPrescriptionModal');
  if (modal) modal.classList.remove('hidden');
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('hidden');
}

// ================= APP BOOT =================
window.addEventListener('DOMContentLoaded', () => {
  initDatabase();
  showScreen('welcomeScreen');
});
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  const isSuccess = type === 'success';
  
  toast.className = `pointer-events-auto flex items-center space-x-3 px-4 py-3 rounded-2xl shadow-xl text-xs font-semibold text-white transition-all transform translate-y-2 opacity-0 ${
    isSuccess ? 'bg-emerald-600 shadow-emerald-600/20' : 'bg-rose-600 shadow-rose-600/20'
  }`;

  toast.innerHTML = `
    <i class="fa-solid ${isSuccess ? 'fa-circle-check' : 'fa-triangle-exclamation'} text-sm"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  // Animate in
  setTimeout(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  }, 10);

  // Remove after 3 seconds
  setTimeout(() => {
    toast.classList.add('translate-y-2', 'opacity-0');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
function showScreen(screenId) {
  document.querySelectorAll('.app-screen').forEach(s => {
    s.classList.add('hidden');
  });
  
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.remove('hidden');
    // Trigger smooth fade-in frame
    setTimeout(() => {
      target.style.opacity = '1';
      target.style.transform = 'scale(1)';
    }, 10);
  }
  window.scrollTo(0, 0);

  const navGuest = document.getElementById('navGuestArea');
  const navUser = document.getElementById('navUserArea');

  if (currentUser && navGuest && navUser) {
    navGuest.classList.add('hidden');
    navUser.classList.remove('hidden');
    const nameEl = document.getElementById('navUserName');
    const roleEl = document.getElementById('navUserRole');
    if (nameEl) nameEl.innerText = currentUser.name;
    if (roleEl) roleEl.innerText = currentUser.role.toUpperCase();
  } else if (navGuest && navUser) {
    navGuest.classList.remove('hidden');
    navUser.classList.add('hidden');
  }
}
function toggleDarkMode() {
  const htmlEl = document.documentElement;
  const iconEl = document.getElementById('darkModeIcon');
  
  htmlEl.classList.toggle('dark');
  const isDark = htmlEl.classList.contains('dark');
  
  // Save preference in localStorage
  localStorage.setItem('hms_theme', isDark ? 'dark' : 'light');
  
  if (iconEl) {
    iconEl.className = isDark ? 'fa-solid fa-sun text-xs text-amber-400' : 'fa-solid fa-moon text-xs text-slate-600';
  }
}

// Check saved theme preference on app load
window.addEventListener('DOMContentLoaded', () => {
  const savedTheme = localStorage.getItem('hms_theme');
  if (savedTheme === 'dark') {
    document.documentElement.classList.add('dark');
    const iconEl = document.getElementById('darkModeIcon');
    if (iconEl) iconEl.className = 'fa-solid fa-sun text-xs text-amber-400';
  }
});

async function handlePatientRegistration(event) {
  event.preventDefault();

  const form = document.getElementById("registerForm");
  const message = document.getElementById("registerMessage");
  const button = form.querySelector('button[type="submit"]');

  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const phone = document.getElementById("regPhone").value.trim();
  const dob = document.getElementById("regDob").value;
  const gender = document.getElementById("regGender").value;
  const bloodGroup = document.getElementById("regBloodGroup").value;
  const password = document.getElementById("regPassword").value;
  const confirmPassword =
    document.getElementById("regConfirmPassword").value;

  message.className = "text-sm text-center text-red-600";

  if (password !== confirmPassword) {
    message.textContent = "Passwords do not match.";
    return;
  }

  if (password.length < 8) {
    message.textContent = "Password must contain at least 8 characters.";
    return;
  }

  button.disabled = true;
  message.textContent = "Creating your account...";
  message.className = "text-sm text-center text-cyan-600";

  try {
    const result = await auth.createUserWithEmailAndPassword(
      email,
      password
    );

    const user = result.user;
    await user.sendEmailVerification();

    await db.collection("users").doc(user.uid).set({
      name: name,
      email: user.email,
      phone: phone,
      dob: dob,
      gender: gender,
      bloodGroup: bloodGroup,
      role: "patient",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    await user.updateProfile({
      displayName: name
    });

    message.textContent = "Patient account created successfully!";
    message.className = "text-sm text-center text-green-600";

    form.reset();

    // Return to login after signing out the new account.
    await auth.signOut();

    setTimeout(() => {
      showScreen("loginScreen");
    }, 1500);

  } catch (error) {
    console.error("Firebase registration error:", error);

    message.className = "text-sm text-center text-red-600";

    if (error.code === "auth/email-already-in-use") {
      message.textContent = "This email is already registered.";
    } else if (error.code === "permission-denied") {
      message.textContent = "Firestore permission denied. Check your rules.";
    } else {
      message.textContent = error.message;
    }
  } finally {
    button.disabled = false;
  }
}

// Connect the registration form
const patientRegistrationForm =
  document.getElementById("registerForm");

if (patientRegistrationForm) {
  patientRegistrationForm.addEventListener(
    "submit",
    handlePatientRegistration
  );
}
