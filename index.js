require('dotenv').config();
const nodemailer = require('nodemailer');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

function loadContacts() {
  const filePath = path.join(__dirname, 'contacts.xlsx');
  if (!fs.existsSync(filePath)) {
    console.error('❌  contacts.xlsx not found. Run: node create_sample_contacts.js');
    process.exit(1);
  }
  const workbook = XLSX.readFile(filePath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet);
  if (!rows.length) {
    console.error('❌  contacts.xlsx is empty.');
    process.exit(1);
  }
  const missing = rows.filter(r => !r.email);
  if (missing.length) {
    console.error(`❌  ${missing.length} row(s) missing the required "email" column.`);
    process.exit(1);
  }
  return rows;
}

function loadTemplate(filename) {
  const filePath = path.join(__dirname, filename);
  if (!fs.existsSync(filePath)) {
    console.error(`❌  Template file not found: ${filename}`);
    process.exit(1);
  }
  return fs.readFileSync(filePath, 'utf8');
}

function applyPlaceholders(template, contact) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    return contact[key] !== undefined ? contact[key] : `{{${key}}}`;
  });
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  const requiredEnvVars = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS'];
  const missingEnv = requiredEnvVars.filter(v => !process.env[v]);
  if (missingEnv.length) {
    console.error(`❌  Missing environment variables: ${missingEnv.join(', ')}`);
    console.error('    Copy .env.example to .env and fill in the values.');
    process.exit(1);
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10),
    secure: true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  console.log('🔌  Verifying SMTP connection...');
  try {
    await transporter.verify();
    console.log('✅  SMTP connection verified.\n');
  } catch (err) {
    console.error('❌  SMTP connection failed:', err.message);
    process.exit(1);
  }

  const contacts = loadContacts();
  const subjectTemplate = loadTemplate('template_subject.txt').trim();
  const bodyTemplate = loadTemplate('template_body.html');

  console.log(`📋  ${contacts.length} contact(s) loaded. Starting mail merge...\n`);

  let sent = 0;
  let failed = 0;

  for (let i = 0; i < contacts.length; i++) {
    const contact = contacts[i];
    const subject = applyPlaceholders(subjectTemplate, contact);
    const html = applyPlaceholders(bodyTemplate, contact);

    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: contact.email,
        subject,
        html,
      });
      console.log(`✅  [${i + 1}/${contacts.length}] Sent to ${contact.email}`);
      sent++;
    } catch (err) {
      console.error(`❌  [${i + 1}/${contacts.length}] Failed for ${contact.email}: ${err.message}`);
      failed++;
    }

    if (i < contacts.length - 1) {
      await delay(1500);
    }
  }

  console.log('\n─────────────────────────────────');
  console.log(`📊  Summary: ${sent} sent, ${failed} failed (${contacts.length} total)`);
  console.log('─────────────────────────────────');
}

main();
