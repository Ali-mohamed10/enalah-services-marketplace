import useAdminOrders from "../../hooks/useAdminOrders";
import AdminOrderCard from "../../Components/Admin/AdminOrderCard";
import { HiClock, HiOutlineDocumentSearch } from "react-icons/hi";

const AdminOngoingOrders = () => {
  // Use useAdminOrders with status array ['in_progress', 'paid']
  const { orders, loading, loadingMore, hasMore, loadMore } = useAdminOrders(["in_progress", "paid"]);

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8" dir="rtl">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-teal-100 rounded-xl">
            <HiClock className="w-8 h-8 text-teal-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">طلبات قيد التنفيذ</h1>
            <p className="text-gray-500 text-sm mt-1">
              إدارة ومتابعة جميع الطلبات الجاري تنفيذها حالياً
            </p>
          </div>
        </div>

        {loading && orders.length === 0 ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white h-32 rounded-2xl animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((order, i) => (
              <div key={order.id} className="animate-fade-up" style={{ animationDelay: `${i * 0.1}s` }}>
                <AdminOrderCard order={order} />
              </div>
            ))}
            
            {hasMore && (
              <div className="flex justify-center mt-8">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="px-6 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50"
                >
                  {loadingMore ? "جاري التحميل..." : "عرض المزيد"}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-gray-200 animate-fade-up">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <HiOutlineDocumentSearch className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">لا توجد طلبات قيد التنفيذ حالياً</h3>
            <p className="text-gray-500">
              لم يتم العثور على أي طلبات جاري تنفيذها في الوقت الحالي.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminOngoingOrders;
