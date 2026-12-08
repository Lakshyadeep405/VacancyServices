---
name: internshala
hosts: [internshala.com]
---
On Internshala job/internship detail pages:
- Look for the main "Apply now" button (`#easy_apply_button`, `.apply_now_btn`, `button:has-text("Apply now")`, or `a:has-text("Apply now")`).
- If clicking "Apply now" opens a login modal or redirects to `/login` or `/registration/student`, stop with `blocked_by = "login"` so the user can sign in once in the saved browser profile.
- Once logged in, Internshala shows either:
  1. A review modal ("Your resume" -> "Proceed to application" button), OR
  2. Screening questions (`textarea` fields for "Why should you be hired for this role?", availability, relevant projects, relocation/Bhopal confirmation, custom resume upload input `input[type="file"]`).
- Answer every screening question concisely using the tailored cover letter / candidate's real projects & skills from the Master Profile, never inventing experience.
- If a custom resume upload option (`input[type="file"]`) is shown, upload the tailored PDF resume for this job.
- The final submit control is `#submit` or `button[type="submit"]:has-text("Submit")` or `input[type="submit"]`.
- After submitting, Internshala redirects or shows a modal reading "Application submitted" / "Your application has been submitted".
