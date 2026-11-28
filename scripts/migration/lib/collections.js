/**
 * Firestore collections and import plan aligned with
 * supabase/migrations/20260410120000_initial_schema.sql
 */

export const TOP_LEVEL_COLLECTIONS = [
  "users",
  "services",
  "orders",
  "chats",
  "transactions",
  "walletTransactions",
  "walletBalances",
  "notifications",
  "adminNotifications",
  "reviews",
  "withdrawRequests",
  "problemReports",
  "discountCodes",
  "siteSettings",
  "emailCampaigns",
  "emailVerifications",
  "identityVerificationRequests",
  "serviceVerificationRequests",
  "contact",
  "customerNotes",
  "communityPosts",
  "missingServices",
  "payoutLogs",
];

export const SUBCOLLECTIONS = {
  chats: [{ name: "messages", nested: [{ name: "chunks" }] }],
  users: [{ name: "notifications" }, { name: "chatMetadata" }],
  services: [{ name: "viewers" }],
  identityVerificationRequests: [{ name: "documents" }],
  communityPosts: [{ name: "comments" }],
  missingServices: [{ name: "comments" }],
};

/**
 * Import order (FK-safe). `map` selects a transform in 04-import-firestore.js
 */
export const IMPORT_PLAN = [
  { source: "users", table: "profiles", map: "profile" },
  { source: "siteSettings", table: "site_settings", map: "site_setting" },
  { source: "discountCodes", table: "discount_codes", map: "discount_code" },
  { source: "services", table: "services", map: "service" },
  { source: "services__viewers", table: "service_views", map: "service_view" },
  { source: "orders", table: "orders", map: "order" },
  { source: "chats", table: "chats", map: "chat" },
  { source: "chats__messages", table: "messages", map: "message" },
  { source: "reviews", table: "reviews", map: "review" },
  { source: "transactions", table: "ledger_transactions", map: "ledger" },
  {
    source: "walletTransactions",
    table: "wallet_transactions",
    map: "wallet_tx",
  },
  { source: "notifications", table: "notifications", map: "notification" },
  {
    source: "adminNotifications",
    table: "notifications",
    map: "admin_notification",
  },
  {
    source: "users__notifications",
    table: "notifications",
    map: "user_notification",
  },
  {
    source: "users__chatMetadata",
    table: "chat_read_state",
    map: "chat_read",
  },
  {
    source: "withdrawRequests",
    table: "withdraw_requests",
    map: "withdraw",
  },
  {
    source: "problemReports",
    table: "problem_reports",
    map: "problem_report",
  },
  { source: "contact", table: "contact_messages", map: "contact" },
  { source: "customerNotes", table: "customer_notes", map: "customer_note" },
  { source: "emailCampaigns", table: "email_campaigns", map: "email_campaign" },
  {
    source: "emailVerifications",
    table: "email_verifications",
    map: "email_verification",
  },
  {
    source: "identityVerificationRequests",
    table: "identity_verification_requests",
    map: "identity_request",
  },
  {
    source: "identityVerificationRequests__documents",
    table: "identity_documents",
    map: "identity_document",
  },
  {
    source: "serviceVerificationRequests",
    table: "service_verification_requests",
    map: "service_verification",
  },
  { source: "communityPosts", table: "posts", map: "community_post" },
  {
    source: "communityPosts__comments",
    table: "post_comments",
    map: "post_comment",
  },
  { source: "missingServices", table: "posts", map: "missing_service" },
  {
    source: "missingServices__comments",
    table: "post_comments",
    map: "post_comment",
  },
  { source: "payoutLogs", table: "payout_logs", map: "payout_log" },
];

/** Note: walletBalances is merged into profiles.wallet_balance during profile map */

export const STORAGE_PREFIX_MAP = {
  "profile-images": "profile-images",
  services: "services",
  community: "community",
  chat: "chat",
  verification: "verification",
};

export const URL_REWRITE_TARGETS = [
  { table: "profiles", columns: ["profile_image_url"] },
  {
    table: "services",
    columns: ["cover_image_url", "verification_document_url"],
  },
  { table: "messages", columns: ["content"] },
  {
    table: "identity_verification_requests",
    columns: [],
  },
  { table: "identity_documents", columns: ["document_url"] },
  { table: "posts", columns: ["image_urls"] },
];
