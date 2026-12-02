const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes, createHash } = require("node:crypto");
const { initializeApp: initializeAdminApp, deleteApp: deleteAdminApp } = require("firebase-admin/app");
const { getAuth: getAdminAuth } = require("firebase-admin/auth");
const { getFirestore: getAdminFirestore } = require("firebase-admin/firestore");
const { initializeApp, deleteApp } = require("firebase/app");
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword, createUserWithEmailAndPassword, getIdTokenResult } = require("firebase/auth");
const { getFirestore, connectFirestoreEmulator, collection, getDocs, query, where, terminate } = require("firebase/firestore");
const { getFunctions, connectFunctionsEmulator, httpsCallable } = require("firebase/functions");

function clientApp(projectId, name) {
  const app = initializeApp({ projectId, apiKey: "emulator-test", appId: name }, name);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const functions = getFunctions(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
  return { app, auth, db, functions };
}

const code = (name) => (error) => error.code === `functions/${name}`;

test("departments, registration department and admission applications", { timeout: 120000 }, async () => {
  const suffix = randomBytes(6).toString("hex");
  const projectId = "demo-poeage";
  const tenantId = `admissions-${suffix}`;
  const otherTenantId = `admissions-other-${suffix}`;
  const joinCode = randomBytes(24).toString("base64url");
  const password = "LocalTestPassword123!";
  const adminApp = initializeAdminApp({ projectId }, tenantId);
  const adminAuth = getAdminAuth(adminApp);
  const adminDb = getAdminFirestore(adminApp);
  const staff = clientApp(projectId, `staff-${suffix}`);
  const visitor = clientApp(projectId, `visitor-${suffix}`);
  const student = clientApp(projectId, `student-${suffix}`);
  const userIds = [];

  try {
    for (const [id, name, hash] of [
      [tenantId, "Admissions test", createHash("sha256").update(joinCode).digest("hex")],
      [otherTenantId, "Other institution", createHash("sha256").update(randomBytes(24).toString("base64url")).digest("hex")],
    ]) {
      await adminDb.collection("tenants").doc(id).set({ name, status: "active", joinCodeHash: hash });
    }
    const principal = await adminAuth.createUser({ email: `principal-${suffix}@example.test`, password });
    userIds.push(principal.uid);
    await adminAuth.setCustomUserClaims(principal.uid, { role: "principal", tenantId });
    await signInWithEmailAndPassword(staff.auth, principal.email, password);

    await assert.rejects(httpsCallable(visitor.functions, "createDepartment")({ code: "CSE", name: "CSE" }), code("unauthenticated"));
    await assert.rejects(httpsCallable(staff.functions, "createDepartment")({ code: "bad code!", name: "Bad" }), code("invalid-argument"));
    const created = (await httpsCallable(staff.functions, "createDepartment")({
      code: "cse", name: "Computer Science", head: "Dr. Rao", description: "Software and data",
    })).data;
    assert.equal(created.id, `${tenantId}_cse`);
    await assert.rejects(httpsCallable(staff.functions, "createDepartment")({ code: "CSE", name: "Duplicate" }), code("already-exists"));
    await httpsCallable(staff.functions, "createDepartment")({ code: "ECE", name: "Electronics" });

    const foreignDepartment = `${otherTenantId}_mech`;
    await adminDb.collection("departments").doc(foreignDepartment).set({ tenantId: otherTenantId, code: "MECH", name: "Mechanical" });
    await assert.rejects(httpsCallable(staff.functions, "updateDepartment")({ id: foreignDepartment, name: "Hijack" }), code("not-found"));
    await assert.rejects(httpsCallable(staff.functions, "deleteDepartment")({ id: foreignDepartment }), code("not-found"));

    const listed = (await httpsCallable(visitor.functions, "listDepartmentsByJoinCode")({ tenantJoinCode: joinCode })).data;
    assert.equal(listed.institution, "Admissions test");
    assert.deepEqual(listed.departments.map((entry) => entry.name), ["Computer Science", "Electronics"]);
    await assert.rejects(httpsCallable(visitor.functions, "listDepartmentsByJoinCode")({ tenantJoinCode: "x".repeat(30) }), code("not-found"));

    // Registration requires a department once the institution has defined some.
    const registrant = await createUserWithEmailAndPassword(student.auth, `student-${suffix}@example.test`, password);
    userIds.push(registrant.user.uid);
    await assert.rejects(
      httpsCallable(student.functions, "completeRegistration")({ name: "Student", phone: "", tenantJoinCode: joinCode }),
      code("invalid-argument"),
    );
    await assert.rejects(
      httpsCallable(student.functions, "completeRegistration")({ name: "Student", phone: "", tenantJoinCode: joinCode, departmentId: foreignDepartment }),
      code("not-found"),
    );
    await httpsCallable(student.functions, "completeRegistration")({
      name: "Student", phone: "", tenantJoinCode: joinCode, departmentId: created.id,
    });
    assert.equal((await getIdTokenResult(registrant.user, true)).claims.tenantId, tenantId);
    const registered = await adminDb.collection("users").doc(registrant.user.uid).get();
    assert.equal(registered.data().department, "Computer Science");
    assert.equal(registered.data().departmentId, created.id);

    await assert.rejects(httpsCallable(staff.functions, "deleteDepartment")({ id: created.id }), code("failed-precondition"));
    await httpsCallable(staff.functions, "updateDepartment")({ id: created.id, name: "Computer Engineering", head: "", description: "" });
    assert.equal((await adminDb.collection("users").doc(registrant.user.uid).get()).data().department, "Computer Engineering");

    // Public admission application.
    const application = {
      tenantJoinCode: joinCode, departmentId: `${tenantId}_ece`, name: "Asha Applicant",
      email: `Applicant-${suffix}@Example.test`, phone: "9999999999", dateOfBirth: "2007-04-12", gender: "",
      address: "1 Main Street", guardianName: "Guardian", guardianPhone: "8888888888",
      previousQualification: "12th grade", previousInstitution: "", previousMarks: "88.5", statement: "",
    };
    await assert.rejects(httpsCallable(visitor.functions, "submitAdmissionApplication")({ ...application, dateOfBirth: "2999-01-01" }), code("invalid-argument"));
    await assert.rejects(httpsCallable(visitor.functions, "submitAdmissionApplication")({ ...application, previousMarks: "120" }), code("invalid-argument"));
    await assert.rejects(httpsCallable(visitor.functions, "submitAdmissionApplication")({ ...application, departmentId: foreignDepartment }), code("not-found"));
    await assert.rejects(httpsCallable(visitor.functions, "submitAdmissionApplication")({ ...application, tenantJoinCode: "x".repeat(30) }), code("not-found"));
    const submitted = (await httpsCallable(visitor.functions, "submitAdmissionApplication")(application)).data;
    assert.equal(submitted.reference, submitted.id.slice(0, 8).toUpperCase());
    await assert.rejects(httpsCallable(visitor.functions, "submitAdmissionApplication")(application), code("already-exists"));

    // Only staff of the institution can read or review applications.
    const readable = await getDocs(query(collection(staff.db, "admissions"), where("tenantId", "==", tenantId)));
    assert.equal(readable.docs.length, 1);
    assert.equal(readable.docs[0].data().email, `applicant-${suffix}@example.test`);
    await assert.rejects(getDocs(query(collection(student.db, "admissions"), where("tenantId", "==", tenantId))));
    await assert.rejects(httpsCallable(student.functions, "reviewAdmissionApplication")({ id: submitted.id, decision: "approve" }), code("permission-denied"));
    await assert.rejects(httpsCallable(staff.functions, "deleteDepartment")({ id: `${tenantId}_ece` }), code("failed-precondition"));

    const approved = (await httpsCallable(staff.functions, "reviewAdmissionApplication")({ id: submitted.id, decision: "approve", note: "Welcome" })).data;
    assert.equal(approved.status, "approved");
    assert.equal(approved.email, `applicant-${suffix}@example.test`);
    userIds.push(approved.studentId);
    const profile = (await adminDb.collection("users").doc(approved.studentId).get()).data();
    assert.equal(profile.role, "student");
    assert.equal(profile.tenantId, tenantId);
    assert.equal(profile.department, "Electronics");
    assert.equal((await adminAuth.getUser(approved.studentId)).customClaims.tenantId, tenantId);
    const admitted = clientApp(projectId, `admitted-${suffix}`);
    const signedIn = await signInWithEmailAndPassword(admitted.auth, approved.email, approved.temporaryPassword);
    assert.equal((await getIdTokenResult(signedIn.user, true)).claims.role, "student");
    await terminate(admitted.db);
    await deleteApp(admitted.app);
    await assert.rejects(httpsCallable(staff.functions, "reviewAdmissionApplication")({ id: submitted.id, decision: "reject" }), code("failed-precondition"));

    // Rejecting does not create an account.
    const second = (await httpsCallable(visitor.functions, "submitAdmissionApplication")({ ...application, email: `second-${suffix}@example.test` })).data;
    const rejected = (await httpsCallable(staff.functions, "reviewAdmissionApplication")({ id: second.id, decision: "reject", note: "Seats full" })).data;
    assert.equal(rejected.status, "rejected");
    await assert.rejects(adminAuth.getUserByEmail(`second-${suffix}@example.test`));
  } finally {
    for (const uid of userIds) {
      await adminAuth.deleteUser(uid).catch(() => undefined);
      await adminDb.collection("users").doc(uid).delete().catch(() => undefined);
    }
    for (const collectionName of ["departments", "admissions"]) {
      for (const owner of [tenantId, otherTenantId]) {
        const records = await adminDb.collection(collectionName).where("tenantId", "==", owner).get();
        await Promise.all(records.docs.map((entry) => entry.ref.delete()));
      }
    }
    for (const owner of [tenantId, otherTenantId]) {
      await adminDb.collection("tenants").doc(owner).delete().catch(() => undefined);
    }
    await Promise.all([staff, visitor, student].map(async (client) => {
      await terminate(client.db);
      await deleteApp(client.app);
    }));
    await deleteAdminApp(adminApp);
  }
});
