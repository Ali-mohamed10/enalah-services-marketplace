/**
 * Map Postgres snake_case profiles ↔ camelCase used across the existing UI.
 */

export function profileFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    username: row.username,
    phoneNumber: row.phone_number,
    jobTitle: row.job_title,
    region: row.region,
    userType: row.user_type,
    role: row.role,
    entityType: row.entity_type,
    profileImageUrl: row.profile_image_url,
    profileImageBase64: "",
    walletBalance: Number(row.wallet_balance ?? 0),
    balance: Number(row.wallet_balance ?? 0),
    verificationStatus: row.verification_status,
    verifiedIdentity: row.verified_identity,
    verificationData: row.verification_data || {},
    emailVerified: row.email_verified,
    favorites: row.favorites || [],
    sellerStats: row.seller_stats || {},
    successfulPurchases: row.successful_purchases ?? 0,
    termsAccepted: row.terms_accepted,
    termsAcceptedAt: row.terms_accepted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastSeen: row.last_seen,
    last_seen: row.last_seen,
    firebaseUid: row.firebase_uid,
    // Keep raw for advanced callers
    _raw: row,
  };
}

export function profileToDb(data) {
  const out = {};
  if (data.fullName !== undefined) out.full_name = data.fullName;
  if (data.email !== undefined) out.email = data.email;
  if (data.username !== undefined) out.username = data.username;
  if (data.phoneNumber !== undefined) out.phone_number = data.phoneNumber;
  if (data.jobTitle !== undefined) out.job_title = data.jobTitle;
  if (data.region !== undefined) out.region = data.region;
  if (data.userType !== undefined) out.user_type = data.userType;
  if (data.role !== undefined) out.role = data.role;
  if (data.entityType !== undefined) out.entity_type = data.entityType;
  if (data.profileImageUrl !== undefined)
    out.profile_image_url = data.profileImageUrl;
  if (data.walletBalance !== undefined) out.wallet_balance = data.walletBalance;
  if (data.verificationStatus !== undefined)
    out.verification_status = data.verificationStatus;
  if (data.verifiedIdentity !== undefined)
    out.verified_identity = data.verifiedIdentity;
  if (data.verificationData !== undefined)
    out.verification_data = data.verificationData;
  if (data.emailVerified !== undefined) out.email_verified = data.emailVerified;
  if (data.favorites !== undefined) out.favorites = data.favorites;
  if (data.sellerStats !== undefined) out.seller_stats = data.sellerStats;
  if (data.successfulPurchases !== undefined)
    out.successful_purchases = data.successfulPurchases;
  if (data.termsAccepted !== undefined) out.terms_accepted = data.termsAccepted;
  if (data.termsAcceptedAt !== undefined)
    out.terms_accepted_at = data.termsAcceptedAt;
  if (data.lastSeen !== undefined) out.last_seen = data.lastSeen;
  if (data.last_seen !== undefined) out.last_seen = data.last_seen;
  out.updated_at = new Date().toISOString();
  return out;
}
