import { memo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Chat, Person, AccessTime, AttachMoney, Store } from "@mui/icons-material";
import { getDisplayOrderNumber } from "../../utils/getDisplayOrderNumber";
import { formatRelativeTime } from "../../utils/dateUtils";

const getStatusDisplay = (status) => {
  switch (status) {
    case "completed":
      return { text: "مكتملة", bg: "bg-green-100", textCol: "text-green-700" };
    case "in_progress":
      return { text: "جاري التنفيذ", bg: "bg-blue-100", textCol: "text-blue-700" };
    case "cancelled":
      return { text: "ملغاة", bg: "bg-red-100", textCol: "text-red-700" };
    case "pending":
      return { text: "قيد الانتظار", bg: "bg-amber-100", textCol: "text-amber-700" };
    default:
      return { text: status || "غير معروف", bg: "bg-gray-100", textCol: "text-gray-700" };
  }
};



const AdminOrderCard = memo(({ order }) => {
  const navigate = useNavigate();

  const handleOpenChat = () => {
    if (order.chatId) {
      navigate(`/admin/order/${order.id}`);
    } else {
      alert("لا توجد محادثة مرتبطة بهذا الطلب");
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm px-3 border border-gray-100 overflow-hidden hover:shadow-md transition-all">
      <div className="p-5 overflow-x-auto">
        <div className="flex items-center gap-6 min-w-[800px]">
          
          {/* Service Image & Title */}
          <Link to={`/service/${order.serviceId}`} className="flex items-center gap-3 shrink-0 sm:w-1/4 group hover:opacity-80 transition-opacity">
            {order.serviceInfo?.image ? (
              <img
                src={order.serviceInfo.image}
                loading="lazy"
                alt="Service"
                className="w-16 h-16 rounded-xl object-cover border border-gray-100"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center">
                <Store className="text-gray-400 group-hover:text-blue-500 transition-colors" />
              </div>
            )}
            <div>
              <p className="text-xs text-gray-500 mb-1">الخدمة</p>
              <h3 className="font-bold text-gray-900 text-sm group-hover:text-blue-600 transition-colors">
                {order.serviceInfo?.title || order.serviceTitle || "خدمة"}
              </h3>
            </div>
          </Link>

          <div className="hidden sm:block w-px bg-gray-200 self-stretch" />

          {/* Users Info */}
          <div className="flex items-center justify-between flex-1 gap-4">
            {/* Buyer */}
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                <Person className="text-blue-500 text-sm" />
              </div>
              <div>
                <p className="text-xs text-gray-500">المشتري</p>
                <p className="font-bold text-gray-900 text-sm">
                  {order.buyerInfo?.fullName || "مستخدم"}
                </p>
              </div>
            </div>

            <div className="text-gray-400 text-xl font-light">⟷</div>

            {/* Seller */}
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center shrink-0">
                <Person className="text-orange-500 text-sm" />
              </div>
              <div>
                <p className="text-xs text-gray-500">البائع</p>
                <p className="font-bold text-gray-900 text-sm">
                  {order.sellerInfo?.fullName || "مستخدم"}
                </p>
              </div>
            </div>
          </div>

          <div className="hidden sm:block w-px bg-gray-200 self-stretch" />

          {/* Order Meta */}
          <div className="flex flex-col justify-center sm:w-1/4 shrink-0 gap-2">
            <div className="flex items-center gap-1.5 text-sm font-bold text-green-600">
              <AttachMoney fontSize="small" />
              {parseFloat(order.totalAmount || order.amount || order.serviceInfo?.price || 0).toFixed(2)} ريال
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <AccessTime fontSize="small" />
              {formatRelativeTime(order.createdAt)}
            </div>
            <div className="text-xs text-gray-400 mt-1">
              رقم الطلب: <span className="font-mono">{getDisplayOrderNumber(order)}</span>
            </div>
            {order.status && (
              <div className="mt-1">
                <span className={`px-2 py-1 rounded-full text-[13px] font-bold ${getStatusDisplay(order.status).bg} ${getStatusDisplay(order.status).textCol}`}>
                  {getStatusDisplay(order.status).text}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center shrink-0 ml-auto">
            <button
              onClick={handleOpenChat}
              className="flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-50 text-blue-600 rounded-lg font-bold hover:bg-blue-100 transition-colors whitespace-nowrap"
            >
              <Chat fontSize="small" />
              فتح المحادثة
            </button>
          </div>

        </div>
      </div>
      
      
    </div>
  );
});

AdminOrderCard.displayName = "AdminOrderCard";
export default AdminOrderCard;
