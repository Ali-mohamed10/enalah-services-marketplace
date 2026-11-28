import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the service account key
const serviceAccountPath = path.join(__dirname, 'serviceAccountKey.json');

if (!fs.existsSync(serviceAccountPath)) {
  console.error(`❌ serviceAccountKey.json not found in ${__dirname}`);
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// Helper to convert plain JSON timestamps back to Firestore Timestamp objects
function restoreTimestamps(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(restoreTimestamps);
  }

  // Detect Timestamp object format from firebase-admin JSON output
  if ('_seconds' in obj && '_nanoseconds' in obj && Object.keys(obj).length === 2) {
    return new admin.firestore.Timestamp(obj._seconds, obj._nanoseconds);
  }
  
  // Detect Timestamp object format from client SDKs
  if ('seconds' in obj && 'nanoseconds' in obj && Object.keys(obj).length === 2) {
    return new admin.firestore.Timestamp(obj.seconds, obj.nanoseconds);
  }

  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    result[key] = restoreTimestamps(value);
  }
  
  return result;
}

async function restoreFirestore() {
  const backupPath = path.join(process.cwd(), 'firestore-backup.json');
  
  if (!fs.existsSync(backupPath)) {
    console.error(`❌ Backup file not found at ${backupPath}`);
    console.error(`Please run 'node src/Firebase/backup.js' first, or place your firestore-backup.json in the root directory.`);
    process.exit(1);
  }

  console.log('Starting Firestore restore...');
  try {
    const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    const collections = Object.keys(backupData);

    for (const collectionName of collections) {
      console.log(`Restoring collection: ${collectionName}...`);
      const documents = backupData[collectionName];
      const docIds = Object.keys(documents);
      
      let count = 0;
      // Using batch writes for better performance (max 500 ops per batch)
      let batch = db.batch();
      let opCount = 0;

      for (const docId of docIds) {
        const docRef = db.collection(collectionName).doc(docId);
        // Clean up timestamps before saving
        const cleanedData = restoreTimestamps(documents[docId]);
        
        batch.set(docRef, cleanedData);
        opCount++;
        count++;

        if (opCount === 500) {
          await batch.commit();
          batch = db.batch();
          opCount = 0;
        }
      }

      // Commit any remaining operations in the final batch
      if (opCount > 0) {
        await batch.commit();
      }

      console.log(`- Restored ${count} documents to ${collectionName}`);
    }

    console.log(`\n✅ Restore completed successfully!`);
    process.exit(0);
  } catch (error) {
    console.error('Error restoring Firestore:', error);
    process.exit(1);
  }
}

restoreFirestore();
