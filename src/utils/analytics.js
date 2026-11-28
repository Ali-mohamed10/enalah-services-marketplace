/**
 * Google Analytics 4 (GA4) Utility Functions
 *
 * Lightweight, safe wrapper around window.gtag.
 * - Checks for window & window.gtag existence before invoking.
 * - Zero external animation / tracking dependencies to keep bundle minimal.
 * - Provides standard formatting for eCommerce and custom conversion events.
 */

/**
 * Dispatches an event to Google Analytics 4 via gtag.
 *
 * @param {string} eventName - Name of the GA4 event (e.g. 'purchase', 'sign_up')
 * @param {Record<string, any>} [params={}] - Event parameters
 */
export const trackEvent = (eventName, params = {}) => {
  if (typeof window === "undefined") return;

  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, params);

      if (import.meta.env.DEV) {
        console.debug(`[GA4 Event] 📡 ${eventName}:`, params);
      }
    } else if (import.meta.env.DEV) {
      console.warn(`[GA4 Event] window.gtag is not available for event: ${eventName}`, params);
    }
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error(`[GA4 Event Error] Failed to track ${eventName}:`, error);
    }
  }
};

/**
 * Standard Conversions / Key Events helpers
 */

// 1. Sign Up (Account created)
export const trackSignUp = (method = "email", userType = "buyer") => {
  trackEvent("sign_up", {
    method,
    user_type: userType,
  });
};

// 2. Purchase (Service purchase completed)
export const trackPurchase = ({
  orderId,
  value,
  currency = "SAR",
  serviceId,
  serviceTitle,
  sellerId,
}) => {
  trackEvent("purchase", {
    transaction_id: String(orderId),
    value: Number(value || 0),
    currency,
    items: [
      {
        item_id: String(serviceId || ""),
        item_name: String(serviceTitle || ""),
        price: Number(value || 0),
        quantity: 1,
      },
    ],
    seller_id: sellerId || undefined,
  });
};

// 3. Add to Wallet (Wallet recharge completed)
export const trackAddToWallet = ({ amount, orderId, method = "paytabs" }) => {
  trackEvent("add_to_wallet", {
    transaction_id: String(orderId || ""),
    value: Number(amount || 0),
    currency: "SAR",
    payment_method: method,
  });
};

// 4. Service Created (Seller published a service)
export const trackServiceCreated = ({ serviceId, title, category, price }) => {
  trackEvent("service_created", {
    service_id: String(serviceId || ""),
    service_title: String(title || ""),
    service_category: String(category || ""),
    price: Number(price || 0),
  });
};

// 5. Contact Seller (Chat opened / initiated with a seller)
export const trackContactSeller = ({ sellerId, source = "service_page", serviceId }) => {
  trackEvent("contact_seller", {
    seller_id: String(sellerId || ""),
    source,
    ...(serviceId ? { service_id: String(serviceId) } : {}),
  });
};

// 6. Search (User searched for services)
export const trackSearch = ({ query, resultsCount = 0 }) => {
  if (!query || !query.trim()) return;
  trackEvent("search", {
    search_term: query.trim(),
    results_count: Number(resultsCount || 0),
  });
};

// 7. View Service (User viewed service details page)
export const trackViewService = ({ serviceId, title, category, price, sellerId }) => {
  trackEvent("view_service", {
    service_id: String(serviceId || ""),
    service_title: String(title || ""),
    service_category: String(category || ""),
    price: Number(price || 0),
    seller_id: sellerId || undefined,
  });
};

// 8. WhatsApp Click (User clicked floating WhatsApp CTA)
export const trackWhatsAppClick = ({ page = "", source = "floating_cta" } = {}) => {
  trackEvent("whatsapp_click", {
    page_location: page || (typeof window !== "undefined" ? window.location.pathname : ""),
    source,
    contact_target: "support",
  });
};
