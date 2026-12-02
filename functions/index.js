const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { FieldValue, getFirestore } = require("firebase-admin/firestore");
const { HttpsError, onCall } = require("firebase-functions/v2/https");
const { createHash, randomBytes } = require("node:crypto");

initializeApp();

const db = getFirestore();
const staffRoles = new Set(["admin", "principal", "hod", "staff"]);
const validRoles = new Set(["admin", "principal", "hod", "staff", "student", "parent"]);

function requireUser(request) {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Sign in to continue.");
  }
  return request.auth;
}

function requireStaff(request) {
  const identity = requireUser(request);
  if (!staffRoles.has(identity.token.role) || typeof identity.token.tenantId !== "string") {
    throw new HttpsError("permission-denied", "You do not have permission to manage institution records.");
  }
  return identity;
}

function requiredText(value, label, maxLength) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maxLength) {
    throw new HttpsError("invalid-argument", `${label} is required and must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

function courseFields(data) {
  const credits = Number(data?.credits);
  if (!Number.isInteger(credits) || credits < 1 || credits > 100) {
    throw new HttpsError("invalid-argument", "Credits must be a whole number from 1 to 100.");
  }
  return {
    name: requiredText(data?.name, "Course name", 160),
    department: requiredText(data?.department, "Department", 120),
    credits,
    semester: requiredText(data?.semester, "Semester", 40),
    faculty: requiredText(data?.faculty, "Instructor", 120),
  };
}

async function findActiveTenant(joinCode) {
  const joinCodeHash = createHash("sha256").update(joinCode).digest("hex");
  const tenants = await db.collection("tenants")
    .where("joinCodeHash", "==", joinCodeHash)
    .limit(1)
    .get();
  if (tenants.empty || tenants.docs[0].data().status !== "active") {
    throw new HttpsError("not-found", "No active institution matches that join code.");
  }
  return tenants.docs[0];
}

function optionalText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

function requireJoinCode(data) {
  const joinCode = requiredText(data?.tenantJoinCode, "Institution join code", 128);
  if (joinCode.length < 24) {
    throw new HttpsError("invalid-argument", "Institution join code is invalid.");
  }
  return joinCode;
}

async function tenantHasDepartments(tenantId) {
  const departments = await db.collection("departments").where("tenantId", "==", tenantId).limit(1).get();
  return !departments.empty;
}

async function findDepartment(tenantId, departmentId) {
  const id = requiredText(departmentId, "Department", 150);
  if (id.includes("/")) {
    throw new HttpsError("invalid-argument", "Department is invalid.");
  }
  const department = await db.collection("departments").doc(id).get();
  if (!department.exists || department.data().tenantId !== tenantId) {
    throw new HttpsError("not-found", "Department was not found in this institution.");
  }
  return department;
}

exports.validateInstitutionJoinCode = onCall(async (request) => {
  const joinCode = requiredText(request.data?.tenantJoinCode, "Institution join code", 128);
  if (joinCode.length < 24) {
    throw new HttpsError("invalid-argument", "Institution join code is invalid.");
  }
  const tenant = await findActiveTenant(joinCode);
  return { name: tenant.data().name };
});

exports.completeRegistration = onCall(async (request) => {
  const identity = requireUser(request);
  const name = requiredText(request.data?.name, "Name", 120);
  const phone = typeof request.data?.phone === "string" ? request.data.phone.trim().slice(0, 40) : "";
  const joinCode = requiredText(request.data?.tenantJoinCode, "Institution join code", 128);
  if (joinCode.length < 24) {
    throw new HttpsError("invalid-argument", "Institution join code is invalid.");
  }

  const tenant = await findActiveTenant(joinCode);
  const tenantId = tenant.id;
  const department = (await tenantHasDepartments(tenantId) || request.data?.departmentId)
    ? await findDepartment(tenantId, request.data?.departmentId)
    : null;
  const userRecord = await getAuth().getUser(identity.uid);
  const profileRef = db.collection("users").doc(identity.uid);

  const profile = await db.runTransaction(async (transaction) => {
    const profile = await transaction.get(profileRef);
    if (profile.exists) {
      const current = profile.data();
      if (current.role !== "student" || current.tenantId !== tenantId) {
        throw new HttpsError("already-exists", "This account is already assigned to another role or institution.");
      }
      return {
        id: identity.uid,
        role: "student",
        tenantId,
        name: current.name,
      };
    }

    transaction.create(profileRef, {
      name,
      email: userRecord.email || "",
      phone: phone || null,
      role: "student",
      tenantId,
      ...(department ? { department: department.data().name, departmentId: department.id } : {}),
      createdAt: FieldValue.serverTimestamp(),
    });
    return {
      id: identity.uid,
      role: "student",
      tenantId,
      name,
    };
  });

  await getAuth().setCustomUserClaims(identity.uid, {
    role: "student",
    tenantId,
  });
  return profile;
});

function departmentFields(data) {
  const code = requiredText(data?.code, "Department code", 20).toUpperCase();
  if (!/^[A-Z0-9_-]+$/.test(code) || !slugify(code)) {
    throw new HttpsError("invalid-argument", "Department code may contain only letters, numbers, hyphens and underscores.");
  }
  return {
    name: requiredText(data?.name, "Department name", 120),
    code,
    head: optionalText(data?.head, 120),
    description: optionalText(data?.description, 500),
  };
}

exports.createDepartment = onCall(async (request) => {
  const identity = requireStaff(request);
  const fields = departmentFields(request.data);
  const id = `${identity.token.tenantId}_${slugify(fields.code)}`;
  try {
    await db.collection("departments").doc(id).create({
      tenantId: identity.token.tenantId,
      ...fields,
      createdBy: identity.uid,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (error) {
    if (error.code === 6 || error.code === "already-exists") {
      throw new HttpsError("already-exists", "A department with this code already exists.");
    }
    throw error;
  }
  return { id };
});

exports.updateDepartment = onCall(async (request) => {
  const identity = requireStaff(request);
  const department = await findDepartment(identity.token.tenantId, request.data?.id);
  const fields = departmentFields({ ...request.data, code: department.data().code });
  await department.ref.update({
    name: fields.name,
    head: fields.head,
    description: fields.description,
    updatedAt: FieldValue.serverTimestamp(),
  });
  const members = await db.collection("users")
    .where("tenantId", "==", identity.token.tenantId)
    .where("departmentId", "==", department.id)
    .get();
  for (let index = 0; index < members.docs.length; index += 400) {
    const batch = db.batch();
    members.docs.slice(index, index + 400).forEach((member) => batch.update(member.ref, { department: fields.name }));
    await batch.commit();
  }
  return { id: department.id };
});

exports.deleteDepartment = onCall(async (request) => {
  const identity = requireStaff(request);
  const department = await findDepartment(identity.token.tenantId, request.data?.id);
  const [students, applications] = await Promise.all([
    db.collection("users")
      .where("tenantId", "==", identity.token.tenantId)
      .where("departmentId", "==", department.id)
      .limit(1).get(),
    db.collection("admissions")
      .where("tenantId", "==", identity.token.tenantId)
      .where("departmentId", "==", department.id)
      .where("status", "==", "pending")
      .limit(1).get(),
  ]);
  if (!students.empty || !applications.empty) {
    throw new HttpsError("failed-precondition", "Move this department's students and pending applications elsewhere before deleting it.");
  }
  await department.ref.delete();
  return { id: department.id };
});

exports.listDepartmentsByJoinCode = onCall(async (request) => {
  const tenant = await findActiveTenant(requireJoinCode(request.data));
  const departments = await db.collection("departments").where("tenantId", "==", tenant.id).get();
  return {
    institution: tenant.data().name,
    departments: departments.docs
      .map((entry) => ({ id: entry.id, name: entry.data().name }))
      .sort((left, right) => left.name.localeCompare(right.name)),
  };
});

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function admissionFields(data) {
  const email = requiredText(data?.email, "Email", 160).toLowerCase();
  if (!emailPattern.test(email)) {
    throw new HttpsError("invalid-argument", "Enter a valid email address.");
  }
  const dateOfBirth = requiredText(data?.dateOfBirth, "Date of birth", 10);
  const parsedBirthDate = new Date(`${dateOfBirth}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || Number.isNaN(parsedBirthDate.getTime())
    || parsedBirthDate >= new Date() || parsedBirthDate.getUTCFullYear() < 1900) {
    throw new HttpsError("invalid-argument", "Enter a valid date of birth.");
  }
  let previousMarks = null;
  if (data?.previousMarks !== undefined && data.previousMarks !== null && data.previousMarks !== "") {
    previousMarks = Number(data.previousMarks);
    if (!Number.isFinite(previousMarks) || previousMarks < 0 || previousMarks > 100) {
      throw new HttpsError("invalid-argument", "Previous marks must be a percentage from 0 to 100.");
    }
  }
  return {
    name: requiredText(data?.name, "Full name", 120),
    email,
    phone: requiredText(data?.phone, "Phone number", 40),
    dateOfBirth,
    gender: optionalText(data?.gender, 20),
    address: requiredText(data?.address, "Address", 300),
    guardianName: requiredText(data?.guardianName, "Guardian name", 120),
    guardianPhone: requiredText(data?.guardianPhone, "Guardian phone", 40),
    previousQualification: requiredText(data?.previousQualification, "Previous qualification", 120),
    previousInstitution: optionalText(data?.previousInstitution, 160),
    previousMarks,
    statement: optionalText(data?.statement, 1000),
  };
}

