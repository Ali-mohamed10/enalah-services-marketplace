import { supabase } from "../lib/supabaseClient";
import { generateOrderNumber } from "../utils/orderNumberGenerator";

const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL ||
  "https://backend-marketplaces-f8ecw84gf-ali-mohamed10s-projects.vercel.app";

const API_URL = `${BACKEND_URL}/api`;
const nowIso = () => new Date().toISOString();

export const paymentService = {
  /**
   * Create order row in Postgres BEFORE payment.
   * @returns {Promise<string>} order ID
   */
  createOrderInFirestore: async (orderData) => {
    try {
      const orderNumber = await generateOrderNumber();
      const { error } = await supabase.from("orders").upsert(
        {
          id: orderData.orderId,
          order_number: orderNumber,
          service_id:
            orderData.serviceId === "wallet_recharge"
              ? null
              : orderData.serviceId || null,
          service_title:
            orderData.serviceTitle || orderData.description || "شحن محفظة",
          buyer_id: orderData.buyerId,
          seller_id:
            !orderData.sellerId || orderData.sellerId === "PLATFORM"
              ? null
              : orderData.sellerId,
          amount: orderData.amount,
          total_amount: orderData.totalAmount || orderData.amount,
          tax_amount: orderData.taxAmount || 0,
          tax_rate: orderData.taxRate || 0,
          description: orderData.description || "Wallet Recharge",
          type: orderData.type || "purchase",
          status: "pending",
          created_at: nowIso(),
          updated_at: nowIso(),
        },
        { onConflict: "id" },
      );

      if (error) throw error;
      return orderData.orderId;
    } catch (error) {
      console.error("Error creating order:", error);
      throw error;
    }
  },

  createPayment: async (orderData) => {
    try {
      if (!orderData.orderId) throw new Error("Missing orderId");
      if (!orderData.amount || orderData.amount <= 0) {
        throw new Error("Invalid amount");
      }

      const paymentData = {
        orderId: orderData.orderId,
        buyerId: orderData.buyerId,
        sellerId: orderData.sellerId,
        amount: Number(orderData.totalAmount || orderData.amount),
        baseAmount: Number(orderData.amount),
        taxAmount: Number(orderData.taxAmount || 0),
        taxRate: Number(orderData.taxRate || 0),
        description: orderData.description || "Service Purchase",
      };

      const response = await fetch(`${API_URL}/create-payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(paymentData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Backend error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      if (!data.redirect_url) {
        throw new Error("No redirect URL received from payment gateway");
      }
      return data.redirect_url;
    } catch (error) {
      console.error("Error creating payment:", error);
      throw error;
    }
  },

  initiatePayment: async (orderData) => {
    try {
      await paymentService.createOrderInFirestore(orderData);
      return await paymentService.createPayment(orderData);
    } catch (error) {
      console.error("Error initiating payment:", error);
      throw error;
    }
  },

  confirmDelivery: async (orderId) => {
    try {
      const { markOrderAsCompleted } = await import("./firebaseService");
      await markOrderAsCompleted(orderId);
    } catch (error) {
      console.error("Error confirming delivery:", error);
      throw error;
    }
  },

  getOrder: async (orderId) => {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        return {
          id: data.id,
          orderNumber: data.order_number,
          serviceId: data.service_id,
          serviceTitle: data.service_title,
          buyerId: data.buyer_id,
          sellerId: data.seller_id,
          amount: data.amount,
          totalAmount: data.total_amount,
          taxAmount: data.tax_amount,
          taxRate: data.tax_rate,
          description: data.description,
          type: data.type,
          status: data.status,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
      }

      const { data: ledger } = await supabase
        .from("ledger_transactions")
        .select("*")
        .eq("id", orderId)
        .maybeSingle();
      return ledger
        ? {
            id: ledger.id,
            amount: ledger.amount,
            buyerId: ledger.buyer_id,
            sellerId: ledger.seller_id,
            status: ledger.status,
            type: ledger.type,
          }
        : null;
    } catch (error) {
      console.error("Error fetching order:", error);
      throw error;
    }
  },

  updateOrderStatus: async (orderId, status, additionalData = {}) => {
    try {
      const patch = {
        status,
        updated_at: nowIso(),
      };
      if (additionalData.completedAt || status === "completed") {
        patch.completed_at = additionalData.completedAt || nowIso();
      }
      const { error } = await supabase
        .from("orders")
        .update(patch)
        .eq("id", orderId);
      if (error) throw error;
    } catch (error) {
      console.error("Error updating order status:", error);
      throw error;
    }
  },
};
