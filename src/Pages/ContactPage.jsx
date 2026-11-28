import ContactForm from "../Components/ContactForm";
import { HiMail } from "react-icons/hi";
import { FaTwitter, FaWhatsapp } from "react-icons/fa";
import SEO from "../Components/SEO/SEO";
import { pagesSeoConfig } from "../data/seoConfig";

const ContactPage = () => {
  return (
    <div className="min-h-screen bg-linear-to-b from-blue-50 to-white">
      <SEO 
        title={pagesSeoConfig.contact.title}
        description={pagesSeoConfig.contact.description}
        keywords={pagesSeoConfig.contact.keywords}
        canonicalUrl="/contact"
      />
      {/* Hero Section */}
      <div className="bg-linear-to-r from-primary to-accent-foreground py-16 px-4">
        <div
          className="max-w-4xl mx-auto text-center text-white animate-fade-down"
        >
          <h1 className="text-4xl md:text-5xl font-bold mb-4">تواصل معنا</h1>
          <p className="text-lg md:text-xl opacity-90">
            يسعدنا خدمتك والإجابة على جميع استفساراتك.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div
        className="max-w-7xl mx-auto px-4 py-12 md:py-16 animate-fade-up"
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Contact Form - Left Side (2/3 width on desktop) */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 hover:shadow-2xl transition-shadow duration-300">
              <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6">
                أرسل لنا رسالة
              </h2>
              <ContactForm />
            </div>
          </div>

          {/* Contact Information - Right Side (1/3 width on desktop) */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 hover:shadow-2xl transition-shadow duration-300">
              <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6">
                معلومات التواصل
              </h2>

              <div className="space-y-6">
                {/* Email */}
                <a
                  href="mailto:Info@admin-help.sa"
                  className="flex items-start gap-4 p-4 rounded-lg hover:bg-blue-50 transition-all duration-200 group hover:scale-[1.02] active:scale-[0.98]"
                >
                  <div className="shrink-0 w-12 h-12 bg-linear-to-br from-primary to-accent-foreground rounded-lg flex items-center justify-center group-hover:shadow-lg transition-shadow duration-200">
                    <HiMail className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-gray-600 mb-1">
                      البريد الإلكتروني
                    </h3>
                    <p className="text-primary font-medium break-all">
                      info@enalink.sa
                    </p>
                  </div>
                </a>

                {/* Twitter */}
                <a
                  href="https://x.com/Enalah_Com?t=kxvCgC-amnNWRzaJRNc5QQ&s=09"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-4 p-4 rounded-lg hover:bg-blue-50 transition-all duration-200 group hover:scale-[1.02] active:scale-[0.98]"
                >
                  <div className="shrink-0 w-12 h-12 bg-linear-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center group-hover:shadow-lg transition-shadow duration-200">
                    <FaTwitter className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-gray-600 mb-1">
                      تويتر (X)
                    </h3>
                    <p className="text-blue-600 font-medium">@Enalah_Com</p>
                  </div>
                </a>
                {/*Whatsapp */}
                <a
                  href="https://wa.me/966563005123"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-4 p-4 rounded-lg hover:bg-blue-50 transition-all duration-200 group hover:scale-[1.02] active:scale-[0.98]"
                >
                  <div className="shrink-0 w-12 h-12 bg-linear-to-br from-green-400 to-green-600 rounded-lg flex items-center justify-center group-hover:shadow-lg transition-shadow duration-200">
                    <FaWhatsapp className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-gray-600 mb-1">
                      واتساب
                    </h3>
                    <p className="text-green-600 font-medium">+966563005123</p>
                  </div>
                </a>

                {/* Additional Info Box */}
                <div
                  className="mt-8 p-6 bg-linear-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-100 animate-fade-in"
                >
                  <h3 className="text-lg font-bold text-gray-800 mb-3">
                    ساعات العمل
                  </h3>
                  <div className="space-y-2 text-gray-600">
                    <p className="flex justify-between">
                      <span className="font-medium">السبت - الخميس:</span>
                      <span>9:00 ص - 5:00 م</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="font-medium">الجمعة:</span>
                      <span>مغلق</span>
                    </p>
                  </div>
                </div>

                {/* Response Time Info */}
                <div
                  className="p-4 bg-green-50 border border-green-200 rounded-lg animate-fade-in"
                >
                  <p className="text-sm text-green-800 text-center">
                    <span className="font-semibold">⏱️ وقت الاستجابة:</span>
                    <br />
                    نرد عادة خلال 24 ساعة
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
