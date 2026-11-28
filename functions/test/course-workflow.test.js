const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes, createHash } = require("node:crypto");
const { initializeApp: initializeAdminApp, deleteApp: deleteAdminApp } = require("firebase-admin/app");
const { getAuth: getAdminAuth } = require("firebase-admin/auth");
const { getFirestore: getAdminFirestore } = require("firebase-admin/firestore");
const { initializeApp, deleteApp } = require("firebase/app");
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword, createUserWithEmailAndPassword, getIdTokenResult } = require("firebase/auth");
const { getFirestore, connectFirestoreEmulator, collection, doc, getDoc, getDocs, setDoc, query, where, onSnapshot, terminate } = require("firebase/firestore");
const { getFunctions, connectFunctionsEmulator, httpsCallable } = require("firebase/functions");

test("registration, courses, timetable, attendance, exams, practice and assignments", { timeout: 300000 }, async () => {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8080");
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9099");
  const suffix = randomBytes(8).toString("hex");
  const tenantId = `workflow-test-${suffix}`;
  const joinCode = randomBytes(24).toString("base64url");
  const password = "LocalTestPassword123!";
  const projectId = "demo-poeage";
  const adminApp = initializeAdminApp({ projectId }, tenantId);
  const adminAuth = getAdminAuth(adminApp);
  const adminDb = getAdminFirestore(adminApp);
  const app = initializeApp({ projectId, apiKey: "emulator-test", appId: `test-${suffix}` }, tenantId);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const functions = getFunctions(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
  const userIds = [];
  let courseId;
  let assignmentId;
  let foreignAssignmentId;
  let expiredAssignmentId;
  let attendanceId;
  let timetableId;
  let trackId;
  let practiceId;
  let practiceAttemptId;
  let dailyOpenId;
  let dailyFutureId;
  let dailyClosedId;
  let examId;
  let resultId;
  const otherAttendanceId = `other-${suffix}`;
  const foreignAttendanceId = `foreign-${suffix}`;
  const foreignTimetableId = `foreign-${suffix}`;
  const foreignExamId = `foreign-${suffix}`;
  const otherResultId = `other-${suffix}`;
  const foreignResultId = `foreign-${suffix}`;
  const foreignUserId = `foreign-${suffix}`;
  let unsubscribe;

  try {
    await adminDb.collection("tenants").doc(tenantId).set({
      name: "Workflow test",
      status: "active",
      joinCodeHash: createHash("sha256").update(joinCode).digest("hex"),
    });
    await adminDb.collection("users").doc(foreignUserId).set({
      tenantId: `other-${suffix}`, role: "student", name: "Foreign user",
    });
    const admin = await adminAuth.createUser({ email: `admin-${suffix}@example.test`, password });
    userIds.push(admin.uid);
    await adminAuth.setCustomUserClaims(admin.uid, { role: "admin", tenantId });
    await signInWithEmailAndPassword(auth, admin.email, password);

    let resolveStudent;
    let rejectStudent;
    const studentSeen = new Promise((resolve, reject) => {
      resolveStudent = resolve;
      rejectStudent = reject;
    });
    unsubscribe = onSnapshot(
      query(collection(db, "users"), where("tenantId", "==", tenantId), where("role", "==", "student")),
      (snapshot) => {
        const student = snapshot.docs.find((doc) => doc.data().email === `student-${suffix}@example.test`);
        if (student) resolveStudent(student.id);
      },
      rejectStudent,
    );

    const created = await httpsCallable(functions, "createCourse")({
      code: `TEST${suffix}`.toUpperCase(), name: "Workflow course",
      department: "Testing", credits: 3, semester: "1", faculty: "Instructor",
    });
    courseId = created.data.id;
    await httpsCallable(functions, "publishCourse")({ id: courseId, published: true });
    await assert.rejects(
      httpsCallable(functions, "createTimetableEntry")({ courseId, day: 0, start: "10:00", end: "09:00", location: "Room" }),
      (error) => error.code === "functions/invalid-argument",
    );
    const timetable = await httpsCallable(functions, "createTimetableEntry")({
      courseId, day: 0, start: "09:00", end: "10:00", location: "Room",
    });
    timetableId = timetable.data.id;
    await assert.rejects(httpsCallable(functions, "createExam")({
      courseId, title: "Test", location: "Room", startsAt: Date.now() - 60000, maxMarks: 100,
    }), (error) => error.code === "functions/invalid-argument");
    const exam = await httpsCallable(functions, "createExam")({
      courseId, title: "Workflow exam", location: "Room", startsAt: Date.now() + 86400000, maxMarks: 100,
    });
    examId = exam.data.id;
    await adminDb.collection("exams").doc(foreignExamId).set({
      tenantId: `other-${suffix}`, courseId, maxMarks: 100,
    });
    await adminDb.collection("timetableEntries").doc(foreignTimetableId).set({
      tenantId: `other-${suffix}`, courseId, day: 0, start: "09:00", end: "10:00", location: "Private",
    });
    await assert.rejects(
      httpsCallable(functions, "deleteTimetableEntry")({ id: foreignTimetableId }),
      (error) => error.code === "functions/not-found",
    );
    const assignment = await httpsCallable(functions, "createAssignment")({
      title: "Workflow assignment", description: "Submit a written response", dueAt: null,
    });
    assignmentId = assignment.data.id;
    const foreignAssignment = await adminDb.collection("assignments").add({
      tenantId: `other-${suffix}`, title: "Private", description: "Another institution", dueAt: null,
    });
    foreignAssignmentId = foreignAssignment.id;
    const expiredAssignment = await adminDb.collection("assignments").add({
      tenantId, title: "Expired", description: "Past due", dueAt: Date.now() - 60000,
    });
    expiredAssignmentId = expiredAssignment.id;

    const studentApp = initializeApp({ projectId, apiKey: "emulator-test", appId: `student-${suffix}` }, `student-${suffix}`);
    const studentAuth = getAuth(studentApp);
    connectAuthEmulator(studentAuth, "http://127.0.0.1:9099", { disableWarnings: true });
    const studentFunctions = getFunctions(studentApp);
    connectFunctionsEmulator(studentFunctions, "127.0.0.1", 5001);
    const studentDb = getFirestore(studentApp);
    connectFirestoreEmulator(studentDb, "127.0.0.1", 8080);
    try {
      await httpsCallable(studentFunctions, "validateInstitutionJoinCode")({ tenantJoinCode: joinCode });
      const student = await createUserWithEmailAndPassword(studentAuth, `student-${suffix}@example.test`, password);
      userIds.push(student.user.uid);
      await httpsCallable(studentFunctions, "completeRegistration")({ name: "Workflow student", phone: "", tenantJoinCode: joinCode });
      const token = await getIdTokenResult(student.user, true);
      assert.equal(token.claims.tenantId, tenantId);
      assert.equal(token.claims.role, "student");
      assert.equal(await studentSeen, student.user.uid);
      await assert.rejects(httpsCallable(studentFunctions, "setUserRole")({ uid: student.user.uid, role: "admin" }),
        (error) => error.code === "functions/permission-denied");
      await assert.rejects(httpsCallable(functions, "setUserRole")({ uid: foreignUserId, role: "staff" }),
        (error) => error.code === "functions/permission-denied");
      await httpsCallable(functions, "setUserRole")({ uid: student.user.uid, role: "staff" });
      assert.equal((await getIdTokenResult(student.user, true)).claims.role, "staff");
      assert.equal((await getDoc(doc(db, "users", student.user.uid))).data().role, "staff");
      await httpsCallable(functions, "setUserRole")({ uid: student.user.uid, role: "student" });
      assert.equal((await getIdTokenResult(student.user, true)).claims.role, "student");
      await httpsCallable(studentFunctions, "enrollInCourse")({ courseId });
      const dashboardStudents = await getDocs(query(collection(db, "users"), where("tenantId", "==", tenantId), where("role", "==", "student")));
      assert.equal(dashboardStudents.docs.some((entry) => entry.id === student.user.uid), true);
      for (const [collectionName, expectedId] of [["courses", courseId], ["assignments", assignmentId], ["timetableEntries", timetableId], ["exams", examId]]) {
        const dashboardRecords = await getDocs(query(collection(db, collectionName), where("tenantId", "==", tenantId)));
        assert.equal(dashboardRecords.docs.some((entry) => entry.id === expectedId), true);
      }
      await assert.rejects(
        httpsCallable(studentFunctions, "createTimetableEntry")({ courseId, day: 0, start: "09:00", end: "10:00", location: "Room" }),
        (error) => error.code === "functions/permission-denied",
      );
      await assert.rejects(
        httpsCallable(studentFunctions, "deleteTimetableEntry")({ id: timetableId }),
        (error) => error.code === "functions/permission-denied",
      );
      await assert.rejects(getDoc(doc(studentDb, "timetableEntries", foreignTimetableId)), (error) => error.code === "permission-denied");
      await assert.rejects(setDoc(doc(studentDb, "timetableEntries", timetableId), {
        tenantId, courseId, day: 0, start: "09:00", end: "10:00", location: "Room",
      }), (error) => error.code === "permission-denied");
      const timetableSeen = await new Promise((resolve, reject) => {
        const stop = onSnapshot(query(collection(studentDb, "timetableEntries"), where("tenantId", "==", tenantId)), (snapshot) => {
          const item = snapshot.docs.find((entry) => entry.id === timetableId);
          if (item) { stop(); resolve(item.data()); }
        }, reject);
      });
      assert.equal(timetableSeen.courseId, courseId);
      assert.equal(timetableSeen.location, "Room");
      await assert.rejects(httpsCallable(studentFunctions, "recordExamResult")({
        examId, studentId: student.user.uid, marks: 99,
      }), (error) => error.code === "functions/permission-denied");
      await assert.rejects(httpsCallable(functions, "recordExamResult")({
        examId, studentId: student.user.uid, marks: 101,
      }), (error) => error.code === "functions/invalid-argument");
      await assert.rejects(httpsCallable(functions, "recordExamResult")({
        examId: foreignExamId, studentId: student.user.uid, marks: 50,
      }), (error) => error.code === "functions/not-found");
      await assert.rejects(httpsCallable(functions, "recordExamResult")({
        examId, studentId: admin.uid, marks: 50,
      }), (error) => error.code === "functions/not-found");
      const recordedResult = await httpsCallable(functions, "recordExamResult")({
        examId, studentId: student.user.uid, marks: 75,
      });
      resultId = recordedResult.data.id;
      const resultSeen = await new Promise((resolve, reject) => {
        const stop = onSnapshot(query(collection(studentDb, "examResults"), where("tenantId", "==", tenantId), where("studentId", "==", student.user.uid)), (snapshot) => {
          const item = snapshot.docs.find((entry) => entry.id === resultId);
          if (item) { stop(); resolve(item.data().marks); }
        }, reject);
      });
      assert.equal(resultSeen, 75);
      await adminDb.collection("examResults").doc(otherResultId).set({
        tenantId, examId, studentId: admin.uid, marks: 20,
      });
      await adminDb.collection("examResults").doc(foreignResultId).set({
        tenantId: `other-${suffix}`, examId, studentId: student.user.uid, marks: 20,
      });
      await assert.rejects(getDoc(doc(studentDb, "examResults", otherResultId)), (error) => error.code === "permission-denied");
      await assert.rejects(getDoc(doc(studentDb, "examResults", foreignResultId)), (error) => error.code === "permission-denied");
      await assert.rejects(getDoc(doc(db, "examResults", foreignResultId)), (error) => error.code === "permission-denied");
      await assert.rejects(setDoc(doc(studentDb, "examResults", resultId), {
        tenantId, examId, studentId: student.user.uid, marks: 100,
      }), (error) => error.code === "permission-denied");
      const correctedResult = await httpsCallable(functions, "recordExamResult")({
        examId, studentId: student.user.uid, marks: 80,
      });
      assert.equal(correctedResult.data.id, resultId);
      const staffResults = await getDocs(query(collection(db, "examResults"), where("tenantId", "==", tenantId), where("examId", "==", examId)));
      assert.equal(staffResults.docs.find((entry) => entry.id === resultId).data().marks, 80);
      assert.equal(staffResults.docs.filter((entry) => entry.data().studentId === student.user.uid).length, 1);
      const enrollmentSeen = await new Promise((resolve, reject) => {
        const stop = onSnapshot(
          query(collection(studentDb, "enrollments"), where("tenantId", "==", tenantId), where("studentId", "==", student.user.uid)),
          (snapshot) => {
            if (snapshot.docs.some((doc) => doc.data().courseId === courseId)) {
              stop();
              resolve(true);
            }
          },
          reject,
        );
      });
      assert.equal(enrollmentSeen, true);
      await assert.rejects(
        httpsCallable(studentFunctions, "recordAttendance")({ courseId, studentId: student.user.uid, date: "2026-01-15", status: "present" }),
        (error) => error.code === "functions/permission-denied",
      );
      await assert.rejects(
        httpsCallable(functions, "recordAttendance")({ courseId, studentId: student.user.uid, date: "2026-02-30", status: "present" }),
        (error) => error.code === "functions/invalid-argument",
      );
      await assert.rejects(
        httpsCallable(functions, "recordAttendance")({ courseId, studentId: admin.uid, date: "2026-01-15", status: "present" }),
        (error) => error.code === "functions/not-found",
      );
      const attendance = await httpsCallable(functions, "recordAttendance")({
        courseId, studentId: student.user.uid, date: "2026-01-15", status: "present",
      });
      attendanceId = attendance.data.id;
      const attendanceSeen = await new Promise((resolve, reject) => {
        const stop = onSnapshot(
          query(collection(studentDb, "attendance"), where("tenantId", "==", tenantId), where("studentId", "==", student.user.uid)),
          (snapshot) => {
            const item = snapshot.docs.find((entry) => entry.id === attendanceId);
            if (item) { stop(); resolve(item.data().status); }
          }, reject,
        );
      });
      assert.equal(attendanceSeen, "present");
      await adminDb.collection("attendance").doc(otherAttendanceId).set({
        tenantId, studentId: admin.uid, courseId, date: "2026-01-15", status: "present",
      });
      await adminDb.collection("attendance").doc(foreignAttendanceId).set({
        tenantId: `other-${suffix}`, studentId: student.user.uid, courseId, date: "2026-01-15", status: "present",
      });
      await assert.rejects(getDoc(doc(studentDb, "attendance", otherAttendanceId)), (error) => error.code === "permission-denied");
      await assert.rejects(getDoc(doc(studentDb, "attendance", foreignAttendanceId)), (error) => error.code === "permission-denied");
      await assert.rejects(getDoc(doc(db, "attendance", foreignAttendanceId)), (error) => error.code === "permission-denied");
      await assert.rejects(setDoc(doc(studentDb, "attendance", attendanceId), {
        tenantId, studentId: student.user.uid, courseId, status: "present",
      }), (error) => error.code === "permission-denied");
      const corrected = await httpsCallable(functions, "recordAttendance")({
        courseId, studentId: student.user.uid, date: "2026-01-15", status: "absent",
      });
      assert.equal(corrected.data.id, attendanceId);
      const staffAttendance = await getDocs(query(collection(db, "attendance"), where("tenantId", "==", tenantId), where("courseId", "==", courseId), where("date", "==", "2026-01-15")));
      const correctedRecord = staffAttendance.docs.find((entry) => entry.id === attendanceId);
      assert.equal(correctedRecord.data().status, "absent");
      assert.equal(staffAttendance.docs.filter((entry) => entry.data().studentId === student.user.uid).length, 1);
      await assert.rejects(
        httpsCallable(studentFunctions, "createAssignment")({ title: "Denied", description: "Denied" }),
        (error) => error.code === "functions/permission-denied",
      );
      await assert.rejects(
        httpsCallable(studentFunctions, "submitAssignment")({ assignmentId: foreignAssignmentId, text: "Denied" }),
        (error) => error.code === "functions/not-found",
      );
      await assert.rejects(getDoc(doc(studentDb, "assignments", foreignAssignmentId)), (error) => error.code === "permission-denied");
      await assert.rejects(setDoc(doc(studentDb, "assignments", `denied-${suffix}`), {
        tenantId, title: "Denied",
      }), (error) => error.code === "permission-denied");
      await assert.rejects(
        httpsCallable(studentFunctions, "submitAssignment")({ assignmentId: expiredAssignmentId, text: "Too late" }),
        (error) => error.code === "functions/failed-precondition",
      );
      await httpsCallable(studentFunctions, "submitAssignment")({ assignmentId, text: "My response" });
      const submitted = await new Promise((resolve, reject) => {
        const stop = onSnapshot(
          query(collection(studentDb, "assignmentSubmissions"), where("tenantId", "==", tenantId), where("studentId", "==", student.user.uid)),
          (snapshot) => {
            const item = snapshot.docs.find((doc) => doc.data().assignmentId === assignmentId);
            if (item) {
              stop();
              resolve(item.data().text);
            }
          },
          reject,
        );
      });
      assert.equal(submitted, "My response");
      await assert.rejects(setDoc(doc(studentDb, "assignmentSubmissions", `${assignmentId}_${student.user.uid}`), {
        assignmentId, tenantId, studentId: student.user.uid, text: "Bypass",
      }), (error) => error.code === "permission-denied");
      await httpsCallable(studentFunctions, "submitAssignment")({ assignmentId, text: "Updated response" });
      const staffSubmissions = await getDocs(
        query(collection(db, "assignmentSubmissions"), where("tenantId", "==", tenantId), where("assignmentId", "==", assignmentId)),
      );
      assert.equal(staffSubmissions.size, 1);
      assert.equal(staffSubmissions.docs[0].data().studentId, student.user.uid);
      assert.equal(staffSubmissions.docs[0].data().text, "Updated response");
      await httpsCallable(functions, "deleteTimetableEntry")({ id: timetableId });
      const trackQuestions = [{ prompt: "2 + 2?", options: ["3", "4"], correctIndex: 1, explanation: "Basic addition." }];
      const track = await httpsCallable(functions, "createTrack")({ name: `Coding ${suffix}`, description: "Programming practice" });
      trackId = track.data.id;
      await assert.rejects(httpsCallable(functions, "createTrack")({ name: `Coding ${suffix}` }),
        (error) => error.code === "functions/already-exists");
      await assert.rejects(httpsCallable(functions, "createAssessment")({
        trackId, kind: "practice", title: "Bad", durationMinutes: 5, questions: [{ prompt: "x", options: ["a"], correctIndex: 0 }],
      }), (error) => error.code === "functions/invalid-argument");
      await assert.rejects(httpsCallable(functions, "createAssessment")({
        trackId, kind: "daily", title: "Bad window", durationMinutes: 5, publishAt: Date.now() + 60000, dueAt: Date.now(), questions: trackQuestions,
      }), (error) => error.code === "functions/invalid-argument");
      practiceId = (await httpsCallable(functions, "createAssessment")({
        trackId, kind: "practice", title: "Practice set", durationMinutes: 10, questions: trackQuestions,
      })).data.id;
      dailyOpenId = (await httpsCallable(functions, "createAssessment")({
        trackId, kind: "daily", title: "Open daily", durationMinutes: 10, publishAt: Date.now() - 1000, dueAt: Date.now() + 3600000, questions: trackQuestions,
      })).data.id;
      dailyFutureId = (await httpsCallable(functions, "createAssessment")({
        trackId, kind: "daily", title: "Future daily", durationMinutes: 10, publishAt: Date.now() + 3600000, dueAt: Date.now() + 7200000, questions: trackQuestions,
      })).data.id;
      dailyClosedId = (await httpsCallable(functions, "createAssessment")({
        trackId, kind: "daily", title: "Closed daily", durationMinutes: 10, publishAt: Date.now() - 7200000, dueAt: Date.now() - 3600000, questions: trackQuestions,
      })).data.id;
      await assert.rejects(httpsCallable(studentFunctions, "submitAssessment")({ assessmentId: practiceId, answers: [1] }),
        (error) => error.code === "functions/permission-denied");
      await httpsCallable(studentFunctions, "selectTrack")({ trackId });
      await assert.rejects(httpsCallable(studentFunctions, "submitAssessment")({ assessmentId: dailyFutureId, answers: [1] }),
        (error) => error.code === "functions/failed-precondition");
      await assert.rejects(httpsCallable(studentFunctions, "submitAssessment")({ assessmentId: dailyClosedId, answers: [1] }),
        (error) => error.code === "functions/failed-precondition");
      await assert.rejects(httpsCallable(studentFunctions, "submitAssessment")({ assessmentId: practiceId, answers: [0, 1] }),
        (error) => error.code === "functions/invalid-argument");
      const practiceResult = await httpsCallable(studentFunctions, "submitAssessment")({ assessmentId: practiceId, answers: [0] });
      practiceAttemptId = practiceResult.data.id;
      assert.equal(practiceResult.data.score, 0);
      assert.equal(practiceResult.data.review[0].correctIndex, 1);
      const dailyResult = await httpsCallable(studentFunctions, "submitAssessment")({ assessmentId: dailyOpenId, answers: [1] });
      assert.equal(dailyResult.data.score, 1);
      assert.equal(dailyResult.data.review, null);
      await assert.rejects(httpsCallable(studentFunctions, "submitAssessment")({ assessmentId: dailyOpenId, answers: [1] }),
        (error) => error.code === "functions/already-exists");
      await assert.rejects(getDoc(doc(studentDb, "assessmentKeys", practiceId)), (error) => error.code === "permission-denied");
      await assert.rejects(getDoc(doc(studentDb, "assessmentKeys", dailyOpenId)), (error) => error.code === "permission-denied");
      const closedKey = await getDoc(doc(studentDb, "assessmentKeys", dailyClosedId));
      assert.equal(closedKey.data().answers[0].correctIndex, 1);
      const staffAttempts = await getDocs(query(collection(db, "assessmentAttempts"), where("tenantId", "==", tenantId), where("assessmentId", "==", practiceId)));
      assert.equal(staffAttempts.size, 1);
      const remainingTimetable = await getDocs(query(collection(studentDb, "timetableEntries"), where("tenantId", "==", tenantId)));
      assert.equal(remainingTimetable.docs.some((entry) => entry.id === timetableId), false);
    } finally {
      await terminate(studentDb);
      await deleteApp(studentApp);
    }
  } finally {
    if (unsubscribe) unsubscribe();
    for (const uid of userIds) {
      if (courseId) await adminDb.collection("enrollments").doc(`${uid}_${courseId}`).delete();
      if (assignmentId) await adminDb.collection("assignmentSubmissions").doc(`${assignmentId}_${uid}`).delete();
      await adminDb.collection("users").doc(uid).delete();
      await adminAuth.deleteUser(uid);
    }
    if (courseId) await adminDb.collection("courses").doc(courseId).delete();
    if (assignmentId) await adminDb.collection("assignments").doc(assignmentId).delete();
    if (foreignAssignmentId) await adminDb.collection("assignments").doc(foreignAssignmentId).delete();
    if (expiredAssignmentId) await adminDb.collection("assignments").doc(expiredAssignmentId).delete();
    if (attendanceId) await adminDb.collection("attendance").doc(attendanceId).delete();
    if (timetableId) await adminDb.collection("timetableEntries").doc(timetableId).delete();
    if (trackId) await adminDb.collection("tracks").doc(trackId).delete();
    for (const id of [practiceId, dailyOpenId, dailyFutureId, dailyClosedId]) {
      if (!id) continue;
      await adminDb.collection("assessments").doc(id).delete();
      await adminDb.collection("assessmentKeys").doc(id).delete();
    }
    if (practiceAttemptId) await adminDb.collection("assessmentAttempts").doc(practiceAttemptId).delete();
    if (dailyOpenId) await adminDb.collection("assessmentAttempts").doc(`${dailyOpenId}_${userIds[1]}`).delete();
    if (examId) await adminDb.collection("exams").doc(examId).delete();
    if (resultId) await adminDb.collection("examResults").doc(resultId).delete();
    await adminDb.collection("exams").doc(foreignExamId).delete();
    await adminDb.collection("examResults").doc(otherResultId).delete();
    await adminDb.collection("examResults").doc(foreignResultId).delete();
    await adminDb.collection("users").doc(foreignUserId).delete();
    await adminDb.collection("timetableEntries").doc(foreignTimetableId).delete();
    await adminDb.collection("attendance").doc(otherAttendanceId).delete();
    await adminDb.collection("attendance").doc(foreignAttendanceId).delete();
    await adminDb.collection("tenants").doc(tenantId).delete();
    await terminate(db);
    await deleteApp(app);
    await deleteAdminApp(adminApp);
  }
});
