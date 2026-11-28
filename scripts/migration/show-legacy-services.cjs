const fs = require('fs');
const services = JSON.parse(fs.readFileSync('scripts/migration/data/firestore/services.json', 'utf8'));
const legacyIds = [
  'V2w93WAq50Uc220EUQ8N', '1MvluqDEsDFSQcfcM9Ri', '2WRmJXczu2x0hyNt3IR9',
  'B6zZZiPlbPXmEnt9I1MH', 'CmEn0frrcJBE9EU2Gfqc', 'Kfg7kkra4MHqI2WS6rxH',
  'MR9euYrkBIymj1m7wqaC', 'W3if1V1kJFnsM8lyf7Bq', 'cYxoic7MPfPsOSADqPjc',
  'mTviGY3rDrTbHcR2Yuct', 'p1CHu7QHL3XBIRUiNT4t', 'rkr1hCbYtjQtKQRNbptC',
  'qWXRLiuGDdwFmjqeAKTx', 'qWjegl2R4qJA8lRmHPyW', 'w11nvRcd8uB7ltOP2qja'
];
console.log('--- 15 Legacy Services ---');
for (const id of legacyIds) {
  const s = services.find(x => x.id === id);
  console.log(`[${s.id}] "${s.title}" | Price: ${s.price} | Category: ${s.category || s.mainCategory}`);
}
