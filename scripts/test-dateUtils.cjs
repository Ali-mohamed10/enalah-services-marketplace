const {
  parseDate,
  formatDate,
  formatDateTime,
  formatTime,
  formatRelativeTime,
} = require("../src/utils/dateUtils.js");

const testCases = [
  { name: "Valid ISO string", input: "2026-04-10T15:30:00.000Z" },
  { name: "Firestore object .seconds", input: { seconds: 1775835000, nanoseconds: 0 } },
  { name: "Firestore object ._seconds", input: { _seconds: 1775835000, _nanoseconds: 0 } },
  { name: "Firestore object .toDate()", input: { toDate: () => new Date("2026-04-10T15:30:00.000Z") } },
  { name: "Firestore object .toMillis()", input: { toMillis: () => 1775835000000 } },
  { name: "Unix seconds number", input: 1775835000 },
  { name: "Unix milliseconds number", input: 1775835000000 },
  { name: "Numeric string in seconds", input: "1775835000" },
  { name: "Null", input: null },
  { name: "Undefined", input: undefined },
  { name: "Empty string", input: "" },
  { name: "Epoch 0 (1970)", input: 0 },
  { name: "Invalid string", input: "not-a-date" },
  { name: "NaN", input: NaN },
];

console.log("=== RUNNING DATEUTILS TESTS ===");
let passed = 0;
for (const tc of testCases) {
  const parsed = parseDate(tc.input);
  const formattedDate = formatDate(tc.input);
  const formattedDateTime = formatDateTime(tc.input);
  const formattedRelative = formatRelativeTime(tc.input);

  console.log(`[${tc.name}] -> parsed: ${parsed ? parsed.toISOString() : "null"} | formatDate: ${formattedDate} | rel: ${formattedRelative}`);

  if (["Null", "Undefined", "Empty string", "Epoch 0 (1970)", "Invalid string", "NaN"].includes(tc.name)) {
    if (parsed === null && formattedDate === "غير محدد" && formattedRelative === "الآن") {
      passed++;
    } else {
      console.error(`FAILED: ${tc.name}`);
    }
  } else {
    if (parsed !== null && !formattedDate.includes("NaN") && !formattedDate.includes("Invalid")) {
      passed++;
    } else {
      console.error(`FAILED: ${tc.name}`);
    }
  }
}

console.log(`Passed ${passed} of ${testCases.length} tests.`);
if (passed === testCases.length) {
  console.log("ALL TESTS PASSED SUCCESSFULLY!");
} else {
  process.exit(1);
}
