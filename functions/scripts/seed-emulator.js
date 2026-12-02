const { createHash, randomBytes } = require("node:crypto");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { FieldValue, getFirestore } = require("firebase-admin/firestore");

process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST ||= "127.0.0.1:9099";

const email = process.env.SEED_ADMIN_EMAIL || "admin@poeage.test";
const password = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";
const testPassword = process.env.SEED_TEST_PASSWORD || "Test@12345";
const tenantId = "demo-institution";
const joinCode = randomBytes(24).toString("base64url");
const testAccounts = [
  { role: "principal", label: "Institution Admin", email: "institution-admin@poeage.test", name: "Local Institution Admin" },
  { role: "hod", label: "Branch Admin", email: "branch-admin@poeage.test", name: "Local Branch Admin" },
  { role: "staff", label: "Instructor", email: "instructor@poeage.test", name: "Local Instructor" },
  { role: "student", label: "Student", email: "student@poeage.test", name: "Local Student", department: "cse" },
  { role: "parent", label: "Parent", email: "parent@poeage.test", name: "Local Parent" },
];
const departments = [
  { code: "CSE", name: "Computer Science & Engineering", head: "Local HOD", description: "Programming, data and software engineering" },
  { code: "ECE", name: "Electronics & Communication", head: "", description: "Circuits, embedded systems and communication" },
  { code: "MECH", name: "Mechanical Engineering", head: "", description: "Design, CAD and manufacturing" },
  { code: "CIVIL", name: "Civil Engineering", head: "", description: "Structures, surveying and BIM" },
];

initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-poeage" });

