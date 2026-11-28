import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the service account key
const serviceAccountPath = path.join(__dirname, 'serviceAccountKey.json');

if (!fs.existsSync(serviceAccountPath)) {
  console.error(`❌ serviceAccountKey.json not found in ${__dirname}`);
  console.error(`Please download it from Firebase Console -> Project Settings -> Service Accounts.`);
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

const app = initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore(app);

async function backupFirestore() {
  console.log('Starting Firestore backup...');
  try {
    const collections = await db.listCollections();
    const backupData = {};

    for (const collection of collections) {
      console.log(`Backing up collection: ${collection.id}...`);
      const snapshot = await collection.get();
      backupData[collection.id] = {};
      
      snapshot.forEach(doc => {
        backupData[collection.id][doc.id] = doc.data();
      });
      console.log(`- Backed up ${snapshot.size} documents from ${collection.id}`);
    }

    const backupPath = path.join(process.cwd(), 'firestore-backup.json');
    fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
    
    console.log(`\n✅ Backup completed successfully!`);
    console.log(`Data saved to: ${backupPath}`);
    process.exit(0);
  } catch (error) {
    console.error('Error backing up Firestore:', error);
    process.exit(1);
  }
}

backupFirestore();