exports.submitAdmissionApplication = onCall(async (request) => {
  const tenant = await findActiveTenant(requireJoinCode(request.data));
  const fields = admissionFields(request.data);
  const department = await findDepartment(tenant.id, request.data?.departmentId);
  const existing = await db.collection("admissions")
    .where("tenantId", "==", tenant.id)
    .where("email", "==", fields.email)
    .where("status", "==", "pending")
    .limit(1).get();
  if (!existing.empty) {
    throw new HttpsError("already-exists", "An application for this email is already awaiting review.");
  }
  const reference = await db.collection("admissions").add({
    tenantId: tenant.id,
    ...fields,
    departmentId: department.id,
    department: department.data().name,
    status: "pending",
    createdAt: FieldValue.serverTimestamp(),
  });
  return { id: reference.id, reference: reference.id.slice(0, 8).toUpperCase(), institution: tenant.data().name };
});

exports.reviewAdmissionApplication = onCall(async (request) => {
  const identity = requireStaff(request);
  const tenantId = identity.token.tenantId;
  const decision = request.data?.decision;
  if (decision !== "approve" && decision !== "reject") {
    throw new HttpsError("invalid-argument", "Decision must be approve or reject.");
  }
  const note = optionalText(request.data?.note, 500);
  const applicationId = requiredText(request.data?.id, "Application ID", 150);
  if (applicationId.includes("/")) {
    throw new HttpsError("invalid-argument", "Application ID is invalid.");
  }
  const applicationRef = db.collection("admissions").doc(applicationId);
  const snapshot = await applicationRef.get();
  if (!snapshot.exists || snapshot.data().tenantId !== tenantId) {
    throw new HttpsError("not-found", "Application was not found in your institution.");
  }
  const application = snapshot.data();
  if (application.status !== "pending") {
    throw new HttpsError("failed-precondition", "This application has already been reviewed.");
  }
  const review = { reviewedBy: identity.uid, reviewedAt: FieldValue.serverTimestamp(), reviewNote: note };

  if (decision === "reject") {
    await applicationRef.update({ status: "rejected", ...review });
    return { status: "rejected" };
  }

  const department = await findDepartment(tenantId, application.departmentId);
  const temporaryPassword = `${randomBytes(9).toString("base64url")}!9`;
  let account;
  try {
    account = await getAuth().createUser({
      email: application.email,
      password: temporaryPassword,
      displayName: application.name,
    });
  } catch (error) {
    if (error.code === "auth/email-already-exists") {
      throw new HttpsError("already-exists", "An account with this email already exists. Reject this application or ask the applicant to sign in.");
    }
    throw error;
  }
  try {
    await getAuth().setCustomUserClaims(account.uid, { role: "student", tenantId });
    await db.runTransaction(async (transaction) => {
      const current = await transaction.get(applicationRef);
      if (current.data().status !== "pending") {
        throw new HttpsError("failed-precondition", "This application has already been reviewed.");
      }
      transaction.create(db.collection("users").doc(account.uid), {
        name: application.name,
        email: application.email,
        phone: application.phone,
        role: "student",
        tenantId,
        department: department.data().name,
        departmentId: department.id,
        admissionId: applicationId,
        createdAt: FieldValue.serverTimestamp(),
      });
      transaction.update(applicationRef, { status: "approved", studentId: account.uid, ...review });
    });
  } catch (error) {
    await getAuth().deleteUser(account.uid).catch(() => undefined);
    throw error;
  }
  return { status: "approved", studentId: account.uid, email: application.email, temporaryPassword };
});

