const fs = require('fs');
const path = require('path');

const usersPath = path.join(__dirname, 'data', 'firestore', 'users.json');
const outputPath = path.join(__dirname, 'data', 'firestore_sql', 'migrate_user_dates.sql');

if (!fs.existsSync(usersPath)) {
  console.error("users.json not found!");
  process.exit(1);
}

const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
console.log(`Processing ${users.length} users from Firestore...`);

const updates = [];
let processed = 0;
let validDates = 0;

for (const u of users) {
  processed++;
  const firebaseUid = u.id;
  if (!firebaseUid) continue;

  let createdAt = null;
  if (u.createdAt) {
    const d = new Date(u.createdAt);
    if (!isNaN(d.getTime()) && d.getTime() > 0) {
      createdAt = d.toISOString();
    }
  }

  let updatedAt = null;
  if (u.updatedAt) {
    const d = new Date(u.updatedAt);
    if (!isNaN(d.getTime()) && d.getTime() > 0) {
      updatedAt = d.toISOString();
    }
  }

  let lastSeen = null;
  if (u.lastSeen) {
    const d = new Date(u.lastSeen);
    if (!isNaN(d.getTime()) && d.getTime() > 0) {
      lastSeen = d.toISOString();
    }
  } else {
    lastSeen = updatedAt || createdAt;
  }

  if (createdAt) {
    validDates++;
    const setClauses = [`created_at = '${createdAt}'`];
    if (updatedAt) {
      setClauses.push(`updated_at = '${updatedAt}'`);
    }
    if (lastSeen) {
      setClauses.push(`last_seen = COALESCE(last_seen, '${lastSeen}')`);
    }
    updates.push(
      `UPDATE public.profiles SET ${setClauses.join(', ')} WHERE firebase_uid = '${firebaseUid}' OR id = '${firebaseUid}';`
    );
  }
}

// Wrap in transaction with replication role to avoid triggers slowdown
const finalSql = `DO $$\nBEGIN\n  SET session_replication_role = replica;\n\n  ` +
  updates.join('\n  ') +
  `\n\n  SET session_replication_role = DEFAULT;\nEND $$;\n`;

fs.writeFileSync(outputPath, finalSql, 'utf8');

console.log(`Processed: ${processed}`);
console.log(`Valid dates: ${validDates}`);
console.log(`SQL written to: ${outputPath}`);
console.log(`Size: ${(finalSql.length / 1024).toFixed(1)} KB`);
