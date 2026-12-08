-- SQL script to insert clean Bhopal jobs into Supabase
-- Run this in Supabase Dashboard -> SQL Editor to populate the database directly.

INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Administration Executive', 'Administration Executive', 'Bhopal', '', 'https://internshala.com/job/detail/administration-executive-job-in-bhopal-at-indo-european-chamber-of-commerce-industry1792392608', 'internshala', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Administration Executive', 'Administration Executive', 'Bhopal', '', 'https://internshala.com/job/detail/administration-executive-job-in-bhopal-at-lso-legal-private-limited1793255154', 'internshala', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Operations Manager', 'Operations Manager', 'Bhopal', '', 'https://internshala.com/job/detail/operations-manager-job-in-bhopal-at-motifs-blings1793356815', 'internshala', 'Operations & HR', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Academic Associate (Home Tutor)', 'Academic Associate (Home Tutor)', 'Bhopal', '', 'https://internshala.com/job/detail/academic-associate-home-tutor-job-in-bhopal-at-naitikata-edutech1793363259', 'internshala', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Digital Marketing Executive', 'Digital Marketing Executive', 'Bhopal', '', 'https://internshala.com/job/detail/digital-marketing-executive-job-in-bhopal-at-cosmesi-global-opc-private-limited1792736929', 'internshala', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Sales Executive (Freshers Welcome)', 'Sales Executive (Freshers Welcome)', 'Gorakhpur, Bhopal, Allahabad', '', 'https://internshala.com/job/detail/fresher-sales-executive-freshers-welcome-job-in-multiple-locations-at-planetspark1793880618', 'internshala', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Marketing Executive', 'Marketing Executive', 'Bhopal, Kanpur, Banarasi Gopalpur', '', 'https://internshala.com/job/detail/marketing-executive-job-in-multiple-locations-at-netlarx1792657839', 'internshala', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Human Resources (HR) Associate', 'Human Resources (HR) Associate', 'Faridabad, Indore, Bhopal, Jaipur, Noida, Rajasthan, Delhi, Gujarat, Haryana', '', 'https://internshala.com/job/detail/fresher-human-resources-hr-associate-job-in-multiple-locations-at-budding-mariners1794295271', 'internshala', 'Operations & HR', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Career Counselor / Job Readiness Trainer', 'Career Counselor / Job Readiness Trainer', 'Bhopal', '', 'https://internshala.com/job/detail/career-counselor-job-readiness-trainer-job-in-bhopal-at-lawtech1794283461', 'internshala', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Management Trainee – Marketing & Sales', 'Management Trainee – Marketing & Sales', 'Chandigarh, Dehradun, Delhi, Ghaziabad, Gurgaon, Kanpur, Sonipat, Coimbatore, Indore, Mysuru, Patna, Ranchi, Bhopal, Pimpri-Chinchwad, Kolkata, Bhubaneswar, Chennai, Cuttack, Guwahati, Jodhpur, Ludhiana, Madurai, Pune, Hyderabad, Thane, Mumbai, Ernakulam, Jaipur, Vijayawada, Raipur, Nagpur, Nashik, Bangalore, Gwalior West, Tripura', '', 'https://internshala.com/job/detail/fresher-management-trainee--marketing-sales-job-in-multiple-locations-at-lic-housing-finance-limited1788874463', 'internshala', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Operations Associate', 'Operations Associate', 'Bhopal', '', 'https://internshala.com/job/detail/operations-associate-job-in-bhopal-at-niramaya-health-and-wellness-private-limited1791787811', 'internshala', 'Operations & HR', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Senior Travel & Tourism Associate', 'Senior Travel & Tourism Associate', 'Bhopal', '', 'https://internshala.com/job/detail/senior-travel-tourism-associate-job-in-bhopal-at-gs-tourism-pvt-limited1791878600', 'internshala', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Sales Executive', 'Sales Executive', 'Bhopal', '', 'https://internshala.com/job/detail/sales-executive-job-in-bhopal-at-easy-wash1793358884', 'internshala', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Customer Support Executive', 'Customer Support Executive', 'Bhopal', '', 'https://internshala.com/job/detail/fresher-customer-support-executive-job-in-bhopal-at-9ance-india-private-limited1792566327', 'internshala', 'Customer Support', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Human Resources (HR) Associate', 'Human Resources (HR) Associate', 'Bhopal', '', 'https://internshala.com/job/detail/human-resources-hr-associate-job-in-bhopal-at-kd-infovision-consulting-pvt-ltd1792042828', 'internshala', 'Operations & HR', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Junior Sales Associate', 'Junior Sales Associate', 'Indore, Jodhpur, Shivpuri, Bhopal', '', 'https://internshala.com/job/detail/junior-sales-associate-job-in-multiple-locations-at-urjaswa-technoventures-private-limited1792650817', 'internshala', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Junior Accountant', 'Junior Accountant', 'Bhopal', '', 'https://internshala.com/job/detail/junior-accountant-job-in-bhopal-at-brindleys-accountancy-services-private-limited1792140512', 'internshala', 'Finance & Legal', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Public Speaking Coach', 'Public Speaking Coach', 'Faridabad, Delhi, Indore, Bhopal, Jaipur, Rajasthan, Madhya Pradesh', '', 'https://internshala.com/job/detail/public-speaking-coach-job-in-multiple-locations-at-budding-mariners1793096149', 'internshala', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Field Sales Associate', 'Field Sales Associate', 'Ahmedabad, Delhi, Indore, Pune, Vadodara, Bhopal, Mumbai, Noida, Nashik, Karnataka', '', 'https://internshala.com/job/detail/fresher-field-sales-associate-job-in-multiple-locations-at-ujs-consultancy-private-limited1791957338', 'internshala', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Accountant', 'Accountant', 'Jabalpur, Rajkot, Surat, Vadodara, Bhopal, Indore, Gwalior West, Ahemdabad Kasora, Gujarat, Madhya Pradesh', '', 'https://internshala.com/job/detail/fresher-accountant-job-in-multiple-locations-at-winway-consultancy-services-private-limited1791964391', 'internshala', 'Finance & Legal', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Data Entry Executive', 'Data Entry Executive', 'Jabalpur, Rajkot, Surat, Vadodara, Indore, Ahemdabad Kasora, Gwalior Grint, Bhopal, Gujarat, Madhya Pradesh', '', 'https://internshala.com/job/detail/fresher-data-entry-executive-job-in-multiple-locations-at-winway-consultancy-services-private-limited1791780028', 'internshala', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Chemistry Teacher', 'Chemistry Teacher', 'Agra, Delhi, Indore, Jodhpur, Bhopal, Jaipur, Noida, Rajasthan, Gujarat, Uttar Pradesh, Madhya Pradesh', '', 'https://internshala.com/job/detail/fresher-chemistry-teacher-job-in-multiple-locations-at-budding-mariners1792990435', 'internshala', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('ITI WELDER', 'ITI WELDER', 'Bhopal', '', 'https://internshala.com/job/detail/iti-welder-job-in-bhopal-at-career-institute-of-medical-sciences1780360209', 'internshala', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Charted Accounted', 'Charted Accounted', 'Bhopal, Indore', '', 'https://internshala.com/job/detail/fresher-charted-accounted-job-in-multiple-locations-at-jobridge1786062625', 'internshala', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Assistant Manager', 'Assistant Manager', 'Ahmedabad, Agra, Aligarh, Ajmer, Amritsar, Aurangabad, Faridabad, Bareilly, Bhilai, Bhubaneswar, Bilaspur, Chandigarh, Chennai, Coimbatore, Cuttack, Dehradun, Delhi, Dhanbad, Gandhinagar, Ghaziabad, Durgapur, Gorakhpur, Guntur, Guwahati, Gurgaon, Jabalpur, Indore, Jamshedpur, Jalandhar, Jhansi, Jodhpur, Kanpur, Kolhapur, Kolkata, Kota, Kozhikode, Kurnool, Ludhiana, Madurai, Lucknow, Mangalore, Meerut, Moradabad, Mysuru, Patna, Phagwara, Pune, Rajkot, Ranchi, Siliguri, Sonipat, Solapur, Thiruvananthapuram, Tirupati, Thrissur, Surat, Udaipur, Visakhapatnam, Warangal, Amravati, Secunderabad, Bengaluru, Haldwani, Mohali, Greater Noida, Hyderabad, Thane, Navi Mumbai, Vadodara, Dombivli, Bhopal, Kalyan, Mumbai, Varanasi, Virar, Kochi, Howrah, Vellore, Pimpri-Chinchwad, Nellore, Mira Bhayandar, Jaipur, Noida, Allahabad, Gwalior, Roorkee, Vijayawada, Mathura, Kakinada, Raipur, Srinagar, Salem, Nagpur, Haridwar, Nashik, Bangalore, Rajahmundry, Jammu, Prayagraj Sub-District, New Delhi', '', 'https://internshala.com/job/detail/fresher-assistant-manager-job-in-multiple-locations-at-axis-bank1781069041', 'internshala', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Sales', 'Sales', 'Bhopal', '', 'https://internshala.com/internship/detail/sales-internship-in-bhopal-at-sygnific-careers-private-limited1792392038', 'internshala', 'Marketing & Sales', 'internship', 'Internship', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Inside Sales', 'Inside Sales', 'Bhopal', '', 'https://internshala.com/internship/detail/inside-sales-internship-in-bhopal-at-monks-hemp1791968793', 'internshala', 'Marketing & Sales', 'internship', 'Internship', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Business Development (Sales)', 'Business Development (Sales)', 'Bhopal', '', 'https://internshala.com/internship/detail/business-development-sales-internship-in-bhopal-at-brij-ornaments1792671853', 'internshala', 'Marketing & Sales', 'internship', 'Internship', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Content Writing', 'Content Writing', 'Bhopal', '', 'https://internshala.com/internship/detail/content-writing-internship-in-bhopal-at-thecoinrepublic1792778976', 'internshala', 'Other', 'internship', 'Internship', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Business Development (Sales)', 'Business Development (Sales)', 'Bhopal', '', 'https://internshala.com/internship/detail/business-development-sales-internship-in-bhopal-at-aryan-security-service1792570127', 'internshala', 'Marketing & Sales', 'internship', 'Internship', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Customer Success', 'Customer Success', 'Ahmedabad, Akola, Gandhinagar, Indore, Pune, Vadodara, Bhopal, Mumbai, Nagpur, Gwalior West, Sambhaji Nagar', '', 'https://internshala.com/internship/detail/customer-success-internship-in-multiple-locations-at-jodo1793348341', 'internshala', 'Customer Support', 'internship', 'Internship', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Executive/Senior Executive - Sourcing Trims & Accessories', 'Gokaldas Exports Limited', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/executive-senior-executive-sourcing-trims-accessories-at-gokaldas-exports-limited-4484438565', 'linkedin', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Junior Architect', 'Design Home', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/junior-architect-4483010621', 'linkedin', 'Software Engineering', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Executive/ Sr. Executive-Sales (Uro, Gynae & SD)', 'Olympus Corporation', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/executive-sr-executive-sales-uro-gynae-sd-at-olympus-corporation-4487593909', 'linkedin', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Visual Merchandiser', 'H&M', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/visual-merchandiser-at-h-m-4482476716', 'linkedin', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Quantity Surveyor', 'Livspace', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/quantity-surveyor-at-livspace-4402367759', 'linkedin', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('QA Automation-Playwright - Bhopal/Vadodara', 'BDO India', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/qa-automation-playwright-bhopal-vadodara-at-bdo-india-4480343094', 'linkedin', 'Software Engineering', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Sr. Engineer - Track Installation - Bhopal (f/m/d)', 'Deutsche Bahn', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/sr-engineer-track-installation-bhopal-f-m-d-at-deutsche-bahn-4477626133', 'linkedin', 'Software Engineering', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Frontend Developer- Bhopal/ Vadodara', 'BDO India', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/frontend-developer-bhopal-vadodara-at-bdo-india-4480339288', 'linkedin', 'Software Engineering', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Sales Advisor', 'H&M', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/sales-advisor-at-h-m-4482490380', 'linkedin', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('QA/QC Engineer', 'CRK Solution', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/qa-qc-engineer-at-crk-solution-4443331808', 'linkedin', 'Software Engineering', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Digital Marketing', 'Avyaan Management Pvt. Ltd.', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/digital-marketing-at-avyaan-management-pvt-ltd-4403616348', 'linkedin', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('HR Team Lead', 'Avyaan Management Pvt. Ltd.', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/hr-team-lead-at-avyaan-management-pvt-ltd-4275959878', 'linkedin', 'Operations & HR', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Video Editor cum Photographer- Bhopal', 'Cybrom Technology Pvt. Ltd (Official)', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/video-editor-cum-photographer-bhopal-at-cybrom-technology-pvt-ltd-official-4487459055', 'linkedin', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Lead - Plant Finance', 'Welspun World', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/lead-plant-finance-at-welspun-world-4477212782', 'linkedin', 'Finance & Legal', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Area Sales Manager - Wires & Cables', 'Sturlite India', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/area-sales-manager-wires-cables-at-sturlite-india-4461966206', 'linkedin', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('GRC Consultant — ISO 27001', 'Trufe', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/grc-consultant-%E2%80%94-iso-27001-at-trufe-4440950852', 'linkedin', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Video Editor / Youtube Manager', 'Bansal News', 'Greater Bhopal Area', '', 'https://in.linkedin.com/jobs/view/video-editor-youtube-manager-at-bansal-news-4487440669', 'linkedin', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Marketing', 'SHRI KRISHNA PLACEMENT', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/marketing-at-shri-krishna-placement-4426773621', 'linkedin', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Head of Marketing (Brand & Performance)', 'TechXR Innovations Private Limited', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/head-of-marketing-brand-performance-at-techxr-innovations-private-limited-4373953676', 'linkedin', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Senior Business Analyst', 'CRK Solution', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/senior-business-analyst-at-crk-solution-4443330878', 'linkedin', 'Data Science & Analytics', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Youtube Executive', 'Toprankers', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/youtube-executive-at-toprankers-4317977867', 'linkedin', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Export Documentation – Executive/Assistant Manager', 'Majestic Basmati Rice Pvt. Ltd.', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/export-documentation-%E2%80%93-executive-assistant-manager-at-majestic-basmati-rice-pvt-ltd-4481684237', 'linkedin', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Recruitment and HR Executive', 'VellKO Media', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/recruitment-and-hr-executive-at-vellko-media-4486520363', 'linkedin', 'Operations & HR', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Area Sales Manger', 'LOOM SOLAR PVT. LTD.', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/area-sales-manger-at-loom-solar-pvt-ltd-4489428443', 'linkedin', 'Marketing & Sales', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Project Manager Jobs in Bhopal', 'Excity Media', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/project-manager-jobs-in-bhopal-at-excity-media-4466161306', 'linkedin', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('GRAPHIC DESIGNER', 'HighKernel', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/graphic-designer-at-highkernel-4456659026', 'linkedin', 'Design & Creative', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Communications Executive', 'Toprankers', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/communications-executive-at-toprankers-4471988931', 'linkedin', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Privacy Consultant — DPDPA & GDPR', 'Trufe', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/privacy-consultant-%E2%80%94-dpdpa-gdpr-at-trufe-4440968017', 'linkedin', 'Other', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('Field Operations Executive -Bhopal', 'Rentokil Initial', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/field-operations-executive-bhopal-at-rentokil-initial-4419438300', 'linkedin', 'Operations & HR', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;
INSERT INTO public.jobs (title, company, city, description, apply_url, source, category, job_type, employment_type, is_active)
VALUES ('System Engineer - UAV', 'IZI', 'Bhopal, Madhya Pradesh, India', '', 'https://in.linkedin.com/jobs/view/system-engineer-uav-at-izi-4487438425', 'linkedin', 'Software Engineering', 'job', 'Full-time', true)
ON CONFLICT (apply_url) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category;