exports.createCourse = onCall(async (request) => {
  const identity = requireStaff(request);
  const code = requiredText(request.data?.code, "Course code", 20).toUpperCase();
  if (!/^[A-Z0-9_-]+$/.test(code)) {
    throw new HttpsError("invalid-argument", "Course code may only contain letters, numbers, underscores, and hyphens.");
  }

  const course = {
    tenantId: identity.token.tenantId,
    code,
    ...courseFields(request.data),
    published: false,
    createdAt: FieldValue.serverTimestamp(),
    createdBy: request.auth.uid,
  };

  try {
    await db.collection("courses").doc(`${identity.token.tenantId}_${code}`).create(course);
  } catch (error) {
    if (error.code === 6 || error.code === "already-exists") {
      throw new HttpsError("already-exists", "A course with this code already exists.");
    }
    throw error;
  }
  return { id: `${identity.token.tenantId}_${code}` };
});

exports.updateCourse = onCall(async (request) => {
  const identity = requireStaff(request);
  const id = requiredText(request.data?.id, "Course ID", 150);
  const courseRef = db.collection("courses").doc(id);
  const course = await courseRef.get();
  if (!course.exists) {
    throw new HttpsError("not-found", "Course was not found.");
  }
  if (course.data().tenantId !== identity.token.tenantId) {
    throw new HttpsError("permission-denied", "You cannot manage courses for another institution.");
  }

  await courseRef.update({
    ...courseFields(request.data),
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: identity.uid,
  });
  return { id };
});

exports.publishCourse = onCall(async (request) => {
  const identity = requireStaff(request);
  const id = requiredText(request.data?.id, "Course ID", 150);
  if (typeof request.data?.published !== "boolean") {
    throw new HttpsError("invalid-argument", "Published status must be true or false.");
  }

  const courseRef = db.collection("courses").doc(id);
  const course = await courseRef.get();
  if (!course.exists) {
    throw new HttpsError("not-found", "Course was not found.");
  }
  if (course.data().tenantId !== identity.token.tenantId) {
    throw new HttpsError("permission-denied", "You cannot manage courses for another institution.");
  }

  await courseRef.update({
    published: request.data.published,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: identity.uid,
  });
  return { id, published: request.data.published };
});

exports.deleteCourse = onCall(async (request) => {
  const identity = requireStaff(request);
  const id = requiredText(request.data?.id, "Course ID", 100);
  const courseRef = db.collection("courses").doc(id);
  const course = await courseRef.get();
  if (!course.exists) {
    throw new HttpsError("not-found", "Course was not found.");
  }
  if (course.data().tenantId !== identity.token.tenantId) {
    throw new HttpsError("permission-denied", "You cannot manage courses for another institution.");
  }
  await courseRef.delete();
  return { id };
});

exports.enrollInCourse = onCall(async (request) => {
  const identity = requireUser(request);
  if (identity.token.role !== "student" || typeof identity.token.tenantId !== "string") {
    throw new HttpsError("permission-denied", "Only enrolled students can join courses.");
  }

  const courseId = requiredText(request.data?.courseId, "Course ID", 150);
  const courseRef = db.collection("courses").doc(courseId);
  const course = await courseRef.get();
  if (!course.exists
    || course.data().tenantId !== identity.token.tenantId
    || course.data().published !== true) {
    throw new HttpsError("not-found", "Course was not found in your institution.");
  }

  const enrollmentRef = db.collection("enrollments").doc(`${identity.uid}_${courseId}`);
  const enrollment = await db.runTransaction(async (transaction) => {
    const existing = await transaction.get(enrollmentRef);
    if (existing.exists) {
      return { id: enrollmentRef.id, status: existing.data().status };
    }

    transaction.create(enrollmentRef, {
      studentId: identity.uid,
      courseId,
      tenantId: identity.token.tenantId,
      status: "active",
      enrolledAt: FieldValue.serverTimestamp(),
    });
    return { id: enrollmentRef.id, status: "active" };
  });

  return { ...enrollment, courseId };
});

