const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'data', 'firestore_sql');
for (let i = 1; i <= 15; i++) {
  const file = path.join(dir, '01_profiles_p' + i + '.sql');
  if (!fs.existsSync(file)) continue;
  const content = fs.readFileSync(file, 'utf8');
  const updates = content.split('\n').filter(l => l.trim().startsWith('UPDATE'));
  console.log(`=== p${i} (${updates.length} updates) ===`);
  updates.forEach((u, idx) => {
    if (u.length > 5000) {
      console.log(`  Update #${idx + 1}: HUGE (${(u.length/1024).toFixed(1)} KB)`);
    } else {
      console.log(`  Update #${idx + 1}: normal (${(u.length/1024).toFixed(1)} KB)`);
    }
  });
}
