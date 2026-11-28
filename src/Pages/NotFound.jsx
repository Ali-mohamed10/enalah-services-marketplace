import { Link } from 'react-router-dom';
import SEO from "../Components/SEO/SEO";

const NotFound = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center">
      <SEO
        title="404 - الصفحة غير موجودة | منصة إنالة"
        description="الصفحة المطلوبة غير موجودة على منصة إنالة."
        noIndex={true}
      />
      <div
        className="animate-fade-up"
      >
        <h1 className="text-9xl font-bold text-main">404</h1>
        <h2 className="text-3xl font-semibold mt-4 mb-6">عذراً، الصفحة غير موجودة</h2>
        <p className="text-gray-600 mb-8 max-w-md mx-auto">
          يبدو أنك حاولت الوصول إلى صفحة غير موجودة أو تم نقلها.
        </p>
        <Link
          to="/"
          className="px-8 py-3 bg-main hover:bg-main-muted text-white rounded-xl font-bold transition-colors inline-block shadow-md shadow-main/20"
        >
          العودة للرئيسية
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
