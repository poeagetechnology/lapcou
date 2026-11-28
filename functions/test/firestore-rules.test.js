const assert = require("node:assert/strict");
const { before, test } = require("node:test");

const projectId = process.env.GCLOUD_PROJECT || "demo-poeage-rules";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";

const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

const app = initializeApp({ projectId });
const auth = getAuth(app);
const db = getFirestore(app);
const documentApi = `http://127.0.0.1:8080/v1/projects/${projectId}/databases/(default)/documents`;
const accessTokens = {};

async function createToken(uid, claims) {
  await auth.createUser({ uid });
  await auth.setCustomUserClaims(uid, claims);
  const customToken = await auth.createCustomToken(uid);
  const response = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake-api-key",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: customToken, returnSecureToken: true }),
    },
  );
  const responseBody = await response.text();
  assert.equal(response.status, 200, responseBody);
  const result = JSON.parse(responseBody);
  return result.idToken;
}

async function readDocument(path, token) {
  return fetch(`${documentApi}/${path}`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

async function writeDocument(path, token, body, updateMask) {
  const suffix = updateMask ? `?updateMask.fieldPaths=${encodeURIComponent(updateMask)}` : "";
  return fetch(`${documentApi}/${path}${suffix}`, {
    method: "PATCH",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

before(async () => {
  accessTokens.studentA = await createToken("student-a", { role: "student", tenantId: "tenant-a" });
  accessTokens.studentB = await createToken("student-b", { role: "student", tenantId: "tenant-b" });
  accessTokens.staffA = await createToken("staff-a", { role: "staff", tenantId: "tenant-a" });
  accessTokens.platformAdmin = await createToken("platform-admin", {
    role: "admin",
    tenantId: "tenant-a",
    platformAdmin: true,
  });

  const batch = db.batch();
  batch.set(db.doc("users/student-a"), { tenantId: "tenant-a", role: "student", name: "Student A" });
  batch.set(db.doc("users/student-b"), { tenantId: "tenant-b", role: "student", name: "Student B" });
  batch.set(db.doc("courses/published-a"), { tenantId: "tenant-a", published: true, name: "Published A" });
  batch.set(db.doc("courses/draft-a"), { tenantId: "tenant-a", published: false, name: "Draft A" });
  batch.set(db.doc("courses/published-b"), { tenantId: "tenant-b", published: true, name: "Published B" });
  batch.set(db.doc("enrollments/enrollment-a"), { tenantId: "tenant-a", studentId: "student-a", courseId: "published-a" });
  batch.set(db.doc("enrollments/enrollment-b"), { tenantId: "tenant-b", studentId: "student-b", courseId: "published-b" });
  batch.set(db.doc("contentProgress/progress-a"), { tenantId: "tenant-a", userId: "student-a", percentage: 40 });
  batch.set(db.doc("contentProgress/progress-b"), { tenantId: "tenant-b", userId: "student-b", percentage: 70 });
  await batch.commit();
});

test("students can read published courses only within their institution", async () => {
  assert.equal((await readDocument("courses/published-a", accessTokens.studentA)).status, 200);
  assert.equal((await readDocument("courses/draft-a", accessTokens.studentA)).status, 403);
  assert.equal((await readDocument("courses/published-b", accessTokens.studentA)).status, 403);
  assert.equal((await writeDocument("courses/new-course", accessTokens.studentA, {
    fields: { tenantId: { stringValue: "tenant-a" }, published: { booleanValue: true } },
  })).status, 403);
});

test("staff can read same-tenant drafts but cannot cross institution boundaries", async () => {
  assert.equal((await readDocument("courses/draft-a", accessTokens.staffA)).status, 200);
  assert.equal((await readDocument("courses/published-b", accessTokens.staffA)).status, 403);
});

test("users and enrollment records are private to the owning student and institution", async () => {
  assert.equal((await readDocument("users/student-a", accessTokens.studentA)).status, 200);
  assert.equal((await readDocument("users/student-b", accessTokens.studentA)).status, 403);
  assert.equal((await readDocument("enrollments/enrollment-a", accessTokens.studentA)).status, 200);
  assert.equal((await readDocument("enrollments/enrollment-b", accessTokens.studentA)).status, 403);
});

test("course progress cannot be read or written across institution boundaries", async () => {
  assert.equal((await readDocument("contentProgress/progress-a", accessTokens.studentA)).status, 200);
  assert.equal((await readDocument("contentProgress/progress-b", accessTokens.studentA)).status, 403);
  assert.equal((await writeDocument("contentProgress/progress-a", accessTokens.studentA, {
    fields: { percentage: { integerValue: "101" } },
  }, "percentage")).status, 403);
});

test("platform administrators can read across institutions", async () => {
  assert.equal((await readDocument("courses/published-b", accessTokens.platformAdmin)).status, 200);
  assert.equal((await readDocument("users/student-b", accessTokens.platformAdmin)).status, 200);
});
