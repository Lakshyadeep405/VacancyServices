---
name: linkedin
hosts: [linkedin.com]
---
On LinkedIn job pages:
- If redirected to `/login`, `/uas/login`, or an authwall ("Sign in to apply"), report `blocked_by = "login"` so the user can sign into LinkedIn once inside the persistent browser session.
- Prefer "Easy Apply" (`button.jobs-apply-button`, `button:has-text("Easy Apply")`).
- If the button says "Apply" and opens an external ATS tab/URL (Greenhouse, Lever, Ashby, Workday, company careers page), follow the redirected target page and fill that form.
- Inside an Easy Apply modal:
  - Fill phone/email/city if not prefilled.
  - Upload the job's tailored PDF resume via the hidden `input[type="file"]` inside the Resume step.
  - On additional questions (years of experience, notice period, CTC, relocation to Bhopal/city, work authorization), answer from the Master Profile & Answers Bank.
  - Click "Next" / "Review" through multi-step screens until the final button reads "Submit application".
- After clicking "Submit application", look for "Application sent" confirmation text.
