import { memo } from "react";
import { HiCalendar, HiLightningBolt, HiUsers } from "react-icons/hi";

/**
 * LivePresenceStatsCard Component
 * Displays Daily Active Users (DAU), real-time online count, and daily engagement rate for regular customers.
 * Performance-optimized: Zero heavy libraries, pure CSS/Tailwind transitions.
 */
const LivePresenceStatsCard = memo(({
  onlineCount = 0,
  dailyActiveCount = 0,
  totalUsers = 0,
  loading = false,
}) => {
  const dailyEngagementRate =
    totalUsers > 0
      ? ((dailyActiveCount / totalUsers) * 100).toFixed(1)
      : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6" dir="rtl">
      {/* 1. Active Regular Customers Online Now (Real-time) */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm relative overflow-hidden flex items-center justify-between transition-all duration-200 hover:shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {/* Pulsing Green Indicator */}
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
            </span>
            <span className="text-xs font-bold text-slate-500">النشطين الآن</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#0e3359] tracking-tight">
            {loading ? (
              <div className="h-8 w-16 bg-slate-100 rounded-lg animate-pulse" />
            ) : (
              `${onlineCount} عميل`
            )}
          </div>
          <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
            <span>●</span> عملاء متصلون حالياً بالمنصة
          </p>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
          <HiLightningBolt className="w-6 h-6" />
        </div>
      </div>

      {/* 2. Daily Active Users (DAU - Last 24 Hours) */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm relative overflow-hidden flex items-center justify-between transition-all duration-200 hover:shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">النشطين خلال 24 ساعة</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#0e3359] tracking-tight">
            {loading ? (
              <div className="h-8 w-20 bg-slate-100 rounded-lg animate-pulse" />
            ) : (
              `${dailyActiveCount} عميل`
            )}
          </div>
          <p className="text-[11px] text-blue-600 font-medium flex items-center gap-1">
            <span>●</span> تفاعلوا بالمنصة اليوم (DAU)
          </p>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0e3359] flex items-center justify-center shrink-0 border border-blue-100">
          <HiCalendar className="w-6 h-6" />
        </div>
      </div>

      {/* 3. Daily Engagement Rate (DAU Rate) */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm relative overflow-hidden flex items-center justify-between transition-all duration-200 hover:shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">معدل التفاعل اليومي</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#0e3359] tracking-tight">
            {loading ? (
              <div className="h-8 w-16 bg-slate-100 rounded-lg animate-pulse" />
            ) : (
              `${dailyEngagementRate}%`
            )}
          </div>
          <p className="text-[11px] text-slate-400 font-medium">
            من إجمالي {totalUsers} عميل مسجل
          </p>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
          <HiUsers className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
});

LivePresenceStatsCard.displayName = "LivePresenceStatsCard";
export default LivePresenceStatsCard;
