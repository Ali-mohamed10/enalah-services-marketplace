const fs = require("fs");
const src = fs.readFileSync("src/services/firebaseService.js", "utf8");
const orig = [
  "fetchOrder",
  "updateOrder",
  "updateOrderStatus",
  "subscribeToOrders",
  "subscribeToSellerIncomingOrders",
  "subscribeToIncomingOrdersCount",
  "subscribeToBuyerOrdersCount",
  "getOrderByChatId",
  "createChat",
  "createOrderChat",
  "sendSystemMessage",
  "sendMessage",
  "subscribeToMessages",
  "getChatById",
  "getServiceById",
  "updateServiceData",
  "deleteService",
  "getUserPublicData",
  "getUserFullData",
  "toggleFavoriteService",
  "checkIsFavorite",
  "getUserFavorites",
  "creditSellerBalance",
  "markOrderAsCompleted",
  "getUserTransactions",
  "createNotification",
  "subscribeToNotifications",
  "cancelOrderBySeller",
  "cancelOrderByBuyer",
  "adminReleaseToBuyer",
  "adminReleaseToSeller",
  "subscribeToAdminNotifications",
  "getAdminNotification",
  "checkReviewExists",
  "submitReview",
  "subscribeToSellerReviews",
  "createWithdrawRequest",
  "subscribeToWithdrawRequests",
  "subscribeToWithdrawRequest",
  "getWalletBalance",
  "subscribeToWalletBalance",
  "markNotificationAsRead",
  "markAllNotificationsAsRead",
  "getSellerReviews",
  "createProblemReport",
  "subscribeToProblemReports",
  "subscribeToPendingProblemReportsCount",
  "markReportAsReviewed",
  "hasOrderPendingReport",
  "createAdminNotification",
  "subscribeToGeneralAdminNotifications",
  "markAdminGeneralNotificationsAsRead",
  "subscribeToPendingWithdrawRequests",
  "subscribeToAllWithdrawRequestsAdmin",
  "approveWithdrawRequest",
  "rechargeWallet",
  "purchaseServiceWithWallet",
  "purchaseServiceDeferred",
  "sendDeferredPaymentNotification",
  "submitDeferredPaymentDocument",
  "subscribeToPendingDeferredPayments",
  "approveDeferredPaymentDocument",
  "getAllDiscountCodes",
  "addDiscountCode",
  "updateDiscountCode",
  "deleteDiscountCode",
  "validateDiscountCode",
  "getPromoBannerSettings",
  "updatePromoBannerSettings",
  "subscribeToPromoBannerSettings",
  "getServiceViewers",
];

const blocks = [...src.matchAll(/export\s*\{([\s\S]*?)\}/g)];
const last = blocks[blocks.length - 1][1];
const exported = last
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

console.log("orig", orig.length, "exported", exported.length);
console.log("missing", orig.filter((n) => !exported.includes(n)));
console.log("extra", exported.filter((n) => !orig.includes(n)));
console.log(
  "firebase leftover",
  /from ['"]firebase|firebase\/firestore|from ['"]\.\.\/firebase/.test(src),
);
console.log("supabase client", src.includes("supabaseClient"));
console.log("fromDb export", src.includes("export function fromDb"));
console.log("toDb export", src.includes("export function toDb"));
