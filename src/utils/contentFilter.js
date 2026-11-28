/**
 * Content Filter Utility
 * Detects forbidden external contact info (phone numbers, emails, social media apps/keywords)
 */

// Detect standard & formatted phone numbers (7+ digits separated by spaces, dashes, dots, etc.)
const phoneRegex = /(?:(?:\+|00)?\d[\s\-_.:]*){7,}/;

// Detect emails
const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i;

// Detect external communication keywords
const keywordsRegex =
  /(واتس\s*اب|واتساب|whatsapp|whats\s*app|تلجرام|تليجرام|telegram|سناب\s*شات|snapchat|انستقرام|انستجرام|instagram|فودافون\s*كاش|تواصل\s*(معي|معانا|معنا)?\s*(على|ع|عبر)?\s*(الواتس|الرقم|الهاتف|الجوال|الخاص|خارج)|تواصل\s*خارج\s*المنصة|ارسل\s*(لي|الي)\s*(ع|على)\s*(الواتس|الرقم)|كلمني\s*(ع|على)\s*(الواتس|الرقم)|رقمي\s*هو)/i;

/**
 * Checks if a text contains any forbidden contact information.
 * @param {string} text 
 * @returns {{ isForbidden: boolean, reason: string | null }}
 */
export const checkForbiddenContactInfo = (text) => {
  if (!text || typeof text !== "string") {
    return { isForbidden: false, reason: null };
  }

  const cleanText = text.trim();
  if (!cleanText) return { isForbidden: false, reason: null };

  // 1. Check Email
  if (emailRegex.test(cleanText)) {
    return {
      isForbidden: true,
      reason:
        "⚠️ يُمنع مشاركة البريد الإلكتروني! أي طلب تواصل خارج المنصة يعرض حسابك للحظر النهائي.",
    };
  }

  // 2. Check Phone Numbers
  if (phoneRegex.test(cleanText)) {
    return {
      isForbidden: true,
      reason:
        "⚠️ يُمنع مشاركة أرقام الهواتف! أي طلب تواصل خارج المنصة يعرض حسابك للحظر النهائي.",
    };
  }

  // 3. Check External Keywords
  if (keywordsRegex.test(cleanText)) {
    return {
      isForbidden: true,
      reason:
        "⚠️ يُمنع طلب التوصل خارج المنصة! أي تواصل خارجي يعرض حسابك للحظر النهائي وضياع حقوقك.",
    };
  }

  return { isForbidden: false, reason: null };
};
