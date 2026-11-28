# Screens

Fictional Oakridge Academy data only. Every write is checked again on the server from the `X-Demo-User-Id` header. “Demo mode” in the header switches that simulated user. Email and SMS are never sent; notices are stored in the app and labeled “In-app only. No email or SMS was sent.”

School-day attendance dates use the UTC calendar. Times are shown with `Intl` in the browser locale.

## 1. Sign-in / demo entry

- **Who:** anyone. No password.
- **Shows:** Oakridge intro, five role cards (parent, student, teacher, principal, admin), and the fictional profiles for the selected role. Pending profiles (Jordan Hale) are visible and disabled.
- **Buttons:** a role card filters profiles. A profile signs in as that user and opens the dashboard. “Continue as …” appears when a session is already stored.
- **Validation:** inactive profiles cannot be selected. The API returns 403 if a pending id is sent anyway.
- **Mobile:** one column. Role cards stack. No horizontal scrolling.
- **Empty / error:** “Loading profiles…” until `/api/demo/profiles` returns. If the API is down, the list stays empty and the intro still explains demo mode.

## 2. Dashboards

Shell around every signed-in screen: left nav (icon rail under 1024px), top bar with school, “Live academic session”, Demo mode switcher, notification bell, and the current person. Under 768px the sidebar hides and a five-item bottom nav plus a More sheet (with the demo switcher) is used.

### Principal

- **Who:** Dr. Arthur Sterling.
- **Shows:** student, class, teacher, and parent counts; today’s attendance totals and a class breakdown; homework completion across published work; upcoming meetings; recent progress notes; recent announcements.
- **Buttons:** Review notices, Schedule a meeting. Counts are not charts.
- **Validation:** none on this screen. Scheduling is validated on Meetings.
- **Mobile:** stats stack to two columns, then one. Bottom nav: Overview, Meetings, Announcements, Alerts, More.
- **Empty / error:** a class with no marks shows zeros and an unmarked count. Load failure offers Try again.

### Teacher

- **Who:** a teacher, only for assigned classes. Claire Henderson is Grade 5-B. Sarah Jenkins is Grade 6-B.
- **Shows:** greeting, unmarked students, attendance counts, active homework, unanswered student questions, meetings, and a post form.
- **Buttons:** Mark attendance. Add new homework scrolls to the form. Subject chips filter the stream. View submissions opens the homework. Reply opens that student’s private thread. Post to class diary asks for confirmation, then creates the assignment and in-app notices.
- **Validation:** title at least 3 characters, instructions at least 10, class, subject, and due time required. Images must be JPG, PNG, GIF, or WEBP and at most 1 MB; a larger file is rejected before upload. Confirmation copy states that no email or SMS is sent.
- **Mobile:** the stream stacks above the form. Bottom nav: Dashboard, Homework, Attendance, Meetings, More.
- **Empty / error:** a subject filter with no rows shows an empty state. Image and form errors sit on the form.

### Student

- **Who:** the signed-in student only (Leo Miller, Maya Miller).
- **Shows:** attendance today, published homework and the student’s own status, timetable, latest progress note, announcements, private message counts.
- **Buttons:** Open on a homework row. Read note.
- **Validation:** none here. Completing homework is on the detail screen.
- **Mobile:** timetable and announcements move under the list. Bottom nav: My day, Homework, Attendance, Alerts, More.
- **Empty / error:** “You are caught up” when nothing is open. “No progress notes yet” when the teacher has not written one.

### Parent

- **Who:** a parent, only for children with an **active** guardian link. Sarah Miller sees Leo and Maya. Mark Miller’s link is `needs_review`, so he is not a sign-in profile and cannot read Leo.
- **Shows:** child switcher, today’s attendance, open homework, latest note, next meeting, bulletins. Class announcements follow the selected child. School announcements stay visible.
- **Buttons:** child pills change `studentId` and reload. Respond goes to Meetings. Open diary item and Open announcements.
- **Validation:** choosing a child the account is not linked to is rejected by the API with 403.
- **Mobile:** pills wrap. Cards stack in the same order as the parent phone layout. Bottom nav: Diary, Homework, Meetings, Alerts, More.
- **Empty / error:** no linked child shows an empty explanation. No meeting shows “No meeting invitation”.

### Admin

- **Who:** Alex Vance.
- **Shows:** user, class, pending-account, and review-link counts, plus the latest audit rows. No attendance marks and no progress-note text.
- **Buttons:** Manage users opens the admin console.
- **Mobile:** stats stack. Bottom nav: Overview, People & classes, Announcements, Alerts, More.
- **Empty / error:** zero pending accounts still shows the count as 0.

## 3. Homework list and detail

- **Who:** teacher (assigned classes), student (own class), parent (linked child’s class), principal (published and archived, aggregates only). Admin receives 403.
- **List shows:** title, class, subject, due label, lifecycle or the viewer’s own status. Teachers and the principal also see completion counts. Search, subject, status, and lifecycle filters.
- **Detail shows:** instructions, image if one was stored, and the private thread when the viewer is allowed to see it. Teachers and the principal see every student’s status. Principals do not see thread text.
- **Buttons:** Mark complete (student, with confirmation). Flag (teacher, reason required, confirmation via the dialog). Send on the thread (student, or teacher inside one student’s thread). Parents can read and cannot post.
- **Validation:** comment at least 2 characters. Flag reason at least 3. Students who pass another student’s id get 403. Drafts are hidden from families.
- **Mobile:** filters stack. Submission rows stack. The thread sits under the instructions.
- **Empty / error:** “No homework matches”. A missing id is a not-found error with Try again.

