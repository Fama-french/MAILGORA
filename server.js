const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname)));

app.post('/verify-smtp', async (req, res) => {
  const { host, port, user, pass } = req.body;
  if (!host || !port || !user || !pass) {
    return res.status(400).json({ ok: false, error: 'Missing required fields.' });
  }
  const transporter = nodemailer.createTransport({
    host,
    port: parseInt(port, 10),
    secure: true,
    auth: { user, pass },
    tls: { rejectUnauthorized: false },
    connectionTimeout: 10000,
  });
  try {
    await transporter.verify();
    res.json({ ok: true });
  } catch (err) {
    res.json({ ok: false, error: err.message });
  }
});

app.post('/send', (req, res) => {
  const { host, port, user, pass, contacts, subject, html, attachments, cc } = req.body;
  if (!host || !port || !user || !pass || !contacts?.length || !subject || !html) {
    return res.status(400).json({ error: 'Missing required fields.' });
  }
  const parsedAttachments = (attachments || []).map(a => ({
    filename: a.filename,
    content: Buffer.from(a.content, 'base64'),
    contentType: a.contentType || 'application/octet-stream',
  }));

  const transporter = nodemailer.createTransport({
    host,
    port: parseInt(port, 10),
    secure: true,
    auth: { user, pass },
    tls: { rejectUnauthorized: false },
  });

  res.setHeader('Content-Type', 'application/x-ndjson');
  res.setHeader('Transfer-Encoding', 'chunked');
  res.flushHeaders();

  function applyPlaceholders(template, contact) {
    return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
      const match = Object.keys(contact).find(k => k.toLowerCase() === key.toLowerCase());
      return match !== undefined ? contact[match] : `{{${key}}}`;
    });
  }

  async function sendAll() {
    let sent = 0;
    let failed = 0;
    for (let i = 0; i < contacts.length; i++) {
      const contact = contacts[i];
      const resolvedSubject = applyPlaceholders(subject, contact);
      const resolvedHtml = applyPlaceholders(html, contact);
      try {
        await transporter.sendMail({
          from: user,
          to: contact._email,
          ...(cc && { cc }),
          subject: resolvedSubject,
          html: resolvedHtml,
          attachments: parsedAttachments,
        });
        sent++;
        res.write(JSON.stringify({ index: i, email: contact._email, ok: true, sent, failed, total: contacts.length }) + '\n');
      } catch (err) {
        failed++;
        res.write(JSON.stringify({ index: i, email: contact._email, ok: false, error: err.message, sent, failed, total: contacts.length }) + '\n');
      }
      if (i < contacts.length - 1) {
        await new Promise(r => setTimeout(r, 1500));
      }
    }
    res.write(JSON.stringify({ done: true, sent, failed, total: contacts.length }) + '\n');
    res.end();
  }

  sendAll();
});

if (require.main === module) {
  const PORT = parseInt(process.env.PORT, 10) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅  Linagora Mail Merge running at http://localhost:${PORT}`);
  });
}

module.exports = app;
