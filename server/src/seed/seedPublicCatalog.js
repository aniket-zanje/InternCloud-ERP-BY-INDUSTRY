require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Organization = require('../models/Organization');
const User = require('../models/User');
const InternshipOpening = require('../models/InternshipOpening');

const companies = [
  {
    name: 'Northstar Analytics', code: 'NSTAR', industry: 'Data & Analytics',
    email: 'talent@northstar.example', admin: 'Northstar Talent Team',
    roles: [
      ['Junior Data Analyst Intern', 'Data Analytics', 'Support product and operations teams by exploring customer datasets, maintaining reporting models, and presenting clear findings.', ['SQL', 'Python', 'Power BI'], 12, 18000],
      ['Machine Learning Research Intern', 'AI & Machine Learning', 'Prototype and evaluate practical machine-learning workflows with support from the applied research team.', ['Python', 'Scikit-learn', 'Pandas'], 16, 24000]
    ]
  },
  {
    name: 'Meridian Health Systems', code: 'MERIDIAN', industry: 'Health Technology',
    email: 'careers@meridianhealth.example', admin: 'Meridian People Operations',
    roles: [
      ['Full Stack Engineering Intern', 'Full Stack Development', 'Build and test patient-facing workflow tools alongside a product engineering team.', ['React', 'Node.js', 'REST APIs'], 16, 22000],
      ['Product Design Intern', 'UI/UX Design', 'Help research, prototype, and validate accessible digital health experiences.', ['Figma', 'Prototyping', 'Design systems'], 12, 18000]
    ]
  },
  {
    name: 'Cedarline Digital', code: 'CEDARLINE', industry: 'Software & Cloud',
    email: 'people@cedarline.example', admin: 'Cedarline Recruitment',
    roles: [
      ['Cloud Platform Intern', 'Cloud Engineering', 'Assist with infrastructure automation, service monitoring, and deployment documentation.', ['AWS', 'Docker', 'Linux'], 16, 24000],
      ['Frontend Engineering Intern', 'Full Stack Development', 'Deliver responsive interface improvements and component tests for a multi-tenant web platform.', ['React', 'JavaScript', 'CSS'], 12, 20000]
    ]
  },
  {
    name: 'Kestrel Financial Technologies', code: 'KESTREL', industry: 'Financial Technology',
    email: 'internships@kestrelfin.example', admin: 'Kestrel Early Careers',
    roles: [
      ['Security Operations Intern', 'Cybersecurity', 'Support alert triage, security documentation, and controlled vulnerability assessment workflows.', ['Networking', 'Linux', 'Security basics'], 12, 20000],
      ['Business Intelligence Intern', 'Data Analytics', 'Prepare reliable operational reporting and communicate business trends with clear visualizations.', ['SQL', 'Excel', 'Tableau'], 12, 19000]
    ]
  },
  {
    name: 'Alder & Finch Studio', code: 'ALDERFINCH', industry: 'Design & Digital Products',
    email: 'studio@alderfinch.example', admin: 'Alder & Finch Studio Team',
    roles: [
      ['UX Research Intern', 'UI/UX Design', 'Assist with moderated research, synthesis, and usability evaluation for client product teams.', ['Research', 'Figma', 'Usability testing'], 10, 16000],
      ['Digital Marketing Intern', 'Digital Marketing', 'Plan and evaluate content campaigns using audience research and channel performance data.', ['Content', 'SEO', 'Analytics'], 12, 15000]
    ]
  },
  {
    name: 'Bridgeway Learning Labs', code: 'BRIDGEWAY', industry: 'Education Technology',
    email: 'careers@bridgewaylabs.example', admin: 'Bridgeway Internship Office',
    roles: [
      ['AI Learning Tools Intern', 'AI & Machine Learning', 'Evaluate learner-support prototypes and help measure their quality using structured test cases.', ['Python', 'Prompt evaluation', 'Data analysis'], 12, 20000],
      ['Product Operations Intern', 'Product Management', 'Coordinate product feedback, release notes, and cross-team delivery tracking.', ['Documentation', 'Research', 'Communication'], 10, 14000]
    ]
  }
];

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

(async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');
  await mongoose.connect(process.env.MONGO_URI);
  let organizationsAdded = 0;
  let openingsAdded = 0;

  for (const company of companies) {
    let organization = await Organization.findOne({ organizationCode: company.code });
    if (!organization) {
      organization = await Organization.create({
        organizationName: company.name,
        organizationCode: company.code,
        industry: company.industry,
        email: company.email,
        status: 'ACTIVE'
      });
      organizationsAdded += 1;
    }

    let administrator = await User.findOne({ organizationId: organization._id, email: company.email });
    if (!administrator) {
      administrator = await User.create({
        organizationId: organization._id,
        fullName: company.admin,
        email: company.email,
        passwordHash: await bcrypt.hash('Admin@123', 10),
        role: 'ORG_ADMIN',
        status: 'ACTIVE'
      });
    }
    if (!organization.primaryAdminId) {
      organization.primaryAdminId = administrator._id;
      await organization.save();
    }

    for (const [title, domain, description, requiredSkills, durationWeeks, stipendAmount] of company.roles) {
      const existing = await InternshipOpening.findOne({ organizationId: organization._id, title });
      if (existing) continue;
      const startDate = daysFromNow(21);
      const endDate = new Date(startDate.getTime() + durationWeeks * 7 * 24 * 60 * 60 * 1000);
      await InternshipOpening.create({
        organizationId: organization._id,
        createdBy: administrator._id,
        title,
        domain,
        description,
        requiredSkills,
        durationWeeks,
        startDate,
        endDate,
        totalSeats: 4,
        availableSeats: 4,
        stipendType: 'PAID',
        stipendAmount,
        status: 'OPEN'
      });
      openingsAdded += 1;
    }
  }

  console.log(`Public catalog seed complete: ${organizationsAdded} organizations and ${openingsAdded} internships added.`);
  await mongoose.disconnect();
})().catch(async (error) => {
  console.error('Public catalog seed failed:', error.message);
  await mongoose.disconnect();
  process.exit(1);
});
