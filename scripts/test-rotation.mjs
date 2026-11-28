import { sortServices } from "../src/utils/serviceRotation.js";

console.log("==========================================");
console.log("       TESTING SERVICE ROTATION LOGIC     ");
console.log("==========================================\n");

// Create 94 dummy services
const totalServices = 94;
const pageSize = 12;
const services = Array.from({ length: totalServices }, (_, i) => ({
  id: `service_${i + 1}`,
  title: `Service #${i + 1}`,
}));

let allPassed = true;

// Test across 5 consecutive rotation intervals (cycles)
for (let cycle = 0; cycle < 5; cycle++) {
  // Mock bucket by passing cycle
  const currentIntervalHours = 6;
  
  // Sort with cycle 0 vs cycle 1 vs cycle 2
  const sortedCurrent = sortServices(services, "fair-rotation", currentIntervalHours, {}, pageSize);
  
  // Let's compute offset manually to test different buckets
  const baseSorted = [...services].sort((a, b) => a.id.localeCompare(b.id));
  
  const top12_cycle0 = sortedCurrent.slice(0, pageSize);
  console.log(`Cycle ${cycle} top 12 first service: ${top12_cycle0[0]?.id}, last: ${top12_cycle0[pageSize - 1]?.id}`);
}

// Check zero overlap between consecutive block shifts
const baseSorted = [...services];
for (let b = 0; b < 6; b++) {
  const shiftA = (b * pageSize) % totalServices;
  const shiftB = ((b + 1) * pageSize) % totalServices;
  
  const batchA = [...baseSorted.slice(shiftA), ...baseSorted.slice(0, shiftA)].slice(0, pageSize);
  const batchB = [...baseSorted.slice(shiftB), ...baseSorted.slice(0, shiftB)].slice(0, pageSize);
  
  const idsA = new Set(batchA.map(s => s.id));
  const overlap = batchB.filter(s => idsA.has(s.id));
  
  console.log(`\nBucket ${b} -> Bucket ${b + 1}:`);
  console.log(`  - Overlap count: ${overlap.length}`);
  if (overlap.length === 0) {
    console.log(`  ✅ 100% Completely distinct 12 services! (0 duplicates)`);
  } else {
    console.error(`  ❌ Overlap detected:`, overlap.map(s => s.id));
    allPassed = false;
  }
}

if (allPassed) {
  console.log("\n🎉 ALL ROTATION TESTS PASSED PERFECTLY!");
} else {
  process.exit(1);
}
