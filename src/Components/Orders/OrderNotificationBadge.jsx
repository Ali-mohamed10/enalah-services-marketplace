import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Inbox } from "@mui/icons-material";
import { useAuth } from "../../context/AuthContext";
import { subscribeToSellerIncomingOrders } from "../../services/firebaseService";

/**
 * OrderNotificationBadge Component
 * Shows a badge with count of incoming orders for sellers
 * Can be used in header/navigation
 */
const OrderNotificationBadge = ({ showLabel = false, className = "" }) => {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToSellerIncomingOrders(user.uid, (orders) => {
      setCount(orders.length);
    });

    return () => unsubscribe();
  }, [user]);

  if (!user || count === 0) return null;

  return (
    <Link
      to="/orders/incoming"
      className={`relative flex items-center gap-2 ${className}`}
    >
      <div className="relative">
        <Inbox className="text-gray-600" />
        {count > 0 && (
          <span
            className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center animate-bounce-in"
          >
            {count > 9 ? "9+" : count}
          </span>
        )}
      </div>
      {showLabel && (
        <span className="text-gray-700 font-medium">الطلبات الواردة</span>
      )}
    </Link>
  );
};

export default OrderNotificationBadge;

