const XLSX = require('xlsx');
const path = require('path');

const contacts = [
  { email: 'alice.martin@example.com', prenom: 'Alice', nom: 'Martin', sujet: 'Votre candidature au poste de développeuse' },
  { email: 'bob.dupont@example.com', prenom: 'Bob', nom: 'Dupont', sujet: 'Invitation à notre conférence annuelle' },
  { email: 'claire.bernard@example.com', prenom: 'Claire', nom: 'Bernard', sujet: 'Mise à jour de votre dossier client' },
];

const worksheet = XLSX.utils.json_to_sheet(contacts);
const workbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(workbook, worksheet, 'Contacts');

const outputPath = path.join(__dirname, 'contacts.xlsx');
XLSX.writeFile(workbook, outputPath);

console.log(`✅  contacts.xlsx created with ${contacts.length} sample contacts.`);
