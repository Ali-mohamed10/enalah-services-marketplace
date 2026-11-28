/**
 * Convert exported Firestore JSON to PostgreSQL INSERT ... ON CONFLICT statements.
 * Uses uid-map.json to remap all Firebase UIDs to Supabase UUIDs.
 * Wraps output in `SET session_replication_role = replica;` for constraint-safe importing.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { IMPORT_PLAN } from "./lib/collections.js";
import { UidMapper } from "./lib/idMap.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "data", "firestore");
const outDir = path.join(__dirname, "data", "firestore_sql");

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const mapper = new UidMapper();
const mapFile = path.join(__dirname, "data", "auth", "uid-map.json");
if (fs.existsSync(mapFile)) {
  mapper.loadJSON(JSON.parse(fs.readFileSync(mapFile, "utf8")));
} else {
  console.warn("uid-map.json not found!");
}
const knownUids = new Set(mapper.firebaseToSupabase.keys());
const uid = (v) => mapper.remapIfUid(v, knownUids);
const uids = (arr) => mapper.remapArray(arr, knownUids);

function num(v, fallback = null) {
  if (v == null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function loadJson(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

const TEXT_ARRAY_COLUMNS = new Set([
  'chats.participants',
  'messages.read_by',
  'posts.image_urls',
  'profiles.favorites',
  'services.categories',
  'services.gallery_image_urls',
]);

function escapeSqlValue(val, table = '', col = '') {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "NULL";

  const key = table && col ? `${table}.${col}` : '';
  if (TEXT_ARRAY_COLUMNS.has(key)) {
    const arr = Array.isArray(val) ? val : (val ? [String(val)] : []);
    if (arr.length === 0) return "ARRAY[]::text[]";
    return `ARRAY[${arr.map(s => `'${String(s).replace(/'/g, "''")}'`).join(", ")}]::text[]`;
  }

  if (Array.isArray(val) || (typeof val === "object" && val !== null)) {
    return `'${JSON.stringify(val).replace(/'/g, "''")}'::jsonb`;
  }

  return `'${String(val).replace(/'/g, "''")}'`;
}

const maps = {
  profile(doc) {
    const firebaseUid = doc.id;
    const id = uid(firebaseUid);
    const balance = num(doc.walletBalance) ?? num(doc.balance) ?? num(doc.wallet) ?? 0;
    return {
      id,
      firebase_uid: firebaseUid,
      full_name: doc.fullName ?? null,
      email: doc.email ?? null,
      username: doc.username ?? null,
      phone_number: doc.phoneNumber ?? null,
      job_title: doc.jobTitle ?? null,
      region: doc.region ?? null,
      user_type: doc.userType ?? null,
      role: doc.role === "admin" ? "admin" : "user",
      entity_type: doc.entityType ?? null,
      profile_image_url: doc.profileImageUrl || null,
      wallet_balance: balance,
      verification_status: doc.verificationStatus ?? "not_submitted",
      verified_identity: !!doc.verifiedIdentity,
      email_verified: !!doc.emailVerified,
      favorites: Array.isArray(doc.favorites) ? doc.favorites.map(String) : [],
      seller_stats: doc.sellerStats || {},
      successful_purchases: num(doc.successfulPurchases, 0) || 0,
      terms_accepted: !!doc.termsAccepted,
      terms_accepted_at: doc.termsAcceptedAt || null,
      created_at: doc.createdAt || new Date().toISOString(),
      updated_at: doc.updatedAt || new Date().toISOString(),
      verification_data: doc.verificationData || null,
    };
  },
  service(doc) {
    return {
      id: doc.id,
      user_id: uid(doc.userId),
      username: doc.username ?? null,
      title: doc.title ?? "",
      description: doc.description ?? null,
      price: doc.price != null ? String(doc.price) : null,
      price_number: num(doc.priceNumber ?? doc.price),
      delivery_time: doc.deliveryTime ?? null,
      category: doc.category ?? null,
      categories: Array.isArray(doc.categories) ? doc.categories : [],
      main_category: doc.mainCategory ?? null,
      features: doc.features ?? [],
      receive: doc.receive ?? [],
      cover_image_url: doc.coverImageUrl || null,
      gallery_image_urls: Array.isArray(doc.galleryImageUrls) ? doc.galleryImageUrls : [],
      verification_document_url: doc.verificationDocumentUrl || null,
      status: doc.status || "draft",
      created_at: doc.createdAt || new Date().toISOString(),
      updated_at: doc.updatedAt || doc.createdAt || new Date().toISOString(),
    };
  },
  service_view(doc) {
    return {
      service_id: doc._parentId,
      viewer_id: uid(doc.viewerId || doc.id),
      view_count: num(doc.viewCount, 1) || 1,
      last_viewed_at: doc.lastViewedAt || new Date().toISOString(),
    };
  },
  order(doc) {
    return {
      id: doc.id,
      order_number: doc.orderNumber ?? null,
      service_id: doc.serviceId ?? null,
      service_title: doc.serviceTitle ?? null,
      buyer_id: uid(doc.buyerId),
      seller_id: uid(doc.sellerId),
      amount: num(doc.amount, 0) || 0,
      tax_amount: num(doc.taxAmount, 0),
      tax_rate: num(doc.taxRate, 0),
      total_amount: num(doc.totalAmount ?? doc.amount, 0) || 0,
      description: doc.description ?? null,
      type: doc.type ?? null,
      status: doc.status || "pending",
      payment_method: doc.paymentMethod ?? null,
      payment_type: doc.paymentType ?? null,
      deferred_amount: num(doc.deferredAmount),
      deferred_payment_status: doc.deferredPaymentStatus ?? null,
      chat_id: doc.chatId ?? null,
      seller_amount: num(doc.sellerAmount),
      platform_fee: num(doc.platformFee),
      successful_purchase_counted: !!doc.successfulPurchaseCounted,
      wallet_credited: !!doc.walletCredited,
      payment_reference: doc.payment_reference || doc.paymentReference || null,
      created_at: doc.createdAt || new Date().toISOString(),
      updated_at: doc.updatedAt || new Date().toISOString(),
      completed_at: doc.completedAt || null,
    };
  },
  chat(doc) {
    return {
      id: doc.id,
      participants: uids(doc.participants || []),
      buyer_id: uid(doc.buyerId),
      seller_id: uid(doc.sellerId),
      order_id: doc.orderId ?? null,
      service_id: doc.serviceId ?? null,
      service_title: doc.serviceTitle ?? null,
      amount: num(doc.amount),
      last_message: doc.lastMessage ?? null,
      last_message_ar: doc.lastMessageAr ?? null,
      last_message_en: doc.lastMessageEn ?? null,
      last_message_sender_id: uid(doc.lastMessageSenderId),
      last_message_read: !!doc.lastMessageRead,
      reminder_24h_sent: !!doc.reminder24hSent,
      reminder_48h_sent: !!doc.reminder48hSent,
      unanswered_reminder_count: num(doc.unansweredReminderCount, 0) || 0,
      created_at: doc.createdAt || new Date().toISOString(),
      updated_at: doc.updatedAt || new Date().toISOString(),
      last_updated: doc.lastUpdated || doc.updatedAt || new Date().toISOString(),
    };
  },
  message(doc) {
    return {
      id: doc.id,
      chat_id: doc._parentId || doc.chatId,
      sender_id: doc.senderId === "system" ? "system" : uid(doc.senderId),
      receiver_id: uid(doc.receiverId),
      text: doc.text ?? null,
      type: doc.type || "text",
      content: doc.content ?? null,
      file_name: doc.fileName ?? null,
      file_size: num(doc.fileSize),
      is_chunked: !!doc.isChunked,
      chunk_count: num(doc.chunkCount),
      read: !!doc.read,
      read_by: uids(doc.readBy || []),
      created_at: doc.createdAt || new Date().toISOString(),
    };
  },
  review(doc) {
    return {
      id: doc.id,
      order_id: doc.orderId,
      seller_id: uid(doc.sellerId),
      buyer_id: uid(doc.buyerId),
      rating: num(doc.rating, 5),
      comment: doc.comment ?? null,
      created_at: doc.createdAt || new Date().toISOString(),
    };
  },
  ledger(doc) {
    return {
      id: doc.id,
      order_id: doc.orderId ?? null,
      seller_id: uid(doc.sellerId),
      buyer_id: uid(doc.buyerId),
      service_id: doc.serviceId ?? null,
      amount: num(doc.amount, 0) || 0,
      seller_received: num(doc.sellerReceived),
      platform_fee: num(doc.platformFee),
      type: doc.type ?? null,
      status: doc.status || "completed",
      created_at: doc.createdAt || new Date().toISOString(),
    };
  },
  wallet_tx(doc) {
    return {
      id: doc.id,
      order_id: doc.orderId ?? null,
      buyer_id: uid(doc.buyerId),
      seller_id: uid(doc.sellerId),
      amount: num(doc.amount),
      original_amount: num(doc.originalAmount),
      seller_amount: num(doc.sellerAmount),
      commission: num(doc.commission),
      type: doc.type ?? null,
      status: doc.status ?? null,
      created_at: doc.createdAt || new Date().toISOString(),
    };
  },
  notification(doc) {
    return {
      id: doc.id,
      user_id: uid(doc.userId) || doc.userId || "unknown",
      role: doc.role ?? null,
      type: doc.type ?? null,
      title: doc.title ?? null,
      message: doc.message ?? null,
      read: !!doc.read,
      read_at: doc.readAt || null,
      service_id: doc.serviceId ?? null,
      order_id: doc.orderId ?? null,
      withdraw_id: doc.withdrawId ?? null,
      viewer_id: uid(doc.viewerId),
      link: doc.link ?? null,
      created_at: doc.createdAt || new Date().toISOString(),
    };
  },
  admin_notification(doc) {
    return maps.notification({
      ...doc,
      role: doc.role || "admin",
      user_id: doc.userId || "admin",
    });
  },
  user_notification(doc) {
    return maps.notification({
      ...doc,
      userId: doc._parentId,
      id: `${doc._parentId}_${doc.id}`,
    });
  },
  chat_read(doc) {
    return {
      user_id: uid(doc._parentId),
      chat_id: doc.id,
      last_read_at: doc.lastRead || doc.lastReadAt || new Date().toISOString(),
    };
  },
  withdraw(doc) {
    return {
      id: doc.id,
      user_id: uid(doc.userId),
      seller_id: uid(doc.sellerId || doc.userId),
      email: doc.email ?? null,
      amount: num(doc.amount, 0) || 0,
      seller_bank_info: doc.sellerBankInfo || {},
      status: doc.status || "pending",
      withdraw_id: doc.withdrawId ?? null,
      created_at: doc.createdAt || new Date().toISOString(),
      updated_at: doc.updatedAt || new Date().toISOString(),
      approved_at: doc.approvedAt || null,
    };
  },
  problem_report(doc) {
    return {
      id: doc.id,
      order_id: doc.orderId ?? null,
      service_id: doc.serviceId ?? null,
      seller_id: uid(doc.sellerId),
      buyer_id: uid(doc.buyerId),
      message: doc.message ?? null,
      status: doc.status || "pending",
      created_at: doc.createdAt || new Date().toISOString(),
      resolved_at: doc.resolvedAt || null,
    };
  },
  contact(doc) {
    return {
      id: doc.id,
      full_name: doc.fullName ?? null,
      email: doc.email ?? null,
      message: doc.message || "",
      status: doc.status || "pending",
      created_at: doc.createdAt || new Date().toISOString(),
    };
  },
  customer_note(doc) {
    return {
      id: doc.id,
      full_name: doc.fullName ?? null,
      email: doc.email ?? null,
      message: doc.message || "",
      type: doc.type ?? null,
      status: doc.status || "pending",
      created_at: doc.createdAt || new Date().toISOString(),
    };
  },
  email_campaign(doc) {
    return {
      id: doc.id,
      subject: doc.campaignName || doc.subject || null,
      body_html: doc.template || doc.bodyHtml || null,
      audience: doc.targetAudience || doc.audience || null,
      status: doc.status || "sent",
      sent_count: num(doc.sentCount, 0) || 0,
      metadata: doc,
      created_at: doc.createdAt || new Date().toISOString(),
      sent_at: doc.sentAt || null,
    };
  },
  email_verification(doc) {
    return {
      id: doc.id,
      user_id: uid(doc.userId),
      email: doc.email || "",
      token: doc.token ?? null,
      verified: !!doc.used || !!doc.verified,
      expires_at: doc.expiresAt || null,
      created_at: doc.createdAt || new Date().toISOString(),
      verified_at: doc.verifiedAt || null,
    };
  },
  identity_request(doc) {
    return {
      id: doc.id,
      user_id: uid(doc.userId),
      user_email: doc.userEmail ?? null,
      full_name: doc.fullName ?? null,
      verification_data: doc.verificationData || {},
      status: doc.status || "pending",
      reviewer_note: doc.reviewerNote ?? null,
      created_at: doc.createdAt || new Date().toISOString(),
      updated_at: doc.updatedAt || new Date().toISOString(),
      reviewed_at: doc.reviewedAt || null,
    };
  },
  identity_document(doc) {
    return {
      id: doc.id,
      request_id: doc._parentId,
      document_url: doc.url || doc.documentUrl || doc.fileUrl || null,
      document_type: doc.type || doc.documentType || null,
      uploaded_at: doc.uploadedAt || doc.createdAt || new Date().toISOString(),
    };
  },
  service_verification(doc) {
    return {
      id: doc.id,
      service_id: doc.serviceId ?? null,
      user_id: uid(doc.userId),
      user_email: doc.userEmail ?? null,
      full_name: doc.fullName ?? null,
      service_title: doc.serviceTitle ?? null,
      verification_document_url: doc.verificationDocumentUrl || doc.documentUrl || null,
      status: doc.status || "pending",
      reviewer_note: doc.reviewerNote ?? null,
      created_at: doc.createdAt || new Date().toISOString(),
      updated_at: doc.updatedAt || new Date().toISOString(),
      reviewed_at: doc.reviewedAt || null,
    };
  },
  community_post(doc) {
    return {
      id: doc.id,
      kind: "community",
      author_id: uid(doc.userId || doc.authorId),
      title: doc.title ?? null,
      body: doc.content || doc.body || null,
      image_urls: Array.isArray(doc.fileUrls) ? doc.fileUrls : Array.isArray(doc.imageUrls) ? doc.imageUrls : [],
      status: doc.status || "published",
      metadata: { fullName: doc.fullName },
      created_at: doc.createdAt || new Date().toISOString(),
      updated_at: doc.updatedAt || new Date().toISOString(),
    };
  },
  missing_service(doc) {
    return {
      id: doc.id,
      kind: "missing_service",
      author_id: uid(doc.userId || doc.authorId),
      title: doc.title ?? null,
      body: doc.content || doc.body || null,
      image_urls: Array.isArray(doc.fileUrls) ? doc.fileUrls : [],
      status: doc.status || "published",
      metadata: { fullName: doc.fullName },
      created_at: doc.createdAt || new Date().toISOString(),
      updated_at: doc.updatedAt || new Date().toISOString(),
    };
  },
  post_comment(doc) {
    return {
      id: `${doc._parentId}_${doc.id}`,
      post_id: doc._parentId,
      author_id: uid(doc.userId || doc.authorId),
      body: doc.content || doc.body || "",
      created_at: doc.createdAt || new Date().toISOString(),
      updated_at: doc.updatedAt || new Date().toISOString(),
    };
  },
  site_setting(doc) {
    return {
      key: doc.id,
      value: { ...doc, id: undefined },
      updated_at: doc.updatedAt || new Date().toISOString(),
    };
  },
  discount_code(doc) {
    return {
      id: doc.id,
      code: String(doc.code || doc.id).toUpperCase(),
      percent_off: num(doc.percentage ?? doc.percentOff),
      amount_off: num(doc.amountOff),
      active: doc.active !== false,
      max_uses: num(doc.maxUses),
      used_count: num(doc.usedCount, 0) || 0,
      expires_at: doc.expiresAt || null,
      metadata: doc,
      created_at: doc.createdAt || new Date().toISOString(),
    };
  },
  payout_log(doc) {
    return {
      id: doc.id,
      payload: doc,
      created_at: doc.createdAt || new Date().toISOString(),
    };
  },
};

function generateSqlForTable(table, rows, conflictKey) {
  if (!rows || rows.length === 0) return "";
  const cols = Object.keys(rows[0]);
  const lines = [];

  for (const row of rows) {
    const valStrs = cols.map(c => escapeSqlValue(row[c], table, c));
    let updateCols = cols.filter(c => !conflictKey.split(",").map(k => k.trim()).includes(c));
    let updateClause = "";
    if (updateCols.length > 0) {
      updateClause = `DO UPDATE SET ` + updateCols.map(c => `${c} = EXCLUDED.${c}`).join(", ");
    } else {
      updateClause = `DO NOTHING`;
    }

    lines.push(
      `INSERT INTO public.${table} (${cols.join(", ")}) VALUES (${valStrs.join(", ")}) ON CONFLICT (${conflictKey}) ${updateClause};`
    );
  }
  return lines.join("\n");
}

function generateProfilesUpdate(rows) {
  const lines = [];
  for (const r of rows) {
    const sets = [];
    if (r.full_name) sets.push(`full_name = ${escapeSqlValue(r.full_name, 'profiles', 'full_name')}`);
    if (r.username) sets.push(`username = ${escapeSqlValue(r.username, 'profiles', 'username')}`);
    if (r.phone_number) sets.push(`phone_number = ${escapeSqlValue(r.phone_number, 'profiles', 'phone_number')}`);
    if (r.job_title) sets.push(`job_title = ${escapeSqlValue(r.job_title, 'profiles', 'job_title')}`);
    if (r.region) sets.push(`region = ${escapeSqlValue(r.region, 'profiles', 'region')}`);
    if (r.user_type) sets.push(`user_type = ${escapeSqlValue(r.user_type, 'profiles', 'user_type')}`);
    if (r.role) sets.push(`role = ${escapeSqlValue(r.role, 'profiles', 'role')}`);
    if (r.entity_type) sets.push(`entity_type = ${escapeSqlValue(r.entity_type, 'profiles', 'entity_type')}`);
    if (r.profile_image_url) sets.push(`profile_image_url = ${escapeSqlValue(r.profile_image_url, 'profiles', 'profile_image_url')}`);
    if (r.wallet_balance != null) sets.push(`wallet_balance = ${r.wallet_balance}`);
    if (r.verification_status) sets.push(`verification_status = ${escapeSqlValue(r.verification_status, 'profiles', 'verification_status')}`);
    sets.push(`verified_identity = ${r.verified_identity ? "true" : "false"}`);
    sets.push(`email_verified = ${r.email_verified ? "true" : "false"}`);
    if (r.favorites && r.favorites.length) sets.push(`favorites = ${escapeSqlValue(r.favorites, 'profiles', 'favorites')}`);
    if (r.seller_stats) sets.push(`seller_stats = ${escapeSqlValue(r.seller_stats, 'profiles', 'seller_stats')}`);
    if (r.successful_purchases != null) sets.push(`successful_purchases = ${r.successful_purchases}`);
    sets.push(`terms_accepted = ${r.terms_accepted ? "true" : "false"}`);
    if (r.terms_accepted_at) sets.push(`terms_accepted_at = ${escapeSqlValue(r.terms_accepted_at, 'profiles', 'terms_accepted_at')}`);
    if (r.verification_data) sets.push(`verification_data = ${escapeSqlValue(r.verification_data, 'profiles', 'verification_data')}`);

    if (sets.length > 0) {
      lines.push(
        `UPDATE public.profiles SET ${sets.join(", ")} WHERE id = ${escapeSqlValue(r.id, 'profiles', 'id')} OR firebase_uid = ${escapeSqlValue(r.firebase_uid, 'profiles', 'firebase_uid')};`
      );
    }
  }
  return lines.join("\n");
}

async function main() {
  console.log("Generating SQL for Firestore import...");
  const generatedFiles = [];

  // Group steps into chunks to execute cleanly
  const sections = {
    "01_profiles.sql": ["users"],
    "02_settings_and_codes.sql": ["siteSettings", "discountCodes"],
    "03_services.sql": ["services", "services__viewers"],
    "04_orders.sql": ["orders", "transactions", "walletTransactions"],
    "05_chats_messages.sql": ["chats", "chats__messages", "users__chatMetadata"],
    "06_verifications.sql": ["emailVerifications", "identityVerificationRequests", "identityVerificationRequests__documents", "serviceVerificationRequests"],
    "07_community_posts.sql": ["communityPosts", "communityPosts__comments", "missingServices", "missingServices__comments"],
    "08_misc_and_notifications.sql": ["reviews", "notifications", "adminNotifications", "users__notifications", "contact", "customerNotes", "emailCampaigns"],
  };

  for (const [filename, sources] of Object.entries(sections)) {
    let sql = `DO $$\nBEGIN\n  SET session_replication_role = replica;\n\n`;

    for (const source of sources) {
      const step = IMPORT_PLAN.find(p => p.source === source);
      if (!step) continue;
      const file = path.join(dataDir, `${step.source}.json`);
      const docs = loadJson(file);
      if (!docs || docs.length === 0) continue;

      const transform = maps[step.map];
      if (!transform) continue;

      const rows = [];
      for (const d of docs) {
        try {
          const row = transform(d);
          if (row) rows.push(row);
        } catch (e) {
          console.error(`Transform failed for ${source}/${d.id}:`, e.message);
        }
      }

      if (step.table === "profiles") {
        sql += `  -- UPDATE PROFILES (${rows.length} rows)\n`;
        sql += generateProfilesUpdate(rows).split("\n").map(l => "  " + l).join("\n") + "\n\n";
      } else {
        const conflictKey = step.table === "service_views"
          ? "service_id, viewer_id"
          : step.table === "chat_read_state"
          ? "user_id, chat_id"
          : step.table === "site_settings"
          ? "key"
          : "id";

        sql += `  -- INSERT INTO ${step.table} (${rows.length} rows from ${source})\n`;
        sql += generateSqlForTable(step.table, rows, conflictKey).split("\n").map(l => "  " + l).join("\n") + "\n\n";
      }
    }

    sql += `  SET session_replication_role = DEFAULT;\nEND $$;\n`;

    const outPath = path.join(outDir, filename);
    fs.writeFileSync(outPath, sql, "utf8");
    console.log(`Generated ${filename} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`);
    generatedFiles.push(filename);
  }

  console.log(`Done! Generated ${generatedFiles.length} SQL files in data/firestore_sql/`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