async function main() {
  const auth = getAuth();
  const db = getFirestore();

  await db.collection("tenants").doc(tenantId).set({
    name: "Local Institution",
    status: "active",
    joinCodeHash: createHash("sha256").update(joinCode).digest("hex"),
    createdAt: FieldValue.serverTimestamp(),
  });

  let user;
  try {
    user = await auth.getUserByEmail(email);
    await auth.updateUser(user.uid, { password });
  } catch (error) {
    if (error.code !== "auth/user-not-found") throw error;
    user = await auth.createUser({ email, password, displayName: "Local Admin", emailVerified: true });
  }

  await db.collection("users").doc(user.uid).set({
    name: "Local Admin",
    email,
    role: "admin",
    tenantId,
    createdAt: FieldValue.serverTimestamp(),
  });
  await auth.setCustomUserClaims(user.uid, { role: "admin", tenantId, platformAdmin: true });

  for (const department of departments) {
    await db.collection("departments").doc(`${tenantId}_${department.code.toLowerCase()}`).set({
      tenantId, ...department, createdBy: user.uid, createdAt: FieldValue.serverTimestamp(),
    });
  }

  for (const account of testAccounts) {
    let testUser;
    try {
      testUser = await auth.getUserByEmail(account.email);
      await auth.updateUser(testUser.uid, { password: testPassword });
    } catch (error) {
      if (error.code !== "auth/user-not-found") throw error;
      testUser = await auth.createUser({ email: account.email, password: testPassword, displayName: account.name, emailVerified: true });
    }
    const accountDepartment = departments.find((item) => item.code.toLowerCase() === account.department);
    await db.collection("users").doc(testUser.uid).set({
      name: account.name,
      email: account.email,
      role: account.role,
      tenantId,
      ...(accountDepartment ? { department: accountDepartment.name, departmentId: `${tenantId}_${accountDepartment.code.toLowerCase()}` } : {}),
      createdAt: FieldValue.serverTimestamp(),
    });
    await auth.setCustomUserClaims(testUser.uid, { role: account.role, tenantId });
  }

  const starterTracks = [
    { name: "Coding", description: "Programming fundamentals and practice", questions: [
      { prompt: "Which keyword declares a binding that cannot be reassigned in JavaScript?", options: ["var", "let", "const", "static"], correctIndex: 2, explanation: "const creates a binding that cannot be reassigned." },
      { prompt: "What does Array.prototype.map return?", options: ["A new array of transformed items", "The original array, mutated", "A single number", "undefined"], correctIndex: 0, explanation: "map returns a new array and leaves the original unchanged." },
    ] },
    { name: "Mechanical CAD", description: "Mechanical drawing and CAD modelling", questions: [
      { prompt: "In CAD, what is a constraint?", options: ["A rule that limits geometry relationships", "A file format", "A printer setting", "A colour layer"], correctIndex: 0, explanation: "Constraints control how sketch geometry relates, such as parallel or tangent." },
      { prompt: "Which drawing view shows front, top and side views as standard orthographic projections?", options: ["Isometric", "Orthographic projection", "Perspective", "Exploded view"], correctIndex: 1, explanation: "Orthographic projection presents separate aligned views." },
    ] },
    { name: "AutoCAD", description: "AutoCAD commands and 2D drafting", questions: [
      { prompt: "Which AutoCAD command draws a straight line segment?", options: ["LINE", "CIRCLE", "TRIM", "HATCH"], correctIndex: 0, explanation: "LINE creates straight line segments." },
      { prompt: "Which command removes part of an object beyond a cutting edge?", options: ["OFFSET", "TRIM", "EXTEND", "ARRAY"], correctIndex: 1, explanation: "TRIM removes the portion of objects beyond a cutting edge." },
    ] },
    { name: "VLSI Design Engineering", description: "Digital and VLSI design fundamentals", questions: [
      { prompt: "What does CMOS stand for?", options: ["Complementary Metal-Oxide-Semiconductor", "Common Metal Oxide Silicon", "Complex Mixed Output Circuit System", "Central Memory Operating Chip"], correctIndex: 0, explanation: "CMOS is Complementary Metal-Oxide-Semiconductor technology." },
      { prompt: "What does RTL describe in digital design?", options: ["Register-Transfer Level description", "Real-Time Logic analyser", "Routing Table Layout", "Radio Transmission Link"], correctIndex: 0, explanation: "RTL models data transfers between registers and logic." },
    ] },
    { name: "Electronics & Embedded", description: "Circuits, components and embedded basics", questions: [
      { prompt: "What is the SI unit of electrical resistance?", options: ["Ohm", "Farad", "Henry", "Tesla"], correctIndex: 0, explanation: "Resistance is measured in ohms." },
      { prompt: "Which component stores electrical charge?", options: ["Capacitor", "Resistor", "Diode", "Transistor"], correctIndex: 0, explanation: "Capacitors store charge in an electric field." },
    ] },
    { name: "Civil CAD & BIM", description: "Civil drafting and building information modelling", questions: [
      { prompt: "What does BIM stand for?", options: ["Building Information Modeling", "Basic Infrastructure Mapping", "Built-in Material Index", "Bridge Inspection Method"], correctIndex: 0, explanation: "BIM is Building Information Modeling." },
      { prompt: "What does a site plan show?", options: ["The layout of a property and its structures", "Staff salaries", "Circuit diagrams", "Material delivery schedules"], correctIndex: 0, explanation: "A site plan shows the property layout and the structures on it." },
    ] },
  ];
  for (const item of starterTracks) {
    const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const trackDocId = `${tenantId}_${slug}`;
    await db.collection("tracks").doc(trackDocId).set({
      tenantId, name: item.name, description: item.description, createdBy: user.uid, createdAt: FieldValue.serverTimestamp(),
    });
    const assessmentId = `${trackDocId}_starter-practice`;
    await db.collection("assessments").doc(assessmentId).set({
      tenantId, trackId: trackDocId, trackName: item.name, kind: "practice", title: `${item.name} starter practice`,
      durationMinutes: 10, publishAt: null, dueAt: null, questionCount: item.questions.length,
      questions: item.questions.map(({ prompt, options }) => ({ prompt, options })),
      createdBy: user.uid, createdAt: FieldValue.serverTimestamp(),
    });
    await db.collection("assessmentKeys").doc(assessmentId).set({
      tenantId, answers: item.questions.map(({ correctIndex, explanation }) => ({ correctIndex, explanation })),
    });
  }

  console.log("Local emulator data ready.");
  console.log(`Sign in as "Super Admin" with ${email} / ${password}`);
  for (const account of testAccounts) {
    console.log(`Sign in as "${account.label}" with ${account.email} / ${testPassword}`);
  }
  console.log(`Student registration join code: ${joinCode}`);
}

main().catch((error) => {
  console.error("Seeding failed:", error.message);
  process.exitCode = 1;
});
