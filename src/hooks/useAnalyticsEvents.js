import { useCallback } from "react";
import {
  trackEvent,
  trackSignUp,
  trackPurchase,
  trackAddToWallet,
  trackServiceCreated,
  trackContactSeller,
  trackSearch,
  trackViewService,
  trackWhatsAppClick,
} from "../utils/analytics";

/**
 * Custom hook to dispatch Google Analytics 4 conversion / key events.
 * All functions are memoized with useCallback to prevent unnecessary re-renders.
 */
export const useAnalyticsEvents = () => {
  const onSignUp = useCallback((method = "email", userType = "buyer") => {
    trackSignUp(method, userType);
  }, []);

  const onPurchase = useCallback(
    ({ orderId, value, currency, serviceId, serviceTitle, sellerId }) => {
      trackPurchase({ orderId, value, currency, serviceId, serviceTitle, sellerId });
    },
    []
  );

  const onAddToWallet = useCallback(({ amount, orderId, method }) => {
    trackAddToWallet({ amount, orderId, method });
  }, []);

  const onServiceCreated = useCallback(({ serviceId, title, category, price }) => {
    trackServiceCreated({ serviceId, title, category, price });
  }, []);

  const onContactSeller = useCallback(({ sellerId, source, serviceId }) => {
    trackContactSeller({ sellerId, source, serviceId });
  }, []);

  const onSearch = useCallback(({ query, resultsCount }) => {
    trackSearch({ query, resultsCount });
  }, []);

  const onViewService = useCallback(({ serviceId, title, category, price, sellerId }) => {
    trackViewService({ serviceId, title, category, price, sellerId });
  }, []);

  const onWhatsAppClick = useCallback(({ page, source } = {}) => {
    trackWhatsAppClick({ page, source });
  }, []);

  const onCustomEvent = useCallback((eventName, params) => {
    trackEvent(eventName, params);
  }, []);

  return {
    trackSignUp: onSignUp,
    trackPurchase: onPurchase,
    trackAddToWallet: onAddToWallet,
    trackServiceCreated: onServiceCreated,
    trackContactSeller: onContactSeller,
    trackSearch: onSearch,
    trackViewService: onViewService,
    trackWhatsAppClick: onWhatsAppClick,
    trackCustomEvent: onCustomEvent,
  };
};

export default useAnalyticsEvents;
