
/* CareSync Hospital Management System
   Firebase Backend Connection
*/

(() => {
  "use strict";

  if (!window.firebase || !window.db || !window.auth) {
    console.error("Firebase is not initialized.");
    return;
  }

  const db = window.db;
  const auth = window.auth;

  // Firestore collections
  const collections = {
    users: "users",
    doctors: "doctors",
    appointments: "appointments",
    prescriptions: "prescriptions",
    transactions: "transactions",
    testBookings: "testBookings",
    medicineOrders: "medicineOrders",
    healthRecords: "healthRecords",
    doctorApplications: "doctorApplications"
  };

  function requireLogin() {
    if (!auth.currentUser) {
      throw new Error("Please log in first.");
    }
    return auth.currentUser;
  }

  // CREATE: Add a document
  async function addData(collection, data) {
    requireLogin();

    const result = await db.collection(collection).add({
      ...data,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    return result.id;
  }

  // READ: Get a single document
  async function getData(collection, id) {
    requireLogin();

    const doc = await db.collection(collection).doc(id).get();

    return doc.exists
      ? { ...doc.data(), id: doc.id }
      : null;
  }

  // READ: Get documents matching a field
  async function findData(collection, field, value) {
    requireLogin();

    const snapshot = await db.collection(collection)
      .where(field, "==", value)
      .get();

    return snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    }));
  }

  // UPDATE: Update existing information
  async function updateData(collection, id, data) {
    requireLogin();

    await db.collection(collection).doc(id).update({
      ...data,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  // DELETE: Remove a document
  async function deleteData(collection, id) {
    requireLogin();

    await db.collection(collection).doc(id).delete();
  }

  // REAL-TIME: Listen for matching database changes
  function listenData(collection, field, value, callback) {
    requireLogin();

    return db.collection(collection)
      .where(field, "==", value)
      .onSnapshot(snapshot => {
        const records = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id
        }));

        callback(records);
      }, error => {
        console.error("Firestore listener error:", error);
      });
  }

  // Test Firestore connection using own profile
  async function testConnection() {
    try {
      const user = requireLogin();

      const profile = await db.collection("users")
        .doc(user.uid)
        .get({ source: "server" });

      console.log("Firestore connection successful!");

      console.log(
        profile.exists
          ? "User profile found."
          : "User profile does not exist yet."
      );

      return true;

    } catch (error) {
      console.error("Firestore connection failed:", error.message);
      return false;
    }
  }

  // Make backend functions available to other files
  window.CareSyncBackend = {
    collections,
    addData,
    getData,
    findData,
    updateData,
    deleteData,
    listenData,
    testConnection
  };

  console.log("CareSync Firestore Backend Loaded!");

  auth.onAuthStateChanged(user => {
    if (user) {
      console.log("Firebase user authenticated.");
      testConnection();
    } else {
      console.log("Waiting for Firebase login.");
    }
  });

})();
