const { applicationDefault, initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

const [uid, role] = process.argv.slice(2);
const roles = new Set(["platform_admin", "admin", "principal", "hod", "staff", "student", "parent"]);

if (!uid || !roles.has(role)) {
  console.error("Usage: npm run set-role -- <firebase-auth-uid> <role>");
  process.exitCode = 1;
} else {
  initializeApp({
    credential: applicationDefault(),
    projectId: process.env.GCLOUD_PROJECT,
  });
  const auth = getAuth();
  const db = getFirestore();

  Promise.all([
    auth.getUser(uid),
    db.collection("users").doc(uid).get(),
  ])
    .then(async ([user, profile]) => {
      if (!profile.exists || typeof profile.data().tenantId !== "string") {
        throw new Error("User must have an institution profile before assigning a role.");
      }
      const assignedRole = role === "platform_admin" ? "admin" : role;
      const claims = {
        role: assignedRole,
        tenantId: profile.data().tenantId,
      };
      if (role === "platform_admin") claims.platformAdmin = true;
      await auth.setCustomUserClaims(uid, claims);
      await db.collection("users").doc(uid).update({ role: assignedRole });
      console.log(`Assigned ${role} to ${uid}. Ask the user to sign out and back in.`);
    })
    .catch((error) => {
      console.error("Unable to assign role:", error.message);
      process.exitCode = 1;
    });
}
