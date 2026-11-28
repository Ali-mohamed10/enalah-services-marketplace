const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'data', 'firestore_sql');

function cleanFile(filename) {
  const filePath = path.join(dir, filename);
  if (!fs.existsSync(filePath)) return '';
  let content = fs.readFileSync(filePath, 'utf8');
  content = content.replace(/^[\s\S]*?BEGIN\s*(?:SET session_replication_role = replica;)?/i, '');
  content = content.replace(/(?:SET session_replication_role = DEFAULT;\s*)?END\s*\$\$;[\s\S]*?$/i, '');
  return content.trim();
}

const groups = [
  {
    name: 'batch_misc_1_3.sql',
    files: ['08_misc_and_notifications_p1.sql', '08_misc_and_notifications_p2.sql', '08_misc_and_notifications_p3.sql']
  },
  {
    name: 'batch_misc_4_6.sql',
    files: ['08_misc_and_notifications_p4.sql', '08_misc_and_notifications_p5.sql', '08_misc_and_notifications_p6.sql']
  },
  {
    name: 'batch_misc_7_10.sql',
    files: ['08_misc_and_notifications_p7.sql', '08_misc_and_notifications_p8.sql', '08_misc_and_notifications_p9.sql', '08_misc_and_notifications_p10.sql']
  }
];

groups.forEach(g => {
  const bodies = g.files.map(cleanFile).filter(Boolean);
  const sql = `DO $$\nBEGIN\n  SET session_replication_role = replica;\n\n` + bodies.join('\n\n') + `\n\n  SET session_replication_role = DEFAULT;\nEND $$;\n`;
  fs.writeFileSync(path.join(dir, g.name), sql, 'utf8');
  console.log(`${g.name}: ${sql.length} bytes, starts with: ${sql.slice(0, 25).replace(/\n/g, ' ')}, ends with: ${sql.slice(-25).replace(/\n/g, ' ')}`);
});
