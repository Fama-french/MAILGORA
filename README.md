# Linagora Mail Merge — Web App

Send personalized HTML emails to a contact list via a browser UI.

## Quick start

```bash
npm install
node server.js
```

Then open **http://localhost:3000** in your browser.

## Steps

1. **Login** — enter your SMTP credentials and click Connect
2. **Upload** — drop a `.xlsx` or `.csv` file with an `email` column
3. **Select** — choose which contacts to email (filter, select all, etc.)
4. **Compose** — write subject + body with `{{placeholder}}` support, preview, then send

## Files

| File | Purpose |
|------|---------|
| `index.html` | Full single-file frontend |
| `server.js` | Express backend (`/verify-smtp`, `/send`) |
| `package.json` | Dependencies |
| `.env` | SMTP credentials (not used by web app — entered in browser) |
