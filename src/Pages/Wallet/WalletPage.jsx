import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import {
  AccountBalanceWallet,
  ArrowBack,
  Receipt,
  TrendingUp,
  Info,
  AccountBalance,
  CheckCircle,
  Error as ErrorIcon,
  Pending,
} from "@mui/icons-material";
import { supabase } from "../../lib/supabaseClient";
import Loader from "../../Components/Loader";
import {
  createWithdrawRequest,
  subscribeToWalletBalance,
  subscribeToWithdrawRequests,
} from "../../services/firebaseService";
import { paymentService } from "../../services/paymentService";
import { formatIBAN, validateIBAN } from "../../utils/ibanFormatter";
import { toast } from "../../utils/toast";
import { Add, Close } from "@mui/icons-material";
import { formatDate } from "../../utils/dateUtils";
import SEO from "../../Components/SEO/SEO";

/**
 * WalletPage Component
 * Displays seller wallet balance and transaction history
 * - Real-time balance updates
 * - Transaction history with details
 * - Links to order details
 * - Withdraw and Recharge features
 */
const WalletPage = () => {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [walletBalance, setWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [withdrawRequests, setWithdrawRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Recharge state
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState("");

  // Withdrawal form state
  const [withdrawForm, setWithdrawForm] = useState({
    fullName: "",
    iban: "",
    bankName: "",
    accountNumber: "",
    swiftCode: "",
    phoneNumber: "",
    country: "Saudi Arabia",
  });
  const [formErrors, setFormErrors] = useState({});
  const [showWithdrawForm, setShowWithdrawForm] = useState(false);

  // Check if there's a pending withdrawal request
  const hasPendingRequest = useMemo(
    () => withdrawRequests.some((r) => r.status === "pending"),
    [withdrawRequests],
  );

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate("/auth/signin");
        return;
      }
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!user) return;
    const unsubscribeBalance = subscribeToWalletBalance(user.uid, (balance) => {
      setWalletBalance(balance);
      setLoading(false);
    });

    const loadTransactions = async () => {
      const { data, error } = await supabase
        .from("wallet_transactions")
        .select("*")
        .or(`seller_id.eq.${user.uid},buyer_id.eq.${user.uid}`)
        .order("created_at", { ascending: false });
      if (error) {
        console.error("wallet transactions error:", error);
        return;
      }
      setTransactions(
        (data || []).map((row) => ({
          id: row.id,
          orderId: row.order_id,
          buyerId: row.buyer_id,
          sellerId: row.seller_id,
          amount: row.amount != null ? Number(row.amount) : 0,
          originalAmount: row.original_amount,
          sellerAmount: row.seller_amount,
          commission: row.commission,
          type: row.type,
          status: row.status,
          createdAt: row.created_at,
        })),
      );
      setLoading(false);
    };

    loadTransactions();
    const txChannel = supabase
      .channel(`wallet-tx:${user.uid}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wallet_transactions" },
        () => loadTransactions(),
      )
      .subscribe();
    const unsubscribeTransactions = () => supabase.removeChannel(txChannel);

    // Subscribe to withdrawal requests
    const unsubscribeWithdrawals = subscribeToWithdrawRequests(
      user.uid,
      (requests) => {
        setWithdrawRequests((prevRequests) => {
          // Track previous statuses to detect changes
          const previousStatuses = new Map(
            prevRequests.map((r) => [r.id, r.status]),
          );

          // Check for status changes and show toast notifications
          requests.forEach((request) => {
            const previousStatus = previousStatuses.get(request.id);
            if (previousStatus && previousStatus !== request.status) {
              // Status changed - show notification
              if (request.status === "approved") {
                toast.success(
                  `تمت الموافقة على طلب السحب #${request.id.substring(
                    0,
                    8,
                  )} بنجاح!`,
                );
              } else if (request.status === "failed") {
                toast.error(
                  `فشل طلب السحب #${request.id.substring(
                    0,
                    8,
                  )}. يرجى المحاولة مرة أخرى.`,
                );
              }
            }
          });

          return requests;
        });
      },
    );

    return () => {
      unsubscribeBalance();
      unsubscribeTransactions();
      unsubscribeWithdrawals();
    };
  }, [user, navigate]);



  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("ar-EG", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // Handle IBAN input change
  const handleIBANChange = (e) => {
    const formatted = formatIBAN(e.target.value);
    setWithdrawForm({ ...withdrawForm, iban: formatted });
    if (formErrors.iban) {
      setFormErrors({ ...formErrors, iban: "" });
    }
  };

  // Validate form
  const validateForm = () => {
    const errors = {};

    if (!withdrawForm.fullName.trim()) {
      errors.fullName = "الاسم الكامل مطلوب";
    }

    if (!withdrawForm.iban.trim()) {
      errors.iban = "رقم IBAN مطلوب";
    } else if (!validateIBAN(withdrawForm.iban)) {
      errors.iban = "رقم IBAN غير صحيح";
    }

    if (!withdrawForm.bankName.trim()) {
      errors.bankName = "اسم البنك مطلوب";
    }

    if (!withdrawForm.accountNumber.trim()) {
      errors.accountNumber = "رقم الحساب مطلوب";
    }

    if (!withdrawForm.swiftCode.trim()) {
      errors.swiftCode = "السويفت كود مطلوب";
    }

    if (!withdrawForm.phoneNumber.trim()) {
      errors.phoneNumber = "رقم الهاتف (واتساب) مطلوب";
    }

    if (!withdrawForm.country || !withdrawForm.country.trim()) {
      errors.country = "الدولة مطلوبة";
    }

    if (walletBalance < 500) {
      toast.error("عذراً، الحد الأدنى لسحب الرصيد هو 500 ريال");
      return false;
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle withdrawal submit
  const handleWithdrawSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);

    try {
      const amount = walletBalance; // Automatically withdraw full balance
      const withdrawalData = {
        amount: amount,
        fullName: withdrawForm.fullName.trim(),
        iban: withdrawForm.iban.replace(/\s/g, ""),
        bankName: withdrawForm.bankName.trim(),
        accountNumber: withdrawForm.accountNumber.trim(),
        swiftCode: withdrawForm.swiftCode.trim(),
        phoneNumber: withdrawForm.phoneNumber.trim(),
        email: user.email,
        country: withdrawForm.country
          ? withdrawForm.country.trim()
          : "Saudi Arabia", // Fallback or keep if form has it
      };

      // Generate unique withdrawId (Format: WD-{timestamp}-{random})
      const timestamp = Math.floor(Date.now() / 1000);
      const randomStr = Math.random()
        .toString(36)
        .substring(2, 5)
        .toUpperCase();
      const withdrawId = `WD-${timestamp}-${randomStr}`;

      // Create withdrawal request in Firestore with custom ID
      await createWithdrawRequest(user.uid, withdrawalData, withdrawId);

      toast.success(
        "تم ارسال طلب سحب الرصيد بنجاح. سيتم إضافة المبلغ في حسابك البنكي خلال ٤٨ ساعة.",
      );

      // Reset form
      setShowWithdrawForm(false);
      setWithdrawForm({
        fullName: "",
        iban: "",
        bankName: "",
        accountNumber: "",
        swiftCode: "",
        phoneNumber: "",
        country: "Saudi Arabia",
      });
      setFormErrors({});
    } catch (error) {
      console.error("Error creating withdrawal request:", error);
      toast.error(error.message || "حدث خطأ أثناء إنشاء طلب السحب");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Recharge Submit
  const handleRecharge = async (e) => {
    e.preventDefault();

    if (!rechargeAmount || parseFloat(rechargeAmount) <= 0) {
      toast.error("يرجى إدخال مبلغ صحيح");
      return;
    }

    setSubmitting(true);

    try {
      const amount = parseFloat(rechargeAmount);

      // Generate unique recharge ID
      const timestamp = Math.floor(Date.now() / 1000);
      const randomStr = Math.random()
        .toString(36)
        .substring(2, 7)
        .toUpperCase();
      const rechargeId = `RECHARGE-${timestamp}-${randomStr}`;

      const orderData = {
        orderId: rechargeId,
        buyerId: user.uid,
        sellerId: "PLATFORM", // Platform is the recipient
        amount: amount,
        taxAmount: 0,
        totalAmount: amount,
        taxRate: 0,
        description: "شحن محفظة",
        type: "wallet_recharge",
      };

      // Step 1: Save it to localStorage so PaymentSuccess knows
      localStorage.setItem("lastOrderId", rechargeId);

      // Step 2: Initiate PayTabs payment
      const redirectUrl = await paymentService.initiatePayment(orderData);

      // Step 3: Redirect user
      window.location.href = redirectUrl;
    } catch (error) {
      console.error("Error initiating recharge:", error);
      toast.error(error.message || "حدث خطأ أثناء الاتصال ببوابة الدفع");
    } finally {
      setSubmitting(false);
    }
  };

  // Get status badge
  const getStatusBadge = (status) => {
    switch (status) {
      case "pending":
        return (
          <span className="px-3 py-1 bg-yellow-50 text-yellow-700 text-xs font-medium rounded-full flex items-center gap-1">
            <Pending fontSize="small" />
            قيد المراجعة خلال 48 ساعة
          </span>
        );
      case "approved":
        return (
          <span className="px-3 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-full flex items-center gap-1">
            <CheckCircle fontSize="small" />
            تم ارسال المبلغ
          </span>
        );
      case "failed":
        return (
          <span className="px-3 py-1 bg-red-50 text-red-700 text-xs font-medium rounded-full flex items-center gap-1">
            <ErrorIcon fontSize="small" />
            فشل
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 bg-gray-50 text-gray-700 text-xs font-medium rounded-full">
            {status}
          </span>
        );
    }
  };

  if (authLoading || (loading && transactions.length === 0)) {
    return <Loader />;
  }

  return (
    <div
      className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8"
      dir="rtl"
    >
      <SEO 
        title="المحفظة والرصيد | منصة إنالة"
        description="إدارة رصيد المحفظة والمعاملات المالية وطلبات السحب عبر منصة إنالة."
        noIndex={true}
      />
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
          >
            <ArrowBack fontSize="small" />
            <span>رجوع</span>
          </button>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <AccountBalanceWallet className="text-main" />
            المحفظة
          </h1>
        </div>

        {/* Wallet Balance Card */}
        <div
          className="bg-gradient-to-br from-primary to-accent-foreground rounded-2xl p-8 text-white shadow-xl mb-6 animate-fade-up"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm mb-2">الرصيد الحالي</p>
              <h2 className="text-4xl font-bold flex items-center gap-2">
                <span>{formatCurrency(walletBalance)}</span>
                <span className="text-2xl">ريال</span>
              </h2>
            </div>
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
              <AccountBalanceWallet style={{ fontSize: 40 }} />
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-white/20 flex flex-wrap gap-2 items-center justify-between">
            <div className="flex items-center gap-2 text-white/80 text-sm">
              <Info fontSize="small" />
              <span>
                {hasPendingRequest
                  ? "لديك طلب سحب قيد المراجعة (سيتم التحويل خلال 48 ساعة)"
                  : "هذا الرصيد متاح للسحب (الحد الأدنى 500 ريال)"}
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setShowWithdrawForm(!showWithdrawForm)}
                disabled={walletBalance < 500 || hasPendingRequest}
                className="w-fit sm:w-auto px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <AccountBalance fontSize="small" />
                {showWithdrawForm ? "إلغاء السحب" : "سحب الرصيد"}
              </button>
              <button
                onClick={() => setShowRechargeModal(true)}
                className="w-fit sm:w-auto whitespace-nowrap px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-white font-medium transition-colors shadow-lg shadow-green-900/20 flex items-center justify-center gap-2"
              >
                <Add fontSize="small" />
                شحن المحفظة
              </button>
            </div>
          </div>
        </div>

        {/* Withdrawal Form */}
        {showWithdrawForm && (
          <div
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6 overflow-hidden animate-fade-in"
          >
              <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <AccountBalance className="text-main" />
                طلب سحب الأموال
              </h3>
              <form onSubmit={handleWithdrawSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      الاسم الكامل <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={withdrawForm.fullName}
                      onChange={(e) =>
                        setWithdrawForm({
                          ...withdrawForm,
                          fullName: e.target.value,
                        })
                      }
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        formErrors.fullName
                          ? "border-red-500"
                          : "border-gray-300"
                      }`}
                      placeholder="أدخل الاسم الكامل"
                    />
                    {formErrors.fullName && (
                      <p className="text-red-500 text-xs mt-1">
                        {formErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      رقم IBAN <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={withdrawForm.iban}
                      onChange={handleIBANChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        formErrors.iban ? "border-red-500" : "border-gray-300"
                      }`}
                      placeholder="SA44 2000 0001 2345 6789 1234"
                      maxLength={34}
                    />
                    {formErrors.iban && (
                      <p className="text-red-500 text-xs mt-1">
                        {formErrors.iban}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      اسم البنك <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={withdrawForm.bankName}
                      onChange={(e) =>
                        setWithdrawForm({
                          ...withdrawForm,
                          bankName: e.target.value,
                        })
                      }
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        formErrors.bankName
                          ? "border-red-500"
                          : "border-gray-300"
                      }`}
                      placeholder="أدخل اسم البنك"
                    />
                    {formErrors.bankName && (
                      <p className="text-red-500 text-xs mt-1">
                        {formErrors.bankName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      رقم الحساب <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={withdrawForm.accountNumber}
                      onChange={(e) =>
                        setWithdrawForm({
                          ...withdrawForm,
                          accountNumber: e.target.value,
                        })
                      }
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        formErrors.accountNumber
                          ? "border-red-500"
                          : "border-gray-300"
                      }`}
                      placeholder="أدخل رقم الحساب"
                    />
                    {formErrors.accountNumber && (
                      <p className="text-red-500 text-xs mt-1">
                        {formErrors.accountNumber}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      السويفت كود (Swift Code){" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={withdrawForm.swiftCode}
                      onChange={(e) =>
                        setWithdrawForm({
                          ...withdrawForm,
                          swiftCode: e.target.value,
                        })
                      }
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        formErrors.swiftCode
                          ? "border-red-500"
                          : "border-gray-300"
                      }`}
                      placeholder="أدخل السويفت كود"
                    />
                    {formErrors.swiftCode && (
                      <p className="text-red-500 text-xs mt-1">
                        {formErrors.swiftCode}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      رقم الهاتف (واتساب){" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={withdrawForm.phoneNumber}
                      onChange={(e) =>
                        setWithdrawForm({
                          ...withdrawForm,
                          phoneNumber: e.target.value,
                        })
                      }
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        formErrors.phoneNumber
                          ? "border-red-500"
                          : "border-gray-300"
                      }`}
                      placeholder="مثال: 05xxxxxxx"
                    />
                    {formErrors.phoneNumber && (
                      <p className="text-red-500 text-xs mt-1">
                        {formErrors.phoneNumber}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      الدولة <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={withdrawForm.country}
                      onChange={(e) =>
                        setWithdrawForm({
                          ...withdrawForm,
                          country: e.target.value,
                        })
                      }
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        formErrors.country ? "border-red-500" : "border-gray-300"
                      }`}
                      placeholder="أدخل الدولة"
                    />
                    {formErrors.country && (
                      <p className="text-red-500 text-xs mt-1">
                        {formErrors.country}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-2 bg-main-soft p-4 rounded-xl border border-main/20">
                    <p className="text-sm text-main-muted font-medium mb-1">
                      المبلغ الذي سيتم سحبه:
                    </p>
                    <p className="text-2xl font-bold text-main">
                      {formatCurrency(walletBalance)} ريال
                    </p>
                    <p className="text-xs text-main/80 mt-1">
                      سيتم سحب كامل الرصيد المتاح. الحد الأدنى للسحب 500 ريال.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={submitting || walletBalance <= 0}
                    className="px-6 py-2 bg-main hover:bg-main-muted text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-md shadow-main/20"
                  >
                    {submitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>جاري المعالجة...</span>
                      </>
                    ) : (
                      <>
                        <AccountBalance fontSize="small" />
                        <span>إرسال طلب السحب</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowWithdrawForm(false);
                      setFormErrors({});
                    }}
                    className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          )}

        {/* Withdrawal Requests History */}
        {withdrawRequests.length > 0 && (
          <div
            className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6 animate-fade-up"
          >
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <AccountBalance className="text-main" />
                طلبات السحب
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                سجل طلبات السحب الخاصة بك
              </p>
            </div>

            <div className="divide-y divide-gray-50">
              {withdrawRequests.map((request) => (
                <div
                  key={request.id}
                  className="p-6 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center flex-wrap gap-2 justify-between">
                    <div className="flex-1">
                      <div className="flex items-center flex-wrap gap-3 mb-2">
                        <div className="w-12 h-12 bg-main-soft rounded-full flex items-center justify-center">
                          <AccountBalance className="text-main" />
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-900">
                            طلب سحب #{request.id.substring(0, 8)}
                          </h4>
                          <p className="text-sm text-gray-500">
                            {formatDate(request.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap text-sm">
                          <span className="text-gray-600">المبلغ:</span>
                          <span className="font-semibold text-gray-900">
                            {formatCurrency(request.amount)} ريال
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-600">البنك:</span>
                          <span className="font-semibold text-gray-900">
                            {request.sellerBankInfo?.bankName || "غير محدد"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-600">IBAN:</span>
                          <span className="font-semibold text-gray-900 font-mono">
                            {request.sellerBankInfo?.iban || "غير محدد"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col flex-wrap items-end gap-2">
                      {getStatusBadge(request.status)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Transactions Section */}
        <div
          className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden animate-fade-up"
        >
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Receipt className="text-main" />
              سجل المعاملات
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              جميع المعاملات المتعلقة بمحفظتك
            </p>
          </div>

          <div className="divide-y divide-gray-50">
            {transactions.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Receipt className="text-gray-400" style={{ fontSize: 40 }} />
                </div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">
                  لا توجد معاملات بعد
                </h3>
                <p className="text-gray-500">
                  سيظهر هنا سجل المعاملات بعد اكتمال الطلبات
                </p>
              </div>
            ) : (
              transactions.map((tx, index) => (
                <div
                  key={tx.id}
                  className="p-6 hover:bg-gray-50 transition-colors animate-fade-up"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                          <TrendingUp className="text-green-600" />
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-900">
                            طلب #{tx.orderId?.substring(0, 8) || "غير معروف"}
                          </h4>
                          <p className="text-sm text-gray-500">
                            {formatDate(tx.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="mr-16 space-y-1">
                        {tx.type === "recharge" ? (
                          <>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">
                                المبلغ المشحون:
                              </span>
                              <span className="font-semibold text-gray-900">
                                {formatCurrency(tx.originalAmount)} ريال
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-100">
                              <span className="text-gray-700 font-medium">
                                المبلغ المضاف للمحفظة:
                              </span>
                              <span className="font-bold text-green-600 text-lg">
                                +{formatCurrency(tx.sellerAmount)} ريال
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">
                                المبلغ الأصلي:
                              </span>
                              <span className="font-semibold text-gray-900">
                                {formatCurrency(tx.originalAmount)} ريال
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">
                                العمولة (10%):
                              </span>
                              <span className="font-semibold text-red-600">
                                -{formatCurrency(tx.commission)} ريال
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-100">
                              <span className="text-gray-700 font-medium">
                                المبلغ المستلم:
                              </span>
                              <span className="font-bold text-green-600 text-lg">
                                +{formatCurrency(tx.sellerAmount)} ريال
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <span className="px-3 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-full">
                        {tx.status === "released" ? "مكتمل" : tx.status}
                      </span>
                      {tx.orderId && (
                        <Link
                          to={`/orders`}
                          className="text-xs text-main hover:text-main-muted hover:underline"
                        >
                          عرض الطلب
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Summary Card */}
        {transactions.length > 0 && (
          <div
            className="mt-6 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200 animate-fade-up"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">إجمالي المعاملات</p>
                <p className="text-2xl font-bold text-gray-900">
                  {transactions.length}
                </p>
              </div>
              <div className="text-left">
                <p className="text-sm text-gray-600 mb-1">إجمالي المستلم</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(
                    transactions.reduce(
                      (sum, tx) => sum + (tx.sellerAmount || 0),
                      0,
                    ),
                  )}{" "}
                  ريال
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recharge Modal */}
      {showRechargeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
          onClick={() => !submitting && setShowRechargeModal(false)}
        >
          <div
            className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto relative animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
              <button
                onClick={() => setShowRechargeModal(false)}
                className="absolute top-4 left-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                disabled={submitting}
              >
                <Close />
              </button>
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <AccountBalanceWallet
                    className="text-green-600"
                    style={{ fontSize: 32 }}
                  />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">
                  شحن المحفظة
                </h3>
                <p className="text-gray-500 mt-2">
                  أدخل المبلغ الذي ترغب في إضافته لمحفظتك
                </p>
              </div>

              <form onSubmit={handleRecharge} className="space-y-6">
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    المبلغ المراد شحنه (ريال)
                  </label>
                  <input
                    type="number"
                    value={rechargeAmount}
                    onChange={(e) => setRechargeAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl text-2xl font-bold text-gray-900 focus:border-green-500 focus:bg-white transition-all outline-none"
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="bg-main-soft rounded-2xl p-6 space-y-3">
                  <div className="flex justify-between items-center text-lg">
                    <span className="text-main-muted font-bold">
                      المبلغ المطلوب:
                    </span>
                    <span className="text-main font-extrabold">
                      {rechargeAmount || 0} ريال
                    </span>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      !rechargeAmount ||
                      parseFloat(rechargeAmount) <= 0
                    }
                    className="flex-1 py-4 bg-green-600 hover:bg-green-700 text-white font-bold rounded-2xl shadow-lg shadow-green-600/20 transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <CheckCircle fontSize="small" />
                        <span>تأكيد وشحن الآن</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRechargeModal(false)}
                    disabled={submitting}
                    className="px-6 py-4 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold rounded-2xl transition-all active:scale-95 disabled:opacity-50"
                  >
                    إلغاء
                  </button>
                </div>

                <p className="text-center text-xs text-gray-400">
                  سيتم توجيهك إلى بوابة الدفع الآمنة PayTabs لإتمام العملية
                </p>
              </form>
            </div>
          </div>
        )}
    </div>
  );
};

export default WalletPage;