## 4. Attendance

- **Who writes:** the assigned teacher only.
- **Who reads:** that teacher, the principal (read-only roster), the student (own history), linked parents (that child’s history). Admin gets 403 on read and write.
- **Roster shows:** present, absent, late, excused, and unmarked counts; each student; active guardian names (no phone numbers); status buttons; a note.
- **Buttons:** status filters. Mark all present (teacher). Save attendance opens a confirmation that names the in-app-only delivery, then writes an audit row. Absent or late **changes** notify linked parents in the app.
- **History shows:** date, class, status text, and note. No edit controls.
- **Validation:** every student in the payload must be in the class. The date must be `YYYY-MM-DD`. At least one mark is required.
- **Mobile:** each student is a stacked card, not a wide table. Bottom nav keeps Attendance one tap away for teachers.
- **Empty / error:** “No students in this filter”. “No attendance yet” on a history with no rows. A teacher opening another class is 403.

## 5. Progress list and detail

- **Who reads:** the student (own notes), linked parents, the teacher of that class, the principal. Admin is 403.
- **Who writes:** the teacher of the student’s class. Only the author can edit.
- **Shows:** subject, student, teacher, class, body, timestamp. Search. Teachers can filter by student in the selected class.
- **Buttons:** Open. Write a note (teacher) with class and student selects. Edit note on the detail page for the author.
- **Validation:** subject at least 2 characters, body at least 10. A teacher cannot write for a class they are not assigned to (403). Saving notifies the student and active guardians in the app.
- **Mobile:** the composer stacks under the list.
- **Empty / error:** “No notes yet”. Another student’s note id returns 403.

## 6. Meetings

- **Who:** principal and assigned teachers schedule. The invited parent accepts or declines. The student can read meetings about them. Admin is 403.
- **Shows:** title, student, teacher, parent, time, place, agenda, response. Search and response filter. Delivery label.
- **Buttons:** Download calendar file (a real `.ics` file, not a Google API call). Accept and Decline (parent, confirmation). Send invitation (principal or teacher).
- **Validation:** end after start; parent must have an active link; teacher must be assigned to the student’s class; a teacher can only schedule as themselves. Response is `accepted` or `declined`.
- **Mobile:** the form stacks under the list. Bottom nav includes Meetings for parents, teachers, and the principal.
- **Empty / error:** “No meetings”. A parent cannot respond to someone else’s invitation (403).

## 7. Announcements

- **Who reads:** school notices for every signed-in role; class notices for that class’s teacher, students, linked parents, and the principal. Admin can read.
- **Who posts:** principal (school or class, and may require acknowledgment); teacher (own class only).
- **Shows:** title, body, author, audience, time, and whether an acknowledgment is still needed.
- **Buttons:** Publish notice. Review & acknowledge (parent, on a notice that requires it).
- **Validation:** title at least 3, body at least 10, class required for class scope. Acknowledgment needs all three statements checked and a typed name of at least 3 characters. The dialog says this is not a legal e-sign service.
- **Mobile:** cards stack. The acknowledgment dialog fits the viewport and scrolls inside the page overlay.
- **Empty / error:** “No notices”.

## 8. Notifications

- **Who:** the signed-in user, only their own rows.
- **Shows:** title, body, time, read or unread, and the simulated-delivery label. The bell shows an unread count and the six newest items. This page is the full list.
- **Buttons:** a row marks that item read and follows its link. Mark all read.
- **Validation:** marking another user’s notification is 404.
- **Mobile:** the bell stays in the header. Alerts is on the bottom nav for student, parent, principal, and admin.
- **Empty / error:** “You are caught up” in the drawer. “No notifications” on the page.

## 9. Admin users, classes, and links

- **Who:** admin only. Other roles see “Admin only”.
- **People:** search, role, and status filters; email; links; Activate or Deactivate. Deactivate asks for confirmation and cannot target the signed-in admin. Create account asks for name, email, role, status, and a class when the role is student.
- **Links:** assign or remove a teacher, optionally as homeroom lead; create a guardian link (defaults to needs review); Mark active on links waiting for review.
- **School:** school name, academic year, term, and class name/room.
- **Audit:** action, actor, time, and JSON detail for admin changes, attendance saves, and demo resets.
- **Validation:** duplicate email, unknown class, linking two non-matching roles, and a duplicate teacher assignment are 400. These actions are audited.
- **Mobile:** tabs wrap. Person rows stack. Bottom nav opens People & classes.
- **Empty / error:** “No links are waiting.” API errors stay above the tabs.

## 10. Profile and preferences

- **Who:** the signed-in user.
- **Shows:** name, role, email, time-format preference, and the UTC school-day note.
- **Buttons:** Save preferences. Reset demo data (confirmation, then the seed roster replaces the database and an audit row is added). Sign out.
- **Validation:** time style must be short, medium, or long.
- **Mobile:** the two cards stack. Reset remains a full-width danger button.
- **Empty / error:** a failed reset leaves the current data and shows the API message.

## 11. Shared states

- **Loading:** skeleton bars with `aria-busy` on dashboards, lists, and the first shell load.
- **Empty:** each list has a title and a sentence saying what would appear.
- **Success:** a toast (and sometimes a green banner) after post, save, acknowledge, reset, and preference changes. Toasts can be dismissed.
- **Error:** red text on a form, or a banner with Try again on a failed load. Permission failures use the API’s sentence (for example, “Only the assigned teacher can change this attendance.”).
- **Not found:** unknown routes show “Page not found” inside the shell. Unknown API ids return 404.
