# Student Diary

A pitch-ready diary for the fictional **Oakridge Academy, Lahore**. Parents get one calm timeline per child. Teachers mark attendance in a few taps. Principals see who has read a circular.

This branch replaces the earlier Cloudflare Worker and D1 app. The live stack is **Firebase Auth, Firestore, and Hosting** on project `schooldiary-cd899`. There are no Cloud Functions, so it fits the free Spark plan. Homework photos are compressed in the browser and stored on the homework document. Cloud Storage is documented as an optional upgrade after a Blaze plan, because new `*.firebasestorage.app` buckets require Blaze.

## What is real and what is simulated

**Real**

- Email/password Auth for five demo people. The header switcher signs out and signs in again, so Firestore rules see that user.
- Role, classes, and child links live on `users/{uid}`. Only an admin can change them. A one-time bootstrap lets `npm run seed` create the first admin with the client SDK.
- Teachers write attendance and notes only for assigned classes. Students see their own records. Parents see linked children. An admin cannot write attendance or notes unless the write is an import or demo reset (`importBatch: true`).
- Photos: the original file must be an image under 1 MB. The app compresses it to a JPEG data URL under about 600 KB. Rules reject anything else.
- The notification inbox updates from Firestore.

**Simulated**

- Email, SMS, and WhatsApp. Every notice says “In-app only. No email, SMS, or WhatsApp was sent.”
- The signature modal stores a typed name. It is not a legal e-sign product.
- One shared fictional school.

## Demo personas

Password for every persona: `OakridgeDemo!26`

| Person | Role | Email |
| --- | --- | --- |
| Parveen Akhtar | Principal | parveen.akhtar@oakridge.test |
| Imran Qureshi | Admin | imran.qureshi@oakridge.test |
| Tahira Malik | Teacher, Grade 5-B | tahira.malik@oakridge.test |
| Saad Khan | Student, Grade 5-B | saad.khan@oakridge.test |
| Ayesha Siddiqui | Parent of Saad (5-B) and Zara (7-A) | ayesha.siddiqui@oakridge.test |

The roster has 6 classes and 72 fictional students. Grade 5-B is unmarked today so Tahira can take attendance live.

## 3-minute pitch

1. Persona launcher, with the amber demo banner.
2. Tahira: Mark all present, tap Saad to Late and Ali to Absent, then Save & notify parents.
3. Post homework with a photo under 1 MB.
4. Ayesha: switch Saad and Zara, then sign the midterm circular.
5. Saad: read the private reply and mark the task complete (confetti).
6. Parveen: count-up KPIs, heatmap, read bar, schedule a meeting.
7. Imran: import wizard. Try `public/templates/students-with-errors.csv`. Toggle dark mode. Press Ctrl+K.

## Local setup

Node.js 22 and a JDK (the Firestore emulator needs Java).

```bash
npm ci
cp .env.example .env
npm run emulators
```

In another terminal, while the emulators are running:

```bash
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 npm run seed
npm run dev
```

Open http://127.0.0.1:5173. `.env` should set `VITE_USE_EMULATORS=true`. Emulators are used only when Vite is in dev mode, so a production build never points at them.

```bash
npm test
npm run typecheck
npm run build
```

`npm run build` typechecks and writes `dist/`. The public web config is already in `.env.production` and `src/lib/firebaseConfig.ts`.

## Seed from a normal machine

`npm run seed` uses the Firebase **client** SDK. It does not need a service account.

Needs:

1. Email/Password sign-in enabled in the Firebase console (Authentication → Sign-in method).
2. Firestore created in the console (Native mode).
3. Network access to `schooldiary-cd899`. No other env vars.

The script creates the five demo accounts if they do not exist, signs in as Imran, writes a one-time `meta/bootstrap` document, then loads the fictional school. Run it again any time to replace the diary. Existing demo passwords must still be `OakridgeDemo!26`.

Against the emulator, set both host variables shown above before `npm run seed`.

Imran’s page has **Reset demo data**. It rewrites Firestore under the rules and keeps the Auth accounts.

## Deploy

From a machine that is logged into Firebase as an owner of `schooldiary-cd899`:

```bash
npm ci
npm run build
npx firebase login
npx firebase deploy --only firestore:rules,firestore:indexes,hosting --project schooldiary-cd899
npm run seed
```

Console steps before the first seed:

- Authentication → Sign-in method → enable Email/Password.
- Firestore Database → create the database.

Do not enable Cloud Storage for this deploy. New Storage buckets on `*.firebasestorage.app` require the Blaze plan. `storage.rules` is in the repo only as the upgrade path: after Blaze, add a `storage` block to `firebase.json`, deploy those rules, and switch `createHomework` back to `uploadBytes` if you want files outside the 1 MiB Firestore document limit.

## Excel import

Admin → Import. Templates are in `public/templates/` for classes, teachers, students, parents, and attendance. The wizard maps columns, marks invalid cells, and writes valid rows in a batch. Attendance imports set `importBatch`, which is the only way an admin can write attendance. “Create demo logins” uses a second Firebase app so Imran stays signed in. Those logins use `OakridgeDemo!26`.

## Rules tests

`tests/rules.test.ts` checks:

- a student cannot read another student’s note
- a parent can read only linked children
- an admin cannot write attendance or notes without `importBatch`
- a teacher cannot mark another class or read its notes
- a homework thread is hidden from an unlinked parent
- image data URLs must be images under the stored size limit
- the first signed-in user can bootstrap the admin profile once
