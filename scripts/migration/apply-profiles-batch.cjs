const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'data', 'firestore_sql');
const content = fs.readFileSync(path.join(dir, '01_profiles_p2.sql'), 'utf8');

const lines = content.split('\n').filter(l => l.trim().startsWith('UPDATE'));
const up4 = lines[3]; // Update #4
console.log('Update 4 length:', up4.length);
// Find what fields are in Update 4
console.log('Starts with:', up4.slice(0, 200));
console.log('Ends with:', up4.slice(-200));
// Look for where the huge content is
const fields = ['full_name', 'username', 'phone_number', 'job_title', 'region', 'user_type', 'role', 'entity_type', 'profile_image_url', 'wallet_balance', 'verification_status', 'verified_identity', 'email_verified', 'seller_stats', 'successful_purchases', 'terms_accepted', 'terms_accepted_at', 'verification_data'];
fields.forEach(f => {
  const idx = up4.indexOf(f + ' =');
  if (idx !== -1) {
    console.log(`Field ${f} found at index ${idx}`);
  }
});
