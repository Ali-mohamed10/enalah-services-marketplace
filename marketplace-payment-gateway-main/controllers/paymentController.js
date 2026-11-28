const paytabsService = require("../services/paytabsService");

const USE_SUPABASE = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

let db, admin;
if (!USE_SUPABASE) {
  const fs = require("../firestore");
  db = fs.db;
  admin = fs.admin;
}

const createPayment = async (req, res) => {
  try {
    const {
      orderId,
      buyerId,
      sellerId,
      amount,
      description,
      buyerName,
      buyerEmail,
      buyerPhone,
    } = req.body;

    if (!orderId || !buyerId || !sellerId || !amount) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const result = await paytabsService.createPaymentRequest({
      orderId,
      buyerId,
      sellerId,
      amount,
      description,
      buyerName,
      buyerEmail,
      buyerPhone,
    });

    if (result.redirect_url) {
      return res.json({ redirect_url: result.redirect_url });
    } else {
      return res
        .status(500)
        .json({ error: "No redirect URL received from PayTabs" });
    }
  } catch (error) {
    console.error("Create Payment Error:", error);
    return res.status(500).json({ error: error.message });
  }
};

const handleCallback = async (req, res) => {
  try {
    const data = req.body;
    const { signature, tranRef, respStatus, cartId, cart_amount } = data;

    // Validate Signature
    const isValid = paytabsService.validateSignature(data, signature);
    if (!isValid) {
      console.error("Invalid Signature");
      return res.status(400).send("Invalid Signature");
    }

    // respStatus "A" means Authorized/Success
    if (respStatus === "A") {
      const userDefined = data.user_defined || {};
      const buyerId = userDefined.buyerId || data.buyerId;
      const sellerId = userDefined.sellerId || data.sellerId;
      const parsedAmount = parseFloat(cart_amount);

      if (USE_SUPABASE) {
        const { getSupabaseAdmin } = require("../supabase");
        const supabase = getSupabaseAdmin();

        // 1. Check if wallet recharge
        const isRecharge =
          String(cartId).startsWith("recharge_") ||
          String(cartId).startsWith("w_") ||
          (buyerId && buyerId === sellerId);

        if (isRecharge) {
          const { error: rpcErr } = await supabase.rpc("recharge_wallet", {
            p_user_id: buyerId,
            p_amount: parsedAmount,
            p_order_id: cartId,
            p_payment_reference: tranRef,
          });
          if (rpcErr) {
            console.error("Error executing recharge_wallet RPC:", rpcErr);
          }
        } else {
          // 2. Normal order purchase
          const nowIso = new Date().toISOString();
          const { error: orderErr } = await supabase.from("orders").upsert({
            id: cartId,
            status: "paid_pending",
            payment_reference: tranRef,
            amount: parsedAmount,
            total_amount: parsedAmount,
            buyer_id: buyerId || null,
            seller_id: sellerId || null,
            updated_at: nowIso,
          });
          if (orderErr) {
            console.error("Error upserting order in Supabase:", orderErr);
          }

          if (buyerId && sellerId) {
            const { error: chatErr } = await supabase.from("chats").upsert({
              id: cartId,
              order_id: cartId,
              buyer_id: buyerId,
              seller_id: sellerId,
              participants: [buyerId, sellerId],
              last_updated: nowIso,
            });
            if (chatErr) {
              console.error("Error creating chat in Supabase:", chatErr);
            }
          }
        }
      } else {
        // Fallback: Save order to Firestore
        await db
          .collection("orders")
          .doc(cartId)
          .set(
            {
              orderId: cartId,
              status: "paid_pending",
              payment_reference: tranRef,
              amount: parsedAmount,
              buyerId: buyerId || "unknown",
              sellerId: sellerId || "unknown",
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
            },
            { merge: true }
          );

        // Create chat room
        if (buyerId && sellerId) {
          await db
            .collection("chats")
            .doc(cartId)
            .set(
              {
                participants: [buyerId, sellerId],
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                orderId: cartId,
              },
              { merge: true }
            );
        }
      }
    }

    return res.status(200).send("OK");
  } catch (error) {
    console.error("Callback Error:", error);
    return res.status(500).send("Internal Server Error");
  }
};

const confirmDelivery = async (req, res) => {
  try {
    const { orderId, buyerId } = req.body;

    if (!orderId || !buyerId) {
      return res.status(400).json({ error: "Missing orderId or buyerId" });
    }

    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();

      const { data: order, error: orderErr } = await supabase
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .maybeSingle();

      if (orderErr || !order) {
        return res.status(404).json({ error: "Order not found" });
      }

      if (order.buyer_id !== buyerId) {
        return res
          .status(403)
          .json({ error: "Unauthorized: Only the buyer can confirm delivery" });
      }

      // Execute SECURITY DEFINER RPC to credit seller and mark order completed
      const { error: rpcErr } = await supabase.rpc(
        "complete_order_and_credit_seller",
        {
          p_order_id: orderId,
        }
      );

      if (rpcErr) {
        console.error("complete_order_and_credit_seller RPC error:", rpcErr);
        return res.status(400).json({ error: rpcErr.message });
      }

      return res.json({
        success: true,
        message: "Service delivery confirmed and funds released.",
      });
    }

    // Fallback: Firestore
    const orderRef = db.collection("orders").doc(orderId);
    const orderDoc = await orderRef.get();

    if (!orderDoc.exists) {
      return res.status(404).json({ error: "Order not found" });
    }

    const orderData = orderDoc.data();

    if (orderData.buyerId !== buyerId) {
      return res
        .status(403)
        .json({ error: "Unauthorized: Only the buyer can confirm delivery" });
    }

    if (orderData.status !== "paid_pending") {
      return res
        .status(400)
        .json({ error: "Order is not in 'paid_pending' state" });
    }

    await orderRef.update({
      status: "completed",
    });

    const sellerRef = db.collection("users").doc(orderData.sellerId);
    await sellerRef
      .update({
        wallet: admin.firestore.FieldValue.increment(orderData.amount),
      })
      .catch((err) => {
        console.error("Error updating seller wallet:", err);
      });

    return res.json({
      success: true,
      message: "Service delivery confirmed and funds released.",
    });
  } catch (error) {
    console.error("Confirm Delivery Error:", error);
    return res.status(500).json({ error: error.message });
  }
};

module.exports = {
  createPayment,
  handleCallback,
  confirmDelivery,
};
