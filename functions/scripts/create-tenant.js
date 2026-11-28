const { randomBytes, createHash } = require("node:crypto");
const { applicationDefault, initializeApp } = require("firebase-admin/app");
const { FieldValue, getFirestore } = require("firebase-admin/firestore");

const name = process.argv.slice(2).join(" ").trim();
if (!name || name.length > 120) {
  console.error('Usage: npm run create-tenant -- "Institution name"');
  process.exitCode = 1;
} else {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const tenantId = `${slug}-${randomBytes(4).toString("hex")}`;
  const joinCode = randomBytes(24).toString("base64url");
  const joinCodeHash = createHash("sha256").update(joinCode).digest("hex");

  initializeApp({
    credential: applicationDefault(),
    projectId: process.env.GCLOUD_PROJECT,
  });

  getFirestore().collection("tenants").doc(tenantId).create({
    name,
    status: "active",
    joinCodeHash,
    createdAt: FieldValue.serverTimestamp(),
  }).then(() => {
    console.log(`Institution ID: ${tenantId}`);
    console.log(`Student join code (share securely): ${joinCode}`);
  }).catch((error) => {
    console.error("Unable to create institution:", error.message);
    process.exitCode = 1;
  });
}
