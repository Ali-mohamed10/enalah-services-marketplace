import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlDir = path.join(__dirname, 'data', 'firestore_sql');

function splitFile(fileName, maxStatementsPerPart = 15) {
  const filePath = path.join(sqlDir, fileName);
  if (!fs.existsSync(filePath)) {
    console.log(`File not found: ${fileName}`);
    return [];
  }
  const content = fs.readFileSync(filePath, 'utf8');
  // Match individual INSERT or UPDATE statements
  const regex = /^\s*(?:INSERT INTO|UPDATE)\s+[\s\S]*?;(?=\r?\n|$)/gm;
  const matches = content.match(regex) || [];

  const parts = [];
  let partIndex = 1;
  for (let i = 0; i < matches.length; i += maxStatementsPerPart) {
    const chunk = matches.slice(i, i + maxStatementsPerPart);
    const partSql = `DO $$\nBEGIN\n  SET session_replication_role = replica;\n\n` +
      chunk.join('\n\n') +
      `\n\n  SET session_replication_role = DEFAULT;\nEND $$;\n`;
    
    const partFileName = fileName.replace('.sql', `_p${partIndex}.sql`);
    fs.writeFileSync(path.join(sqlDir, partFileName), partSql, 'utf8');
    parts.push({
      fileName: partFileName,
      count: chunk.length,
      sizeKB: (partSql.length / 1024).toFixed(1)
    });
    partIndex++;
  }
  console.log(`${fileName}: ${matches.length} statements -> ${parts.length} parts`);
  return parts;
}

splitFile('03_services.sql', 15);
splitFile('04_orders.sql', 15);
splitFile('05_chats_messages.sql', 25);
splitFile('06_verifications.sql', 20);
splitFile('08_misc_and_notifications.sql', 20);

// Also for 01_profiles.sql: keep Base64-free or small updates, or split 10 per part
splitFile('01_profiles.sql', 10);
