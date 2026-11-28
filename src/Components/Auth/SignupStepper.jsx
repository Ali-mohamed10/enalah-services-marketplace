import { memo } from "react";
import { HiCheck, HiOutlineUser, HiOutlineEnvelope, HiOutlineShieldCheck } from "react-icons/hi2";

const STEPS = [
  {
    step: 1,
    title: "البيانات الأساسية",
    subtitle: "إنشاء الحساب",
    icon: HiOutlineUser,
  },
  {
    step: 2,
    title: "تأكيد البريد",
    subtitle: "رمز التحقق",
    icon: HiOutlineEnvelope,
  },
  {
    step: 3,
    title: "توثيق الهوية",
    subtitle: "التراخيص الرسمية",
    icon: HiOutlineShieldCheck,
  },
];

/**
 * SignupStepper — Visual progress indicator for multi-step onboarding.
 * Performance-optimized: Pure Tailwind transitions, zero external animation libraries.
 */
const SignupStepper = memo(({ currentStep = 1 }) => {
  return (
    <div className="w-full mb-8" dir="rtl" aria-label="مراحل التسجيل">
      <div className="flex items-center justify-between relative max-w-md mx-auto px-4">
        {/* Connecting Progress Line */}
        <div className="absolute top-5 sm:top-6 right-8 left-8 h-0.5 bg-slate-200 -z-0" />
        <div
          className="absolute top-5 sm:top-6 right-8 h-0.5 bg-[#558baf] transition-all duration-500 ease-out -z-0"
          style={{
            width:
              currentStep === 1
                ? "0%"
                : currentStep === 2
                ? "calc(50% - 16px)"
                : "calc(100% - 32px)",
          }}
        />

        {/* Steps */}
        {STEPS.map((item) => {
          const isCompleted = currentStep > item.step;
          const isCurrent = currentStep === item.step;
          const Icon = item.icon;

          return (
            <div key={item.step} className="flex flex-col items-center relative z-10">
              {/* Step Circle */}
              <div
                className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 font-bold text-xs sm:text-sm border-2 ${
                  isCompleted
                    ? "bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-500/20"
                    : isCurrent
                    ? "bg-[#0e3359] border-[#0e3359] text-white shadow-lg shadow-[#0e3359]/25 scale-110"
                    : "bg-white border-slate-300 text-slate-400"
                }`}
                aria-current={isCurrent ? "step" : undefined}
              >
                {isCompleted ? (
                  <HiCheck className="w-5 h-5 sm:w-6 sm:h-6 stroke-2" />
                ) : (
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
              </div>

              {/* Step Label */}
              <div className="text-center mt-2">
                <span
                  className={`block text-xs sm:text-sm font-bold transition-colors ${
                    isCompleted
                      ? "text-emerald-700"
                      : isCurrent
                      ? "text-[#0e3359]"
                      : "text-slate-400"
                  }`}
                >
                  {item.title}
                </span>
                <span className="hidden sm:block text-[11px] text-slate-400 font-normal mt-0.5">
                  {item.subtitle}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

SignupStepper.displayName = "SignupStepper";
export default SignupStepper;