exports.createAssignment = onCall(async (request) => {
  const identity = requireStaff(request);
  const title = requiredText(request.data?.title, "Title", 160);
  const description = requiredText(request.data?.description, "Instructions", 10000);
  const dueAt = request.data?.dueAt;
  if (dueAt != null && (!Number.isSafeInteger(dueAt) || dueAt <= Date.now())) {
    throw new HttpsError("invalid-argument", "The due date must be in the future.");
  }
  const assignment = await db.collection("assignments").add({
    tenantId: identity.token.tenantId,
    title,
    description,
    dueAt: dueAt ?? null,
    createdBy: identity.uid,
    createdAt: FieldValue.serverTimestamp(),
  });
  return { id: assignment.id };
});

exports.submitAssignment = onCall(async (request) => {
  const identity = requireUser(request);
  if (identity.token.role !== "student" || typeof identity.token.tenantId !== "string") {
    throw new HttpsError("permission-denied", "Only students can submit assignments.");
  }
  const assignmentId = requiredText(request.data?.assignmentId, "Assignment ID", 150);
  if (assignmentId.includes("/")) {
    throw new HttpsError("invalid-argument", "Assignment ID is invalid.");
  }
  const text = requiredText(request.data?.text, "Submission", 10000);
  const assignmentRef = db.collection("assignments").doc(assignmentId);
  const submissionRef = db.collection("assignmentSubmissions").doc(`${assignmentId}_${identity.uid}`);
  await db.runTransaction(async (transaction) => {
    const assignment = await transaction.get(assignmentRef);
    if (!assignment.exists || assignment.data().tenantId !== identity.token.tenantId) {
      throw new HttpsError("not-found", "Assignment was not found in your institution.");
    }
    if (assignment.data().dueAt != null && assignment.data().dueAt <= Date.now()) {
      throw new HttpsError("failed-precondition", "This assignment is past its due date.");
    }
    transaction.set(submissionRef, {
      assignmentId,
      tenantId: identity.token.tenantId,
      studentId: identity.uid,
      text,
      submittedAt: FieldValue.serverTimestamp(),
    });
  });
  return { id: submissionRef.id };
});

