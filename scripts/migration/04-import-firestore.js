/**
 * Import exported Firestore JSON into Supabase Postgres tables.
 * Remaps Firebase UIDs using data/auth/uid-map.json.
 * Idempotent upserts by primary key.
 *
 * Usage: node 04-import-firestore.js
 */
import fs from "node:fs";
import path from "node:path";
import { getMigrationRoot } from "./lib/firebaseAdmin.js";
import { getSupabaseAdmin } from "./lib/supabaseAdmin.js";
import { IMPORT_PLAN } from "./lib/collections.js";
import { UidMapper } from "./lib/idMap.js";
import { MigrationReport, safeLog } from "./lib/report.js";
import { normalizeTimestamp } from "./lib/timestamps.js";

function loadJson(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function num(v, fallback = null) {
  if (v == null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function main() {
  return run();
}

async function run() {
  const report = new MigrationReport("04-import-firestore");
  const root = getMigrationRoot();
  const dataDir = path.join(root, "data", "firestore");
  const supabase = getSupabaseAdmin();

  const mapper = new UidMapper();
  const mapFile = path.join(root, "data", "auth", "uid-map.json");
  if (fs.existsSync(mapFile)) {
    mapper.loadJSON(JSON.parse(fs.readFileSync(mapFile, "utf8")));
  } else {
    report.warn("uid-map.json missing — user FKs may not remap correctly");
  }
  const knownUids = new Set(mapper.firebaseToSupabase.keys());

  const uid = (v) => mapper.remapIfUid(v, knownUids);
  const uids = (arr) => mapper.remapArray(arr, knownUids);

  /** @type {Record<string, Function>} */
  const maps = {
    profile(doc) {
      const firebaseUid = doc.id;
      const id = uid(firebaseUid);
      const balance =
        num(doc.walletBalance) ??
        num(doc.balance) ??
        num(doc.wallet) ??
        0;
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
        favorites: Array.isArray(doc.favorites)
          ? doc.favorites.map(String)
          : [],
        seller_stats: doc.sellerStats || {},
        successful_purchases: num(doc.successfulPurchases, 0) || 0,
        terms_accepted: !!doc.termsAccepted,
        terms_accepted_at: normalizeTimestamp(doc.termsAcceptedAt),
        created_at: normalizeTimestamp(doc.createdAt) || new Date().toISOString(),
        updated_at: normalizeTimestamp(doc.updatedAt) || new Date().toISOString(),
        last_seen: normalizeTimestamp(doc.lastSeen || doc.updatedAt || doc.createdAt) || null,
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
        gallery_image_urls: Array.isArray(doc.galleryImageUrls)
          ? doc.galleryImageUrls
          : [],
        verification_document_url: doc.verificationDocumentUrl || null,
        status: doc.status || "published", // Legacy services without explicit status are published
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
        last_updated:
          doc.lastUpdated || doc.updatedAt || new Date().toISOString(),
      };
    },
    message(doc) {
      return {
        id: doc.id,
        chat_id: doc._parentId || doc.chatId,
        sender_id:
          doc.senderId === "system" ? "system" : uid(doc.senderId),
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
        verification_document_url:
          doc.verificationDocumentUrl || doc.documentUrl || null,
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
        image_urls: Array.isArray(doc.fileUrls)
          ? doc.fileUrls
          : Array.isArray(doc.imageUrls)
            ? doc.imageUrls
            : [],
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

  // Merge walletBalances into profiles after profiles import
  const walletBalances = loadJson(path.join(dataDir, "walletBalances.json"));

  for (const step of IMPORT_PLAN) {
    const file = path.join(dataDir, `${step.source}.json`);
    const docs = loadJson(file);
    if (!docs) {
      report.warn(`Missing export file`, { source: step.source });
      continue;
    }

    const transform = maps[step.map];
    if (!transform) {
      report.error(`No mapper for ${step.map}`);
      continue;
    }

    const rows = [];
    for (const doc of docs) {
      try {
        const row = transform(doc);
        if (row) rows.push(row);
      } catch (err) {
        report.error(`Map failed ${step.source}/${doc.id}`, {
          message: err.message,
        });
      }
    }

    const chunkSize = 200;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const { error } = await supabase.from(step.table).upsert(chunk, {
        onConflict:
          step.table === "service_views"
            ? "service_id,viewer_id"
            : step.table === "chat_read_state"
              ? "user_id,chat_id"
              : "id",
      });
      if (error) {
        report.error(`Upsert failed ${step.table}`, {
          message: error.message,
          chunkStart: i,
        });
      } else {
        report.inc(`${step.table}_upserted`, chunk.length);
      }
    }
    safeLog(`Imported ${step.source} → ${step.table}: ${rows.length}`);
  }

  // Apply legacy walletBalances if higher / present
  if (Array.isArray(walletBalances)) {
    for (const wb of walletBalances) {
      const id = uid(wb.id);
      const bal = num(wb.balance);
      if (id == null || bal == null) continue;
      const { error } = await supabase
        .from("profiles")
        .update({ wallet_balance: bal })
        .eq("id", id);
      if (error) {
        report.error("walletBalances merge failed", {
          id,
          message: error.message,
        });
      } else {
        report.inc("walletBalances_merged");
      }
    }
  }

  // Expand favorites array into favorites table
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, favorites");
  if (profiles) {
    const favRows = [];
    for (const p of profiles) {
      for (const sid of p.favorites || []) {
        favRows.push({
          user_id: p.id,
          service_id: sid,
          created_at: new Date().toISOString(),
        });
      }
    }
    for (let i = 0; i < favRows.length; i += 200) {
      const chunk = favRows.slice(i, i + 200);
      await supabase.from("favorites").upsert(chunk, {
        onConflict: "user_id,service_id",
      });
    }
    report.setCount("favorites_rows", favRows.length);
  }

  report.write();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
