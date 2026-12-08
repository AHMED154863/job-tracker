-- Sample data only. No real person, company or application is represented here.
-- `npm run db:seed` wipes the three tables and reloads them.

TRUNCATE notes, applications, companies RESTART IDENTITY CASCADE;

INSERT INTO companies (name, website, location) VALUES
  ('Northwind Logistics', 'https://northwind.example.com', 'Cairo, Egypt'),
  ('Cedar Labs', 'https://cedarlabs.example.com', 'Remote'),
  ('Orbit Payments', 'https://orbitpay.example.com', 'Cairo, Egypt'),
  ('Blue Harbor Tech', 'https://blueharbor.example.com', 'Alexandria, Egypt'),
  ('Meridian Bank', 'https://meridianbank.example.com', 'Cairo, Egypt'),
  ('Sunrise Retail', 'https://sunriseretail.example.com', 'Remote'),
  ('Vertex Health', 'https://vertexhealth.example.com', 'Giza, Egypt'),
  ('Lumen Media', 'https://lumenmedia.example.com', 'Remote'),
  ('Quartz Systems', 'https://quartzsystems.example.com', 'Dubai, UAE'),
  ('Falcon Freight', 'https://falconfreight.example.com', 'Cairo, Egypt');

INSERT INTO applications (company_id, role_title, job_url, source, status, applied_on, salary_min, salary_max) VALUES
  (1, 'Full Stack Developer (React / Node)', 'https://northwind.example.com/careers/fs-dev', 'LinkedIn', 'interviewing', CURRENT_DATE - 12, 18000, 24000),
  (1, 'Frontend Engineer', 'https://northwind.example.com/careers/fe', 'Referral', 'applied', CURRENT_DATE - 9, 16000, 20000),
  (2, 'React Developer', 'https://cedarlabs.example.com/jobs/react', 'Company site', 'applied', CURRENT_DATE - 7, 15000, 19000),
  (3, 'Backend Engineer (Node.js)', 'https://orbitpay.example.com/careers/backend', 'Wuzzuf', 'interviewing', CURRENT_DATE - 20, 20000, 28000),
  (4, 'Junior Full Stack Developer', 'https://blueharbor.example.com/jobs/junior-fs', 'LinkedIn', 'rejected', CURRENT_DATE - 26, 12000, 15000),
  (5, 'Software Engineer, Web', 'https://meridianbank.example.com/careers/web', 'Company site', 'ghosted', CURRENT_DATE - 41, 17000, 22000),
  (6, 'Frontend Developer (Next.js)', 'https://sunriseretail.example.com/jobs/next', 'Wellfound', 'offer', CURRENT_DATE - 30, 21000, 26000),
  (7, 'Full Stack Developer', 'https://vertexhealth.example.com/careers/fullstack', 'LinkedIn', 'applied', CURRENT_DATE - 5, 18000, 23000),
  (8, 'React Native Developer', 'https://lumenmedia.example.com/jobs/rn', 'Referral', 'saved', CURRENT_DATE - 2, NULL, NULL),
  (9, 'Node.js Developer', 'https://quartzsystems.example.com/careers/node', 'Djinni', 'applied', CURRENT_DATE - 14, 22000, 30000),
  (10, 'Web Application Developer', 'https://falconfreight.example.com/jobs/web', 'Wuzzuf', 'rejected', CURRENT_DATE - 33, 14000, 18000),
  (3, 'Frontend Engineer', 'https://orbitpay.example.com/careers/fe', 'LinkedIn', 'saved', CURRENT_DATE - 1, NULL, NULL);

INSERT INTO notes (application_id, body, created_at) VALUES
  (1, 'Recruiter call booked for Thursday. They asked about SSR and caching.', now() - interval '3 days'),
  (1, 'Take-home: small dashboard reading from a REST API. Sent it back same day.', now() - interval '1 day'),
  (3, 'First interview went well. Next round is a system design chat about queues.', now() - interval '6 days'),
  (7, 'Applied through the careers page, no reply yet.', now() - interval '4 days'),
  (5, 'Two follow-ups sent, nothing back. Writing it off.', now() - interval '20 days'),
  (8, 'Role looks like a good fit, need to tailor the CV before applying.', now() - interval '2 days');
