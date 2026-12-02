
  # Develop professional project

  This is a code bundle for Develop professional project. The original project is available at https://www.figma.com/design/ivwTkTpsxlwPWgJmjY5BzW/Develop-professional-project.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.

  ## Firebase setup

  1. Create a Firebase project, register a web app, enable Email/Password authentication, and create a Firestore database.
  2. Copy `.env.example` to `.env.local` and add the Firebase web app configuration.
  3. Install Cloud Functions dependencies with `npm install --prefix functions`.
  4. Authenticate the Firebase CLI with `npx firebase-tools login`.
  5. Deploy the backend and database rules/indexes with `npx firebase-tools deploy --project <project-id> --only functions,firestore`.
  6. Start the frontend with `npm run dev`.

  Cloud Functions deployment requires a Firebase project on the Blaze plan. The functions create institution-scoped student profiles, validate course create/delete and enrollment operations, and assign roles using trusted custom claims. Public registration requires an institution join code and only creates student accounts; staff and administrator roles must be assigned by an administrator.

  To create an institution, authenticate the Firebase Admin SDK with Google Application Default Credentials, then run `npm run create-tenant -- "Institution name"` from the `functions` directory. Share the generated join code securely. A user must first register with that code; then an operator can assign the first platform administrator with `npm run set-role -- <firebase-auth-uid> platform_admin`. For normal institution roles, use `npm run set-role -- <firebase-auth-uid> <role>`. Users must sign out and back in after a role change for their token claims to refresh.

  For local integration, set `VITE_USE_FIREBASE_EMULATORS=true` in `.env.local`, run `npm run emulators`, then in a second terminal `npm run emulators:seed`. Sign in as **Super Admin** with `admin@poeage.test` / `Admin@12345`. The seed also creates one test account per login role with password `Test@12345` (local emulator only): `institution-admin@poeage.test`, `branch-admin@poeage.test`, `instructor@poeage.test`, `student@poeage.test` and `parent@poeage.test`. Override the test password with `SEED_TEST_PASSWORD`. The seed command prints a student registration join code. Emulator data resets when the emulators stop; run the seed command again after a restart. Set `VITE_USE_FIREBASE_EMULATORS=false` to use the live Firebase project.

  Without Firebase configuration, sign-in and backend operations are unavailable.

  The student directory listens to registered student profiles in the current institution. Course publication and enrollment also use live Firebase data. Deploy `firestore.indexes.json` with the Firestore configuration when updating a live project.

  Staff can create institution-wide written assignments; students can submit and update responses before the optional due date. Staff can read submissions. These records update in real time.

  Staff can record or correct one present/absent attendance status per enrolled student, course and date. Students can see their own records and attendance percentage in real time. Multiple sessions of the same course on one date are not tracked separately.

  Staff can add and remove recurring weekly course sessions. Students see sessions for their active enrollments; timetable records are readable by institution members. Times are displayed as entered, without time-zone conversion, and schedule conflicts are not detected.

  Staff can schedule exams and manually record or correct whole-number results for enrolled students. Results are immediately visible to the student. Exam schedules are readable by institution members. Online exam-taking, grading workflows and result release controls are not implemented.

  Staff can create department tracks (for example Coding, Mechanical CAD, AutoCAD, VLSI Design Engineering) and publish two kinds of assessments: timed daily tests with an opening and closing window and one attempt per student, and practice sets with unlimited attempts. Students select their track, see only that track's tests, and receive scores immediately. Answer keys are never sent to students before submission; daily-test answers and explanations become readable after the test closes, and practice explanations are shown right after submission.

  The seed command also adds starter tracks and short practice sets for local testing. Real curricula, lessons and question banks must be entered by the institution, and daily tests should be scheduled in advance using their opening and closing times.

  Institution staff (Institution Admin, Branch Admin and Instructors) manage **Departments** from the sidebar. Once an institution has departments, students must pick one when they register, and the registration form loads the list after the institution join code is entered. Department names changed later are propagated to the students already in them, and a department that still has students or pending applications cannot be deleted. The local seed adds four sample departments.

  Prospective students can apply without an account at `/apply` using the institution join code, choosing a preferred department. Staff review applications under **Admissions**. Approving one creates the student account in the chosen department and shows a one-time temporary password that staff must share securely with the applicant (the student can also use "Forgot password"). Rejecting records the decision without creating an account. Run `npm run test:firebase-admissions` to test departments and admissions against the emulators. The public application endpoints have no rate limiting or App Check yet; add them before accepting applications from the open internet.

  The student dashboard shows live enrolled-course, attendance, assignment, timetable and upcoming-exam information; it does not calculate GPA or fees.

  Staff and institution administrators see live institution-wide student, course, assignment and exam totals, plus today's timetable. The overview is not filtered by instructor or department.

  The staff directory shows institution staff profiles. Administrators can assign a registered user's role from that screen; users must sign out and back in to refresh their access.

  To test registration, the live student directory, course publishing, enrollment, timetable, attendance, exams and assignment submission locally, stop any running emulators and run `npm run test:firebase-workflow`. The test uses an isolated demo institution and removes its test data.

  Fees, the parent dashboard and several other screens are not yet connected to complete backend workflows. Local emulator data is separate from the live Firebase project and is lost when the emulators stop.
  