exports.recordAttendance = onCall(async (request) => {
  const identity = requireStaff(request);
  const courseId = requiredText(request.data?.courseId, "Course ID", 150);
  const studentId = requiredText(request.data?.studentId, "Student ID", 128);
  const date = requiredText(request.data?.date, "Date", 10);
  const status = request.data?.status;
  if (courseId.includes("/") || studentId.includes("/")) {
    throw new HttpsError("invalid-argument", "Course or student ID is invalid.");
  }
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsedDate.getTime())
    || parsedDate.toISOString().slice(0, 10) !== date) {
    throw new HttpsError("invalid-argument", "Enter a valid attendance date.");
  }
  if (!["present", "absent"].includes(status)) {
    throw new HttpsError("invalid-argument", "Attendance must be present or absent.");
  }

  const tenantId = identity.token.tenantId;
  const id = createHash("sha256").update(JSON.stringify([tenantId, courseId, studentId, date])).digest("hex");
  await db.runTransaction(async (transaction) => {
    const course = await transaction.get(db.collection("courses").doc(courseId));
    const student = await transaction.get(db.collection("users").doc(studentId));
    const enrollment = await transaction.get(db.collection("enrollments").doc(`${studentId}_${courseId}`));
    if (!course.exists || course.data().tenantId !== tenantId
      || !student.exists || student.data().tenantId !== tenantId || student.data().role !== "student"
      || !enrollment.exists || enrollment.data().tenantId !== tenantId
      || enrollment.data().studentId !== studentId || enrollment.data().courseId !== courseId
      || enrollment.data().status !== "active") {
      throw new HttpsError("not-found", "Active course enrollment was not found in your institution.");
    }
    transaction.set(db.collection("attendance").doc(id), {
      tenantId, courseId, studentId, date, status,
      courseName: course.data().name,
      recordedBy: identity.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
  return { id };
});

exports.createTimetableEntry = onCall(async (request) => {
  const identity = requireStaff(request);
  const courseId = requiredText(request.data?.courseId, "Course ID", 150);
  const day = request.data?.day;
  const start = request.data?.start;
  const end = request.data?.end;
  const location = requiredText(request.data?.location, "Location", 160);
  if (courseId.includes("/")) {
    throw new HttpsError("invalid-argument", "Course ID is invalid.");
  }
  if (!Number.isInteger(day) || day < 0 || day > 6
    || typeof start !== "string" || typeof end !== "string"
    || !/^([01]\d|2[0-3]):[0-5]\d$/.test(start)
    || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end) || start >= end) {
    throw new HttpsError("invalid-argument", "Select a valid day and a start time before the end time.");
  }
  const entry = db.collection("timetableEntries").doc();
  await db.runTransaction(async (transaction) => {
    const course = await transaction.get(db.collection("courses").doc(courseId));
    if (!course.exists || course.data().tenantId !== identity.token.tenantId) {
      throw new HttpsError("not-found", "Course was not found in your institution.");
    }
    transaction.create(entry, {
      tenantId: identity.token.tenantId,
      courseId,
      courseName: course.data().name,
      courseCode: course.data().code,
      day, start, end, location,
      createdBy: identity.uid,
      createdAt: FieldValue.serverTimestamp(),
    });
  });
  return { id: entry.id };
});

exports.deleteTimetableEntry = onCall(async (request) => {
  const identity = requireStaff(request);
  const id = requiredText(request.data?.id, "Timetable entry ID", 150);
  if (id.includes("/")) {
    throw new HttpsError("invalid-argument", "Timetable entry ID is invalid.");
  }
  const ref = db.collection("timetableEntries").doc(id);
  await db.runTransaction(async (transaction) => {
    const entry = await transaction.get(ref);
    if (!entry.exists || entry.data().tenantId !== identity.token.tenantId) {
      throw new HttpsError("not-found", "Timetable entry was not found in your institution.");
    }
    transaction.delete(ref);
  });
  return { id };
});

exports.createExam = onCall(async (request) => {
  const identity = requireStaff(request);
  const courseId = requiredText(request.data?.courseId, "Course ID", 150);
  const title = requiredText(request.data?.title, "Exam title", 160);
  const location = requiredText(request.data?.location, "Location", 160);
  const startsAt = request.data?.startsAt;
  const maxMarks = request.data?.maxMarks;
  if (courseId.includes("/")) throw new HttpsError("invalid-argument", "Course ID is invalid.");
  if (!Number.isSafeInteger(startsAt) || !Number.isFinite(new Date(startsAt).getTime()) || startsAt <= Date.now()) {
    throw new HttpsError("invalid-argument", "The exam time must be in the future.");
  }
  if (!Number.isInteger(maxMarks) || maxMarks < 1 || maxMarks > 10000) {
    throw new HttpsError("invalid-argument", "Maximum marks must be a whole number from 1 to 10000.");
  }
  const ref = db.collection("exams").doc();
  await db.runTransaction(async (transaction) => {
    const course = await transaction.get(db.collection("courses").doc(courseId));
    if (!course.exists || course.data().tenantId !== identity.token.tenantId) {
      throw new HttpsError("not-found", "Course was not found in your institution.");
    }
    transaction.create(ref, {
      tenantId: identity.token.tenantId, courseId,
      courseName: course.data().name, courseCode: course.data().code,
      title, location, startsAt, maxMarks,
      createdBy: identity.uid, createdAt: FieldValue.serverTimestamp(),
    });
  });
  return { id: ref.id };
});

exports.recordExamResult = onCall(async (request) => {
  const identity = requireStaff(request);
  const examId = requiredText(request.data?.examId, "Exam ID", 150);
  const studentId = requiredText(request.data?.studentId, "Student ID", 128);
  const marks = request.data?.marks;
  if (examId.includes("/") || studentId.includes("/") || !Number.isInteger(marks) || marks < 0) {
    throw new HttpsError("invalid-argument", "Enter a valid exam, student and whole-number mark.");
  }
  const tenantId = identity.token.tenantId;
  const id = createHash("sha256").update(JSON.stringify([tenantId, examId, studentId])).digest("hex");
  await db.runTransaction(async (transaction) => {
    const exam = await transaction.get(db.collection("exams").doc(examId));
    const student = await transaction.get(db.collection("users").doc(studentId));
    if (!exam.exists || exam.data().tenantId !== tenantId
      || !student.exists || student.data().tenantId !== tenantId || student.data().role !== "student") {
      throw new HttpsError("not-found", "Exam or student was not found in your institution.");
    }
    const enrollment = await transaction.get(db.collection("enrollments").doc(`${studentId}_${exam.data().courseId}`));
    if (!enrollment.exists || enrollment.data().tenantId !== tenantId || enrollment.data().studentId !== studentId
      || enrollment.data().courseId !== exam.data().courseId || enrollment.data().status !== "active") {
      throw new HttpsError("not-found", "Active course enrollment was not found in your institution.");
    }
    if (marks > exam.data().maxMarks) {
      throw new HttpsError("invalid-argument", "Marks cannot exceed the exam maximum.");
    }
    transaction.set(db.collection("examResults").doc(id), {
      tenantId, examId, studentId, marks,
      recordedBy: identity.uid, updatedAt: FieldValue.serverTimestamp(),
    });
  });
  return { id };
});

const assessmentKinds = new Set(["daily", "practice"]);

exports.createTrack = onCall(async (request) => {
  const identity = requireStaff(request);
  const name = requiredText(request.data?.name, "Track name", 80);
  const description = typeof request.data?.description === "string" ? request.data.description.trim().slice(0, 500) : "";
  const slug = slugify(name);
  if (!slug) {
    throw new HttpsError("invalid-argument", "Track name must include letters or numbers.");
  }
  const id = `${identity.token.tenantId}_${slug}`;
  try {
    await db.collection("tracks").doc(id).create({
      tenantId: identity.token.tenantId,
      name,
      description,
      createdBy: identity.uid,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (error) {
    if (error.code === 6 || error.code === "already-exists") {
      throw new HttpsError("already-exists", "A track with this name already exists.");
    }
    throw error;
  }
  return { id };
});

exports.selectTrack = onCall(async (request) => {
  const identity = requireUser(request);
  if (identity.token.role !== "student" || typeof identity.token.tenantId !== "string") {
    throw new HttpsError("permission-denied", "Only students can select a track.");
  }
  const trackId = requiredText(request.data?.trackId, "Track ID", 150);
  if (trackId.includes("/")) {
    throw new HttpsError("invalid-argument", "Track ID is invalid.");
  }
  const trackRef = db.collection("tracks").doc(trackId);
  const profileRef = db.collection("users").doc(identity.uid);
  await db.runTransaction(async (transaction) => {
    const track = await transaction.get(trackRef);
    if (!track.exists || track.data().tenantId !== identity.token.tenantId) {
      throw new HttpsError("not-found", "Track was not found in your institution.");
    }
    transaction.update(profileRef, { trackId });
  });
  return { trackId };
});

exports.createAssessment = onCall(async (request) => {
  const identity = requireStaff(request);
  const tenantId = identity.token.tenantId;
  const trackId = requiredText(request.data?.trackId, "Track ID", 150);
  const kind = request.data?.kind;
  const title = requiredText(request.data?.title, "Title", 160);
  const durationMinutes = request.data?.durationMinutes;
  if (trackId.includes("/") || !assessmentKinds.has(kind)) {
    throw new HttpsError("invalid-argument", "Choose a track and either a daily test or practice set.");
  }
  if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 240) {
    throw new HttpsError("invalid-argument", "Duration must be a whole number of minutes from 1 to 240.");
  }
  const publishAt = request.data?.publishAt ?? null;
  const dueAt = request.data?.dueAt ?? null;
  if (kind === "daily") {
    if (!Number.isSafeInteger(publishAt) || !Number.isSafeInteger(dueAt) || dueAt <= publishAt) {
      throw new HttpsError("invalid-argument", "Daily tests need a publish time and a later closing time.");
    }
  }

  const questions = request.data?.questions;
  if (!Array.isArray(questions) || questions.length < 1 || questions.length > 50) {
    throw new HttpsError("invalid-argument", "Add between 1 and 50 questions.");
  }
  const cleaned = questions.map((question, index) => {
    const label = `Question ${index + 1}`;
    const prompt = requiredText(question?.prompt, `${label} prompt`, 1000);
    const options = Array.isArray(question?.options)
      ? question.options.map((option) => (typeof option === "string" ? option.trim() : ""))
      : [];
    if (options.length < 2 || options.length > 6 || options.some((option) => !option || option.length > 300)) {
      throw new HttpsError("invalid-argument", `${label} needs 2 to 6 options of up to 300 characters.`);
    }
    if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex >= options.length) {
      throw new HttpsError("invalid-argument", `${label} needs one correct option.`);
    }
    const explanation = typeof question.explanation === "string" ? question.explanation.trim().slice(0, 1000) : "";
    return { prompt, options, correctIndex: question.correctIndex, explanation };
  });

  const track = await db.collection("tracks").doc(trackId).get();
  if (!track.exists || track.data().tenantId !== tenantId) {
    throw new HttpsError("not-found", "Track was not found in your institution.");
  }

  const ref = db.collection("assessments").doc();
  const batch = db.batch();
  batch.create(ref, {
    tenantId,
    trackId,
    trackName: track.data().name,
    kind,
    title,
    durationMinutes,
    publishAt: kind === "daily" ? publishAt : null,
    dueAt: kind === "daily" ? dueAt : null,
    questionCount: cleaned.length,
    questions: cleaned.map(({ prompt, options }) => ({ prompt, options })),
    createdBy: identity.uid,
    createdAt: FieldValue.serverTimestamp(),
  });
  batch.create(db.collection("assessmentKeys").doc(ref.id), {
    tenantId,
    answers: cleaned.map(({ correctIndex, explanation }) => ({ correctIndex, explanation })),
  });
  await batch.commit();
  return { id: ref.id };
});

exports.submitAssessment = onCall(async (request) => {
  const identity = requireUser(request);
  if (identity.token.role !== "student" || typeof identity.token.tenantId !== "string") {
    throw new HttpsError("permission-denied", "Only students can take assessments.");
  }
  const tenantId = identity.token.tenantId;
  const assessmentId = requiredText(request.data?.assessmentId, "Assessment ID", 150);
  if (assessmentId.includes("/")) {
    throw new HttpsError("invalid-argument", "Assessment ID is invalid.");
  }
  const answers = request.data?.answers;

  const [assessmentSnap, keySnap, studentSnap] = await Promise.all([
    db.collection("assessments").doc(assessmentId).get(),
    db.collection("assessmentKeys").doc(assessmentId).get(),
    db.collection("users").doc(identity.uid).get(),
  ]);
  if (!assessmentSnap.exists || assessmentSnap.data().tenantId !== tenantId || !keySnap.exists) {
    throw new HttpsError("not-found", "Assessment was not found in your institution.");
  }
  const assessment = assessmentSnap.data();
  if (!studentSnap.exists || studentSnap.data().trackId !== assessment.trackId) {
    throw new HttpsError("permission-denied", "This assessment belongs to a different track. Select your track first.");
  }
  if (!Array.isArray(answers) || answers.length !== assessment.questionCount
    || answers.some((answer, index) => !Number.isInteger(answer) || answer < 0 || answer >= assessment.questions[index].options.length)) {
    throw new HttpsError("invalid-argument", "Answer every question with one of its options.");
  }

  const now = Date.now();
  if (assessment.kind === "daily") {
    if (now < assessment.publishAt) {
      throw new HttpsError("failed-precondition", "This daily test is not available yet.");
    }
    if (now >= assessment.dueAt) {
      throw new HttpsError("failed-precondition", "This daily test is closed.");
    }
  }

  const key = keySnap.data().answers;
  const review = key.map((item, index) => ({
    correct: answers[index] === item.correctIndex,
    selectedIndex: answers[index],
    correctIndex: item.correctIndex,
    explanation: item.explanation,
  }));
  const score = review.filter((item) => item.correct).length;
  const attemptRef = assessment.kind === "daily"
    ? db.collection("assessmentAttempts").doc(`${assessmentId}_${identity.uid}`)
    : db.collection("assessmentAttempts").doc();
  try {
    await attemptRef.create({
      tenantId,
      assessmentId,
      studentId: identity.uid,
      trackId: assessment.trackId,
      kind: assessment.kind,
      answers,
      score,
      total: assessment.questionCount,
      submittedAt: FieldValue.serverTimestamp(),
    });
  } catch (error) {
    if (error.code === 6 || error.code === "already-exists") {
      throw new HttpsError("already-exists", "You have already submitted this daily test.");
    }
    throw error;
  }
  return {
    id: attemptRef.id,
    score,
    total: assessment.questionCount,
    review: assessment.kind === "practice" ? review : null,
  };
});

exports.setUserRole = onCall(async (request) => {
  const identity = requireUser(request);
  if (identity.token.role !== "admin" || typeof identity.token.tenantId !== "string") {
    throw new HttpsError("permission-denied", "Only an administrator can assign roles.");
  }

  const uid = requiredText(request.data?.uid, "User ID", 128);
  const role = requiredText(request.data?.role, "Role", 32);
  if (uid.includes("/")) {
    throw new HttpsError("invalid-argument", "User ID is invalid.");
  }
  if (!validRoles.has(role)) {
    throw new HttpsError("invalid-argument", "Role is not supported.");
  }

  const profileRef = db.collection("users").doc(uid);
  const profile = await profileRef.get();
  if (!profile.exists) {
    throw new HttpsError("not-found", "User profile was not found.");
  }
  const targetProfile = profile.data();
  const isPlatformAdmin = identity.token.platformAdmin === true;
  if (!isPlatformAdmin && targetProfile.tenantId !== identity.token.tenantId) {
    throw new HttpsError("permission-denied", "You cannot change roles outside your institution.");
  }

  const target = await getAuth().getUser(uid);
  if (target.customClaims?.platformAdmin === true && !isPlatformAdmin) {
    throw new HttpsError("permission-denied", "Only a platform administrator can modify a platform administrator.");
  }
  const claims = {
    role,
    tenantId: targetProfile.tenantId,
  };
  if (target.customClaims?.platformAdmin === true && isPlatformAdmin && role === "admin") {
    claims.platformAdmin = true;
  }
  await getAuth().setCustomUserClaims(uid, {
    ...claims,
  });
  await profileRef.update({ role });
  return { uid, role };
});


function requirePlatformAdmin(request) {
  const identity = requireUser(request);
  if (identity.token.platformAdmin !== true) {
    throw new HttpsError("permission-denied", "Only a platform administrator can do this.");
  }
  return identity;
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

function newJoinCode() {
  const joinCode = randomBytes(24).toString("base64url");
  return { joinCode, joinCodeHash: createHash("sha256").update(joinCode).digest("hex") };
}

function tenantIdParam(value) {
  const tenantId = requiredText(value, "Institution ID", 128);
  if (tenantId.includes("/")) {
    throw new HttpsError("invalid-argument", "Institution ID is invalid.");
  }
  return tenantId;
}

function uidParam(value) {
  const uid = requiredText(value, "User ID", 128);
  if (uid.includes("/")) {
    throw new HttpsError("invalid-argument", "User ID is invalid.");
  }
  return uid;
}

async function requireTenant(tenantId) {
  const snapshot = await db.collection("tenants").doc(tenantId).get();
  if (!snapshot.exists) {
    throw new HttpsError("not-found", "Institution was not found.");
  }
  return snapshot;
}

exports.getPlatformStats = onCall(async (request) => {
  requirePlatformAdmin(request);
  const count = async (name, filter) => {
    const base = db.collection(name);
    const snapshot = await (filter ? base.where(...filter) : base).count().get();
    return snapshot.data().count;
  };
  const [institutions, activeInstitutions, users, students, staff, courses, enrollments] = await Promise.all([
    count("tenants"),
    count("tenants", ["status", "==", "active"]),
    count("users"),
    count("users", ["role", "==", "student"]),
    count("users", ["role", "in", ["principal", "hod", "staff"]]),
    count("courses"),
    count("enrollments"),
  ]);
  return { institutions, activeInstitutions, users, students, staff, courses, enrollments };
});

exports.listInstitutions = onCall(async (request) => {
  requirePlatformAdmin(request);
  const tenants = await db.collection("tenants").limit(500).get();
  const institutions = await Promise.all(tenants.docs.map(async (tenant) => {
    const data = tenant.data();
    const users = await db.collection("users").where("tenantId", "==", tenant.id).count().get();
    return {
      id: tenant.id,
      name: data.name || tenant.id,
      status: data.status || "active",
      userCount: users.data().count,
      createdAt: data.createdAt?.toMillis?.() ?? null,
    };
  }));
  institutions.sort((a, b) => a.name.localeCompare(b.name));
  return { institutions };
});

exports.createInstitution = onCall(async (request) => {
  requirePlatformAdmin(request);
  const name = requiredText(request.data?.name, "Institution name", 120);
  const slug = slugify(name) || "institution";
  const tenantId = `${slug}-${randomBytes(4).toString("hex")}`;
  const { joinCode, joinCodeHash } = newJoinCode();
  await db.collection("tenants").doc(tenantId).create({
    name,
    status: "active",
    joinCodeHash,
    createdAt: FieldValue.serverTimestamp(),
  });
  return { id: tenantId, name, status: "active", joinCode };
});

exports.updateInstitution = onCall(async (request) => {
  requirePlatformAdmin(request);
  const tenantId = tenantIdParam(request.data?.tenantId);
  await requireTenant(tenantId);
  const updates = {};
  if (request.data?.name !== undefined) {
    updates.name = requiredText(request.data.name, "Institution name", 120);
  }
  if (request.data?.status !== undefined) {
    if (!["active", "suspended"].includes(request.data.status)) {
      throw new HttpsError("invalid-argument", "Status must be active or suspended.");
    }
    updates.status = request.data.status;
  }
  if (Object.keys(updates).length === 0) {
    throw new HttpsError("invalid-argument", "Nothing to update.");
  }
  await db.collection("tenants").doc(tenantId).update(updates);
  return { id: tenantId, ...updates };
});

exports.rotateJoinCode = onCall(async (request) => {
  requirePlatformAdmin(request);
  const tenantId = tenantIdParam(request.data?.tenantId);
  await requireTenant(tenantId);
  const { joinCode, joinCodeHash } = newJoinCode();
  await db.collection("tenants").doc(tenantId).update({ joinCodeHash });
  return { id: tenantId, joinCode };
});

exports.listPlatformUsers = onCall(async (request) => {
  requirePlatformAdmin(request);
  let query = db.collection("users");
  if (request.data?.tenantId) {
    query = query.where("tenantId", "==", tenantIdParam(request.data.tenantId));
  }
  const profiles = await query.limit(500).get();
  const disabled = new Map();
  for (let i = 0; i < profiles.docs.length; i += 100) {
    const batch = profiles.docs.slice(i, i + 100).map((doc) => ({ uid: doc.id }));
    const result = await getAuth().getUsers(batch);
    result.users.forEach((user) => disabled.set(user.uid, user.disabled));
  }
  const users = profiles.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      name: data.name || "",
      email: data.email || "",
      role: data.role || "student",
      tenantId: data.tenantId || "",
      disabled: disabled.get(doc.id) === true,
    };
  });
  users.sort((a, b) => a.name.localeCompare(b.name));
  return { users };
});

