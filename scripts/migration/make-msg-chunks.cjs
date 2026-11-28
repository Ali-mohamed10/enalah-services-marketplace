const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'data', 'firestore_sql');

function getBody(filename) {
  const f = path.join(dir, filename);
  if (!fs.existsSync(f)) return '';
  let content = fs.readFileSync(f, 'utf8');
  content = content.replace(/^\s*DO\s+\$\$\s*BEGIN\s*SET session_replication_role = replica;\s*/im, '');
  content = content.replace(/\s*SET session_replication_role = DEFAULT;\s*END\s+\$\$;\s*$/im, '');
  return content.trim();
}

const pairs = [
  { name: 'batch_msg_6_7.sql', files: ['05_chats_messages_p6.sql', '05_chats_messages_p7.sql'] },
  { name: 'batch_msg_8_9.sql', files: ['05_chats_messages_p8.sql', '05_chats_messages_p9.sql'] },
  { name: 'batch_msg_10_11.sql', files: ['05_chats_messages_p10.sql', '05_chats_messages_p11.sql'] },
  { name: 'batch_msg_12_13.sql', files: ['05_chats_messages_p12.sql', '05_chats_messages_p13.sql'] },
  { name: 'batch_msg_14_15.sql', files: ['05_chats_messages_p14.sql', '05_chats_messages_p15.sql'] },
  { name: 'batch_msg_16_17.sql', files: ['05_chats_messages_p16.sql', '05_chats_messages_p17.sql'] },
  { name: 'batch_msg_18_20.sql', files: ['05_chats_messages_p18.sql', '05_chats_messages_p19.sql', '05_chats_messages_p20.sql'] },
  { name: 'batch_msg_21_23.sql', files: ['05_chats_messages_p21.sql', '05_chats_messages_p22.sql', '05_chats_messages_p23.sql'] }
];

pairs.forEach(p => {
  const bodies = p.files.map(f => getBody(f)).filter(Boolean);
  const combined = 'DO $$\nBEGIN\n  SET session_replication_role = replica;\n\n' + bodies.join('\n\n') + '\n\n  SET session_replication_role = DEFAULT;\nEND $$;\n';
  fs.writeFileSync(path.join(dir, p.name), combined, 'utf8');
  console.log(p.name + ': ' + combined.length + ' bytes');
});
