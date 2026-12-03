import { supabase } from "../lib/supabaseClient";

const SETTINGS_KEY = "financials";
const CACHE_KEY = "enalah_financial_settings";

export const DEFAULT_FINANCIAL_SETTINGS = {
  platformProfitPercentage: 10,
  vatPercentage: 15,
};

let inMemorySettings = (() => {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      return {
        platformProfitPercentage:
          typeof parsed.platformProfitPercentage === "number"
            ? parsed.platformProfitPercentage
            : DEFAULT_FINANCIAL_SETTINGS.platformProfitPercentage,
        vatPercentage:
          typeof parsed.vatPercentage === "number"
            ? parsed.vatPercentage
            : DEFAULT_FINANCIAL_SETTINGS.vatPercentage,
      };
    }
  } catch (e) {
    void e;
  }
  return { ...DEFAULT_FINANCIAL_SETTINGS };
})();

const persistCache = (settings) => {
  inMemorySettings = settings;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(settings));
  } catch (e) {
    void e;
  }
};

export const getFinancialSettingsSync = () => inMemorySettings;

export const getFinancialSettings = async () => {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("value, updated_at")
      .eq("key", SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value) {
      const v = data.value;
      const settings = {
        platformProfitPercentage:
          typeof v.platformProfitPercentage === "number"
            ? v.platformProfitPercentage
            : DEFAULT_FINANCIAL_SETTINGS.platformProfitPercentage,
        vatPercentage:
          typeof v.vatPercentage === "number"
            ? v.vatPercentage
            : DEFAULT_FINANCIAL_SETTINGS.vatPercentage,
        updatedAt: data.updated_at || null,
        updatedBy: v.updatedBy || null,
      };
      persistCache(settings);
      return settings;
    }
  } catch (error) {
    console.warn("Failed to fetch financial settings:", error);
  }

  return inMemorySettings;
};

export const updateFinancialSettings = async ({
  platformProfitPercentage,
  vatPercentage,
  adminUid = null,
}) => {
  const profit = Math.max(0, Math.min(100, Number(platformProfitPercentage) || 0));
  const vat = Math.max(0, Math.min(100, Number(vatPercentage) || 0));

  const value = {
    platformProfitPercentage: profit,
    vatPercentage: vat,
    ...(adminUid && { updatedBy: adminUid }),
  };

  const { error } = await supabase.from("site_settings").upsert({
    key: SETTINGS_KEY,
    value,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;

  const updatedSettings = {
    platformProfitPercentage: profit,
    vatPercentage: vat,
    updatedAt: new Date().toISOString(),
  };
  persistCache(updatedSettings);
  return updatedSettings;
};

/**
 * Subscribe to financial settings changes
 * @returns {() => void} unsubscribe
 */
export const subscribeToFinancialSettings = (callback) => {
  getFinancialSettings().then(callback);

  const channel = supabase
    .channel("site-settings-financials")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "site_settings",
        filter: `key=eq.${SETTINGS_KEY}`,
      },
      (payload) => {
        const v = payload.new?.value || {};
        const settings = {
          platformProfitPercentage:
            typeof v.platformProfitPercentage === "number"
              ? v.platformProfitPercentage
              : DEFAULT_FINANCIAL_SETTINGS.platformProfitPercentage,
          vatPercentage:
            typeof v.vatPercentage === "number"
              ? v.vatPercentage
              : DEFAULT_FINANCIAL_SETTINGS.vatPercentage,
          updatedAt: payload.new?.updated_at || null,
          updatedBy: v.updatedBy || null,
        };
        persistCache(settings);
        callback(settings);
      },
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

export const calculateFees = (amount, settings = inMemorySettings) => {
  const base = Number(amount) || 0;
  const profitPct = settings.platformProfitPercentage ?? 10;
  const vatPct = settings.vatPercentage ?? 15;
  const platformFee = (base * profitPct) / 100;
  const vatAmount = (base * vatPct) / 100;
  return {
    base,
    platformFee,
    vatAmount,
    total: base + vatAmount,
    sellerAmount: base - platformFee,
  };
};

/**
 * Calculate dynamic pricing breakdown
 * 
 * @param {number|string} basePrice Original seller price
 * @param {number} discountPercentage Discount percentage on platform profit (e.g. 30%)
 * @param {object} settings Custom settings or uses in-memory default
 */
export const calculateOrderPricing = (
  basePrice,
  discountPercentage = 0,
  settings = inMemorySettings
) => {
  const numericBase = Number(basePrice);
  const isZeroOrEmpty =
    basePrice === null ||
    basePrice === undefined ||
    String(basePrice).trim() === "" ||
    (Number.isFinite(numericBase) && numericBase <= 0);
  const isText = isNaN(numericBase) || isZeroOrEmpty;
  const profitPct = typeof settings?.platformProfitPercentage === "number"
    ? settings.platformProfitPercentage
    : DEFAULT_FINANCIAL_SETTINGS.platformProfitPercentage;
  const vatPct = typeof settings?.vatPercentage === "number"
    ? settings.vatPercentage
    : DEFAULT_FINANCIAL_SETTINGS.vatPercentage;

  if (isText) {
    const normalizedTextPrice = basePrice === "تطوع" ? "تطوع" : "التواصل اولا";
    return {
      isText: true,
      originalPrice: normalizedTextPrice,
      platformProfit: 0,
      discountAmount: 0,
      buyerBasePrice: normalizedTextPrice,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 0,
      platformProfitPercentage: profitPct,
      vatPercentage: vatPct,
    };
  }

  const originalPrice = Number(basePrice) || 0;
  const profitRate = profitPct / 100;
  const vatRate = vatPct / 100;

  // Platform profit amount
  const platformProfit = originalPrice * profitRate;

  // Discount applies exclusively to platform profit to protect seller payout
  const discountRate = (Number(discountPercentage) || 0) / 100;
  const discountAmount = platformProfit * discountRate;

  // Buyer price before tax
  const buyerBasePrice = originalPrice + platformProfit - discountAmount;

  // Tax amount (VAT)
  const taxAmount = buyerBasePrice * vatRate;

  // Total amount payable by buyer
  const totalAmount = buyerBasePrice + taxAmount;

  return {
    isText: false,
    originalPrice,
    platformProfit,
    discountAmount,
    buyerBasePrice,
    taxRate: vatRate,
    taxAmount,
    totalAmount,
    platformProfitPercentage: profitPct,
    vatPercentage: vatPct,
  };
};