exports.createPlatformUser = onCall(async (request) => {
  requirePlatformAdmin(request);
  const name = requiredText(request.data?.name, "Name", 120);
  const email = requiredText(request.data?.email, "Email", 254).toLowerCase();
  const password = requiredText(request.data?.password, "Password", 128);
  const role = requiredText(request.data?.role, "Role", 32);
  const tenantId = tenantIdParam(request.data?.tenantId);
  if (password.length < 8) {
    throw new HttpsError("invalid-argument", "Password must be at least 8 characters.");
  }
  if (!validRoles.has(role)) {
    throw new HttpsError("invalid-argument", "Role is not supported.");
  }
  await requireTenant(tenantId);

  let user;
  try {
    user = await getAuth().createUser({ email, password, displayName: name });
  } catch (error) {
    if (error.code === "auth/email-already-exists") {
      throw new HttpsError("already-exists", "An account with that email already exists.");
    }
    if (error.code === "auth/invalid-email" || error.code === "auth/invalid-password") {
      throw new HttpsError("invalid-argument", error.message);
    }
    throw error;
  }
  await db.collection("users").doc(user.uid).create({
    name,
    email,
    role,
    tenantId,
    createdAt: FieldValue.serverTimestamp(),
  });
  await getAuth().setCustomUserClaims(user.uid, { role, tenantId });
  return { id: user.uid, name, email, role, tenantId, disabled: false };
});

