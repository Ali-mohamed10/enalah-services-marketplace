const { formatMessageToHtml } = require("../marketplace-payment-gateway-main/utils/campaignTemplates.js");

const sampleText = `الأخوة/ شركاء النجاح في منصة إنالة
السلام عليكم ورحمة الله وبركاتة

حرصا منا على تطوير خدمات منصة:
1. نأمل موافاتنا بالملاحظات او الصعوبات التي تواجهكم اثناء استخدام المنصة.
2. ماهي الحلول المقترحة او افكار التطوير للمنصة؟

شاركنا رأيك واقتراحاتك، فملاحظتك قد تكون سببًا في تطوير شيء يستفيد منه جميع مستخدمي المنصة.`;

const htmlResult = formatMessageToHtml(sampleText);

console.log("=========================================");
console.log("FORMATTED HTML OUTPUT:");
console.log("=========================================");
console.log(htmlResult);

if (htmlResult.includes("<br />") && htmlResult.includes("<p style=")) {
  console.log("\n✅ Line breaks and paragraphs formatted successfully!");
} else {
  console.error("\n❌ Failed to format line breaks.");
  process.exit(1);
}
