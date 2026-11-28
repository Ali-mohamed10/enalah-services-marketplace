import { runFullMigration } from "./migrateToStorage.js";

console.log("🚀 starting full migration of Base64 images to Firebase Storage...");

runFullMigration((progress) => {
  console.log(`[PROGRESS] ${progress}`);
})
  .then((res) => {
    console.log("✅ Migration completed successfully!", JSON.stringify(res, null, 2));
    process.exit(0);
  })
  .catch((err) => {
    console.error("❌ Migration failed with error:", err);
    process.exit(1);
  });
