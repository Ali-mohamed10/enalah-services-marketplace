import { Folder, AccessTime, Visibility } from "@mui/icons-material";
import { Link } from "react-router-dom";
import { calculateOrderPricing } from "../../services/platformSettingsService";

const ServiceHeader = ({
  title,
  category,
  categories,
  categoryPath,
  price,
  deliveryTime,
  isOwner = false,
  viewsCount = 0,
  canViewStats = false,
  onOpenViewersModal,
}) => {
  const pricing = calculateOrderPricing(price, 0);
  const isTextPrice = pricing.isText;
  const displayPrice = isTextPrice
    ? pricing.originalPrice
    : (isOwner ? pricing.originalPrice : pricing.buyerBasePrice);

  const renderCategoryChip = (label, key) => {
    const content = (
      <>
        <Folder fontSize="small" />
        {label}
      </>
    );
    if (categoryPath) {
      return (
        <Link
          key={key}
          to={categoryPath}
          aria-label={`تصفح تصنيف ${label}`}
          title={`تصفح تصنيف ${label}`}
          className="bg-gray-100 hover:bg-main/10 hover:text-main px-3 py-1 rounded-full flex items-center gap-1 transition-colors"
        >
          {content}
        </Link>
      );
    }
    return (
      <span key={key} className="bg-gray-100 px-3 py-1 rounded-full flex items-center gap-1">
        {content}
      </span>
    );
  };

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500 mb-3">
        {categories && categories.length > 0 ? (
          categories.map((cat, idx) => renderCategoryChip(cat, idx))
        ) : category ? (
          renderCategoryChip(category, "main")
        ) : null}
        {deliveryTime && (
          <span className="bg-gray-100 px-3 py-1 rounded-full flex items-center gap-1">
            <AccessTime fontSize="small" />
            مدة التسليم: {deliveryTime}
          </span>
        )}
        {canViewStats && (
          <button
            type="button"
            onClick={onOpenViewersModal}
            className="group inline-flex items-center gap-1.5 bg-main-soft hover:bg-main/15 active:scale-95 text-main border border-main/20 px-3 py-1 rounded-full font-bold text-xs shadow-2xs transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-main/40"
            title="انقر لعرض الأشخاص الذين شاهدوا هذه الخدمة"
          >
            <Visibility style={{ fontSize: 16 }} className="text-main group-hover:scale-110 transition-transform duration-200" />
            <span>{Number(viewsCount || 0).toLocaleString("ar-EG")} مشاهدة</span>
            <span className="text-[10px] text-gray-500 font-normal border-r border-main/20 pr-1.5 mr-0.5">
              (خاص بك فقط)
            </span>
          </button>
        )}
      </div>

      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight mb-4 break-words">
        {title}
      </h1>

      {displayPrice === "تطوع" ? (
        <div className="flex items-center justify-between md:hidden mb-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
          <span className="font-bold text-blue-700">نوع الخدمة</span>
          <span className="text-xl font-bold text-blue-700">🤝 (تطوع) مجانية</span>
        </div>
      ) : isTextPrice ? (
        <div className="flex items-center justify-between md:hidden mb-4 p-4 bg-amber-50 rounded-xl border border-amber-100">
          <span className="font-bold text-amber-700">سعر الخدمة</span>
          <span className="text-xl font-bold text-amber-700">💬 التواصل أولاً</span>
        </div>
      ) : (
        <div className="flex items-center justify-between md:hidden mb-4 p-4 bg-green-50 rounded-xl border border-green-100">
          <span className="font-bold text-green-700">سعر الخدمة يبدأ من</span>
          <span className="text-xl font-bold text-green-700">{typeof displayPrice === "number" ? displayPrice.toFixed(2) : displayPrice} ريال</span>
        </div>
      )}
    </div>
  );
};

export default ServiceHeader;
