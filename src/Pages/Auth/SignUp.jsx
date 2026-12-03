import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AuthCard from "../../Components/Auth/AuthCard";
import SignUpForm from "../../Components/Auth/SignUpForm";
import SignupStepper from "../../Components/Auth/SignupStepper";
import EmailVerificationSection from "../../Components/Profile/EmailVerificationSection";
import CompleteProfileModal from "../../Components/Profile/CompleteProfileModel";
import { signUpWithEmail } from "../../services/authService";
import { mapSignUpError } from "../../utils/firebaseErrors";
import SEO from "../../Components/SEO/SEO";
import { trackSignUp } from "../../utils/analytics";

/**
 * SignUp Page — Multi-Step Onboarding Wizard
 * Step 1: Basic Information & Account Creation
 * Step 2: Email Verification (reuses EmailVerificationSection)
 * Step 3: Identity Verification (reuses CompleteProfileModal)
 */
const SignUp = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get("type") === "seller" ? "seller" : "buyer";

  const [currentStep, setCurrentStep] = useState(1);
  const [signedUpUser, setSignedUpUser] = useState(null);

  // Scroll to top on step change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentStep]);

  const handleSignUpStep1 = async (data, profileImageFile) => {
    try {
      const userCredential = await signUpWithEmail(data.email, data.password, {
        fullName: data.fullName,
        jobTitle: data.jobTitle,
        userType: data.userType,
        username: data.username,
        region: data.region,
        phoneNumber: data.phoneNumber,
        profileImageFile: profileImageFile || null,
        termsAccepted: true,
      });

      const user = userCredential.user;
      const userId = user?.id || user?.uid;

      // Save user session state for subsequent steps
      setSignedUpUser({
        id: userId,
        uid: userId,
        email: data.email,
        fullName: data.fullName,
        username: data.username,
        userType: data.userType,
      });

      // Track GA4 sign_up Key Event
      trackSignUp("email", data.userType);

      // Move to Step 2: Email Verification
      setCurrentStep(2);
    } catch (err) {
      const errorMessage = typeof err === "string" ? err : mapSignUpError(err);
      throw errorMessage;
    }
  };

  const handleCompleteRegistration = () => {
    if (signedUpUser?.username) {
      navigate(`/user/${signedUpUser.username}`);
    } else {
      navigate("/");
    }
  };

  // Build a user-like object for CompleteProfileModal
  const userObjForModal = signedUpUser
    ? {
        id: signedUpUser.uid,
        uid: signedUpUser.uid,
        email: signedUpUser.email,
        fullName: signedUpUser.fullName,
        userType: signedUpUser.userType,
        verificationStatus: "not_submitted",
      }
    : null;

  return (
    <div
      className="min-h-screen bg-slate-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8"
      dir="rtl"
    >
      <SEO
        title="إنشاء حساب جديد | منصة إنالة"
        description="انضم إلى منصة إنالة واعمل كمستقل معتمد أو ابحث عن أفضل الخبراء لتنفيذ خدمات منشأتك في السعودية."
        canonicalUrl="/auth/signup"
        noIndex={true}
      />

      <div className="w-full flex justify-center items-center">
        <AuthCard className="max-w-xl shadow-xl">
          {/* Visual Step Progress Indicator */}
          <SignupStepper currentStep={currentStep} />

          {/* ── Step 1: Basic Information ── */}
          {currentStep === 1 && (
            <div>
              <div className="text-center mb-6">
                <h1 className="text-2xl font-bold text-foreground mb-1">
                  إنشاء حساب جديد
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  سجل الآن للوصول إلى نخبة الخدمات الإدارية والمهنية المعتمدة
                </p>
              </div>

              <SignUpForm
                onSubmit={handleSignUpStep1}
                submitButtonText="المتابعة وتأكيد البريد"
                hideTerms={false}
                hideLoginLink={false}
                defaultUserType={initialType}
              />
            </div>
          )}

          {/* ── Step 2: Email Verification (reuses existing component) ── */}
          {currentStep === 2 && signedUpUser && (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-xl sm:text-2xl font-bold text-[#0e3359] mb-2">
                  تأكيد البريد الإلكتروني
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                  أرسلنا رابط التحقق إلى بريدك الإلكتروني للتو. يرجى مراجعة البريد الوارد أو البريد غير الهام (Spam) وتفعيله للمتابعة.
                </p>
              </div>

              {/* Reuse the existing EmailVerificationSection */}
              <EmailVerificationSection
                userId={signedUpUser.uid}
                email={signedUpUser.email}
                isOwnProfile={true}
                initialVerified={false}
                initialCooldown={60}
                onVerified={() => {
                  setTimeout(() => {
                    setCurrentStep(3);
                  }, 600);
                }}
              />
            </div>
          )}

          {/* ── Step 3: Identity Verification (CompleteProfileModal) ── */}
          {currentStep === 3 && signedUpUser && (
            <CompleteProfileModal
              isOpen={true}
              onClose={handleCompleteRegistration}
              user={userObjForModal}
              onUpdate={handleCompleteRegistration}
            />
          )}
        </AuthCard>
      </div>
    </div>
  );
};

export default SignUp;
