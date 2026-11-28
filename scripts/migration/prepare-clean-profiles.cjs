const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'data', 'firestore_sql');

function sanitizeUpdate(line) {
  let cleaned = line.replace(/"documentBase64"\s*:\s*"(?:[^"\\]|\\.)*"\s*,?/g, '');
  cleaned = cleaned.replace(/,\s*"documentBase64"\s*:\s*"(?:[^"\\]|\\.)*"/g, '');
  cleaned = cleaned.replace(/"profileImageBase64"\s*:\s*"(?:[^"\\]|\\.)*"\s*,?/g, '');
  cleaned = cleaned.replace(/,\s*"profileImageBase64"\s*:\s*"(?:[^"\\]|\\.)*"/g, '');
  cleaned = cleaned.replace(/\{,/g, '{').replace(/,\}/g, '}');
  return cleaned;
}

function getParts(start, end) {
  const updates = [];
  for (let i = start; i <= end; i++) {
    const file = path.join(dir, `01_profiles_p${i}.sql`);
    if (!fs.existsSync(file)) continue;
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n').filter(l => l.trim().startsWith('UPDATE'));
    lines.forEach(l => {
      updates.push(sanitizeUpdate(l.trim()));
    });
  }
  return updates;
}

const groups = [
  { name: 'batch_profiles_2_6.sql', start: 2, end: 6 },
  { name: 'batch_profiles_7_10.sql', start: 7, end: 10 },
  { name: 'batch_profiles_11_15.sql', start: 11, end: 15 }
];

groups.forEach(g => {
  const updates = getParts(g.start, g.end);
  const sql = `DO $$\nBEGIN\n  SET session_replication_role = replica;\n\n  ` +
    updates.join('\n\n  ') +
    `\n\n  SET session_replication_role = DEFAULT;\nEND $$;\n`;
  fs.writeFileSync(path.join(dir, g.name), sql, 'utf8');
  console.log(`${g.name}: ${updates.length} updates, ${(sql.length / 1024).toFixed(1)} KB, ${sql.split('\n').length} lines`);
});
