/**
 * Maps Firebase Authentication error codes to clear, friendly Arabic messages
 * @param {Error|Object|string} error - Firebase error object or custom error
 * @returns {string} - Arabic error message
 */
export const getAuthErrorMessageAr = (error) => {
  if (!error) {
    return "حدث خطأ غير متوقع. يرجى المحاولة لاحقًا.";
  }

  // Handle string errors (custom errors)
  if (typeof error === "string") {
    return error;
  }

  // Handle Error objects with message property but no code
  if (error.message && !error.code) {
    // Check for API key errors
    if (
      error.message.includes("api-key-not-valid") ||
      error.message.includes("API key")
    ) {
      return "مفتاح API غير صالح. يرجى التحقق من إعدادات Firebase في ملف .env.local أو Firebase Console.";
    }
    return error.message;
  }

  // Handle Supabase / HTTP 429 rate limit
  if (
    error.status === 429 ||
    error.code === "over_email_send_rate_limit" ||
    error.code === "auth/too-many-requests" ||
    (error.message && error.message.toLowerCase().includes("rate limit"))
  ) {
    return "تم تجاوز الحد المسموح لإرسال رسائل البريد الإلكتروني مؤقتاً. يرجى الانتظار بضع دقائق والمحاولة مجدداً.";
  }

  // Handle Firebase error codes
  if (!error.code) {
    return "حدث خطأ غير متوقع. يرجى المحاولة لاحقًا.";
  }

  // Map Firebase error codes to Arabic messages
  switch (error.code) {
    // Sign In Errors
    case "auth/user-not-found":
      return "هذا البريد الإلكتروني غير مسجل في المنصة.";

    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "كلمة المرور غير صحيحة. يرجى المحاولة مرة أخرى.";

    case "auth/too-many-requests":
      return "تم حظر تسجيل الدخول مؤقتًا بسبب محاولات كثيرة. يرجى المحاولة لاحقاً.";

    case "auth/invalid-email":
      return "صيغة البريد الإلكتروني غير صحيحة.";

    // Sign Up Errors
    case "auth/email-already-in-use":
      return "هذا البريد الإلكتروني مسجل بالفعل. يرجى استخدام بريد آخر.";

    case "auth/weak-password":
      return "يجب أن تكون كلمة المرور 6 أحرف على الأقل.";

    // Other Errors
    case "auth/api-key-not-valid":
    case "auth/invalid-api-key":
      return "مفتاح API غير صالح. يرجى التحقق من إعدادات Firebase في ملف .env.local أو Firebase Console.";

    case "auth/network-request-failed":
      return "حدث خطأ في الاتصال بالشبكة، يرجى التحقق من اتصالك والمحاولة مرة أخرى.";

    case "auth/operation-not-allowed":
      return "هذه العملية غير مسموحة. يرجى التحقق من إعدادات Firebase Authentication.";

    default:
      return "حدث خطأ غير متوقع. يرجى المحاولة لاحقًا.";
  }
};

/**
 * Specific error mapper for Sign In operations
 * @param {Error|Object} error - Firebase error object
 * @returns {string} - Arabic error message for Sign In
 */
export const mapSignInError = (error) => {
  if (!error || !error.code) {
    return "حدث خطأ غير متوقع. يرجى المحاولة لاحقًا.";
  }

  switch (error.code) {
    case "auth/user-not-found":
      return "هذا البريد الإلكتروني غير مسجل في المنصة.";
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "كلمة المرور غير صحيحة. يرجى المحاولة مرة أخرى.";
    case "auth/too-many-requests":
      return "تم حظر تسجيل الدخول مؤقتًا بسبب محاولات كثيرة. يرجى المحاولة لاحقاً.";
    case "auth/invalid-email":
      return "صيغة البريد الإلكتروني غير صحيحة.";
    default:
      return "حدث خطأ غير متوقع. يرجى المحاولة لاحقًا.";
  }
};

/**
 * Specific error mapper for Sign Up operations
 * @param {Error|Object} error - Firebase error object
 * @returns {string} - Arabic error message for Sign Up
 */
export const mapSignUpError = (error) => {
  if (!error) {
    return "حدث خطأ أثناء إنشاء الحساب. يرجى المحاولة لاحقًا.";
  }

  // Handle string errors
  if (typeof error === "string") {
    return error;
  }

  const code = error.code || "";
  const msg = (error.message || "").toLowerCase();

  if (
    code === "auth/email-already-in-use" ||
    code === "user_already_exists" ||
    msg.includes("already registered") ||
    msg.includes("already in use") ||
    msg.includes("user already exists")
  ) {
    return "هذا البريد الإلكتروني مسجل بالفعل. يرجى استخدام بريد آخر أو تسجيل الدخول.";
  }

  if (
    code === "auth/weak-password" ||
    msg.includes("password should be at least") ||
    msg.includes("weak password")
  ) {
    return "يجب أن تكون كلمة المرور 6 أحرف على الأقل.";
  }

  if (
    error.status === 429 ||
    code === "over_email_send_rate_limit" ||
    code === "auth/too-many-requests" ||
    msg.includes("rate limit") ||
    msg.includes("too many requests")
  ) {
    return "تم تجاوز الحد المسموح لإرسال رسائل البريد الإلكتروني مؤقتاً. يرجى الانتظار بضع دقائق والمحاولة مجدداً.";
  }

  if (code === "auth/invalid-email" || msg.includes("invalid email")) {
    return "صيغة البريد الإلكتروني غير صحيحة.";
  }

  if (error.message && typeof error.message === "string") {
    return error.message;
  }

  return "حدث خطأ أثناء إنشاء الحساب. يرجى المحاولة لاحقًا.";
};

/**
 * Maps Firebase Firestore error codes to clear, friendly Arabic messages
 * @param {Error|Object} error - Firebase Firestore error object
 * @returns {string} - Arabic error message
 */
export const getFirestoreErrorMessageAr = (error) => {
  if (!error) {
    return "حدث خطأ غير متوقع في قاعدة البيانات. يرجى المحاولة لاحقاً.";
  }

  // Handle string errors
  if (typeof error === "string") {
    return error;
  }

  const code = error.code || "";
  const message = error.message || "";

  // Check for document size limit exceed (1MB limit in Firestore)
  if (
    code === "resource-exhausted" ||
    (code === "invalid-argument" && (message.includes("limit") || message.includes("too large") || message.includes("exceeds"))) ||
    message.includes("exceeds the 1 MiB limit") ||
    message.includes("maximum document size") ||
    message.includes("too large")
  ) {
    return "حجم الخدمة كبير جداً (غالباً بسبب كثرة الصور أو كبر حجمها في المعرض أو الغلاف). يرجى تقليل عدد الصور أو رفع صور بحجم أصغر، ثم المحاولة مرة أخرى.";
  }

  switch (code) {
    case "permission-denied":
      return "تم رفض العملية: ليس لديك الصلاحية لحفظ الخدمة. يرجى التأكد من تسجيل الدخول أو إكمال بيانات الهوية وتفعيل حساب مقدم الخدمة.";
    case "unavailable":
      return "قاعدة البيانات غير متصلة حالياً. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.";
    case "deadline-exceeded":
      return "انتهت مهلة الاتصال بالخادم. يرجى المحاولة مرة أخرى.";
    default:
      return "حدث خطأ أثناء حفظ الخدمة. يرجى التحقق من المدخلات والمحاولة مرة أخرى.";
  }
};