exports.setUserDisabled = onCall(async (request) => {
  const identity = requirePlatformAdmin(request);
  const uid = uidParam(request.data?.uid);
  if (typeof request.data?.disabled !== "boolean") {
    throw new HttpsError("invalid-argument", "Disabled must be true or false.");
  }
  if (uid === identity.uid) {
    throw new HttpsError("failed-precondition", "You cannot disable your own account.");
  }
  await getAuth().updateUser(uid, { disabled: request.data.disabled });
  if (request.data.disabled) {
    await getAuth().revokeRefreshTokens(uid);
  }
  return { uid, disabled: request.data.disabled };
});

exports.deletePlatformUser = onCall(async (request) => {
  const identity = requirePlatformAdmin(request);
  const uid = uidParam(request.data?.uid);
  if (uid === identity.uid) {
    throw new HttpsError("failed-precondition", "You cannot delete your own account.");
  }
  try {
    await getAuth().deleteUser(uid);
  } catch (error) {
    if (error.code !== "auth/user-not-found") throw error;
  }
  await db.collection("users").doc(uid).delete();
  return { uid };
});

exports.listPlatformCourses = onCall(async (request) => {
  requirePlatformAdmin(request);
  const snapshot = await db.collection("courses").limit(500).get();
  const courses = snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      code: data.code || "",
      title: data.title || data.name || doc.id,
      tenantId: data.tenantId || "",
      published: data.published === true,
    };
  });
  courses.sort((a, b) => a.tenantId.localeCompare(b.tenantId) || a.code.localeCompare(b.code));
  return { courses };
});

exports.setPlatformCoursePublished = onCall(async (request) => {
  const identity = requirePlatformAdmin(request);
  const id = requiredText(request.data?.id, "Course ID", 150);
  if (id.includes("/") || typeof request.data?.published !== "boolean") {
    throw new HttpsError("invalid-argument", "Course ID or published status is invalid.");
  }
  const ref = db.collection("courses").doc(id);
  if (!(await ref.get()).exists) {
    throw new HttpsError("not-found", "Course was not found.");
  }
  await ref.update({
    published: request.data.published,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: identity.uid,
  });
  return { id, published: request.data.published };
});

exports.deletePlatformCourse = onCall(async (request) => {
  requirePlatformAdmin(request);
  const id = requiredText(request.data?.id, "Course ID", 150);
  if (id.includes("/")) {
    throw new HttpsError("invalid-argument", "Course ID is invalid.");
  }
  await db.collection("courses").doc(id).delete();
  return { id };
});
