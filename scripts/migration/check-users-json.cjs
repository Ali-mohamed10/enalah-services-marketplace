const fs = require('fs');
const path = require('path');

const usersFile = path.join(__dirname, 'data', 'firestore', 'users.json');
if (!fs.existsSync(usersFile)) {
  console.log('users.json does not exist');
  process.exit(1);
}
const users = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
console.log('Total users in users.json:', users.length);
console.log('Sample user keys:', Object.keys(users[0]));
const withVerif = users.filter(u => u.verificationData);
console.log('Users with verificationData:', withVerif.length);
const withUsername = users.filter(u => u.username);
console.log('Users with username:', withUsername.length);
