/**
 * Export Firestore collections + subcollections to data/firestore/*.json
 * Usage: node 03-export-firestore.js
 */
import fs from "node:fs";
import path from "node:path";
import { getFirestore, getMigrationRoot } from "./lib/firebaseAdmin.js";
import { TOP_LEVEL_COLLECTIONS, SUBCOLLECTIONS } from "./lib/collections.js";
import { normalizeDoc } from "./lib/timestamps.js";
import { MigrationReport, safeLog } from "./lib/report.js";

async function exportCollection(db, collectionPath) {
  const snap = await db.collection(collectionPath).get();
  return snap.docs.map((d) => ({
    id: d.id,
    ...normalizeDoc(d.data()),
  }));
}

async function exportSubcollections(db, parentCollection, docs, subDefs, prefix) {
  const out = {};
  for (const sub of subDefs) {
    const key = `${prefix}__${sub.name}`;
    const rows = [];
    for (const doc of docs) {
      const subPath = `${parentCollection}/${doc.id}/${sub.name}`;
      const subSnap = await db.collection(subPath).get();
      for (const s of subSnap.docs) {
        const row = {
          id: s.id,
          _parentId: doc.id,
          _parentCollection: parentCollection,
          ...normalizeDoc(s.data()),
        };
        rows.push(row);

        if (sub.nested?.length) {
          for (const nested of sub.nested) {
            const nKey = `${key}__${nested.name}`;
            if (!out[nKey]) out[nKey] = [];
            const nSnap = await db
              .collection(`${subPath}/${s.id}/${nested.name}`)
              .get();
            for (const n of nSnap.docs) {
              out[nKey].push({
                id: n.id,
                _parentId: s.id,
                _grandParentId: doc.id,
                _parentCollection: subPath,
                ...normalizeDoc(n.data()),
              });
            }
          }
        }
      }
    }
    out[key] = rows;
  }
  return out;
}

async function main() {
  const report = new MigrationReport("03-export-firestore");
  const db = getFirestore();
  const outDir = path.join(getMigrationRoot(), "data", "firestore");
  fs.mkdirSync(outDir, { recursive: true });

  for (const name of TOP_LEVEL_COLLECTIONS) {
    try {
      const docs = await exportCollection(db, name);
      const file = path.join(outDir, `${name}.json`);
      fs.writeFileSync(file, JSON.stringify(docs, null, 2), "utf8");
      report.setCount(name, docs.length);
      safeLog(`Exported ${name}: ${docs.length}`);

      const subs = SUBCOLLECTIONS[name];
      if (subs?.length && docs.length) {
        const nested = await exportSubcollections(db, name, docs, subs, name);
        for (const [k, rows] of Object.entries(nested)) {
          fs.writeFileSync(
            path.join(outDir, `${k}.json`),
            JSON.stringify(rows, null, 2),
            "utf8",
          );
          report.setCount(k, rows.length);
          safeLog(`Exported ${k}: ${rows.length}`);
        }
      }
    } catch (err) {
      report.error(`Failed exporting ${name}`, { message: err.message });
    }
  }

  report.write();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
