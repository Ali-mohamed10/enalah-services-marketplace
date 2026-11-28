import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../context/AuthContext";
import { isAdmin } from "../../utils/adminUtils";
import {
  HiCheckCircle,
  HiXCircle,
  HiUser,
  HiClock,
} from "react-icons/hi";
import { toast } from "react-toastify";
import { sendEmailViaBackend } from "../../utils/notificationUtils";
import { formatDateTime } from "../../utils/dateUtils";

const VerificationSkeleton = () => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-pulse">
    <div className="flex items-start gap-4 flex-1">
      <div className="w-12 h-12 bg-gray-200 rounded-full shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-gray-200 rounded w-1/3" />
        <div className="h-3 bg-gray-200 rounded w-1/4" />
        <div className="h-3 bg-gray-200 rounded w-1/5" />
      </div>
    </div>
    <div className="w-24 h-10 bg-gray-200 rounded-lg" />
  </div>
);

const AdminVerification = () => {
  const { user, userData, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState("pending"); // "pending" | "reviewed"
  const [requestType, setRequestType] = useState("identity"); // "identity" | "service"

  // Cache for fetched requests to prevent loader on tab switching
  const verificationsCache = useRef({});

  // Rejection State
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  // Image Zoom State
  const [expandedImage, setExpandedImage] = useState(null);
  const [loadingDocument, setLoadingDocument] = useState(false);

  // Counts State
  const [reviewedCount, setReviewedCount] = useState(0);

  // Check admin access
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate("/auth/signin");
        return;
      }
      if (!isAdmin(userData)) {
        navigate("/");
        return;
      }
    }
  }, [user, userData, authLoading, navigate]);

  // Fetch requests
  const fetchRequests = async (forceRefresh = false) => {
    const cacheKey = `${requestType}_${activeTab}`;
    if (!forceRefresh && verificationsCache.current[cacheKey]) {
      setRequests(verificationsCache.current[cacheKey]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setRequests([]);
    try {
      if (requestType === "identity") {
        const statuses = activeTab === "pending" ? ["pending"] : ["approved", "rejected"];

        const [reqsRes, profilesRes] = await Promise.all([
          supabase
            .from("identity_verification_requests")
            .select("*, identity_documents(document_url, document_type)")
            .in("status", statuses)
            .order("created_at", { ascending: false }),
          supabase
            .from("profiles")
            .select("*")
            .in("verification_status", statuses),
        ]);

        if (reqsRes.error) throw reqsRes.error;

        const profilesById = {};
        (profilesRes.data || []).forEach((p) => {
          profilesById[p.id] = p;
        });

        const reqsByUserId = {};
        const requestList = [];

        (reqsRes.data || []).forEach((doc) => {
          const profile = profilesById[doc.user_id] || {};
          reqsByUserId[doc.user_id] = doc;

          const docUrl =
            doc.identity_documents?.[0]?.document_url ||
            doc.verification_data?.documentBase64 ||
            doc.verification_data?.documentUrl ||
            "";

          requestList.push({
            id: doc.id,
            requestId: doc.id,
            userId: doc.user_id,
            fullName: doc.full_name || profile.full_name || "مستخدم",
            userEmail: doc.user_email || profile.email || "",
            userType: doc.verification_data?.userType || profile.user_type || "seller",
            entityType: doc.verification_data?.entityType || profile.entity_type || "individual",
            status: doc.status || profile.verification_status,
            rejectionReason: doc.reviewer_note || "",
            createdAt: doc.created_at || profile.created_at,
            verificationData: {
              ...(doc.verification_data || {}),
              documentBase64: docUrl,
              hasDocument: Boolean(docUrl || (doc.identity_documents && doc.identity_documents.length > 0)),
            },
          });
        });

        // Also add profiles that might have pending verification_status but no request row yet
        (profilesRes.data || []).forEach((p) => {
          if (!reqsByUserId[p.id]) {
            const docUrl = p.profile_image_url || "";
            requestList.push({
              id: p.id,
              requestId: null,
              userId: p.id,
              fullName: p.full_name || "مستخدم",
              userEmail: p.email || "",
              userType: p.user_type || "seller",
              entityType: p.entity_type || "individual",
              status: p.verification_status,
              rejectionReason: "",
              createdAt: p.created_at,
              verificationData: {
                userType: p.user_type,
                entityType: p.entity_type,
                documentBase64: docUrl,
                hasDocument: Boolean(docUrl),
              },
            });
          }
        });

        let data = requestList;

        // فلترة: إزالة طلبات البائعين التي لا تحتوي على وثيقة (طلبات فارغة/غير مكتملة)
        if (activeTab === "pending") {
          data = data.filter((req) => {
            const isSeller = (req.verificationData?.userType || req.userType) === "seller";
            if (!isSeller) return true; // المشترين لا يحتاجون وثيقة
            return (
              req.verificationData?.hasDocument === true ||
              (req.verificationData?.documentBase64 != null &&
                req.verificationData?.documentBase64 !== "")
            );
          });
        }

        data.sort((a, b) => {
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return timeB - timeA;
        });

        setRequests(data);
        verificationsCache.current[cacheKey] = data;
      } else {
        const statuses = activeTab === "pending" ? ["pending"] : ["approved", "rejected"];
        const { data: srvData, error: srvErr } = await supabase
          .from("service_verification_requests")
          .select("*")
          .in("status", statuses)
          .order("created_at", { ascending: false });

        if (srvErr) throw srvErr;

        const data = (srvData || []).map((doc) => ({
          id: doc.id,
          serviceId: doc.service_id,
          userId: doc.user_id,
          userEmail: doc.user_email,
          fullName: doc.full_name,
          serviceTitle: doc.service_title,
          verificationDocumentBase64: doc.verification_document_url,
          status: doc.status,
          rejectionReason: doc.reviewer_note,
          createdAt: doc.created_at,
          reviewedAt: doc.reviewed_at,
        }));

        setRequests(data);
        verificationsCache.current[cacheKey] = data;
      }
    } catch (error) {
      console.error("Error fetching requests:", error);
      toast.error("فشل جلب طلبات التوثيق من قاعدة البيانات.");
    } finally {
      setLoading(false);
    }
  };

  const fetchReviewedCount = async () => {
    try {
      const table =
        requestType === "identity"
          ? "identity_verification_requests"
          : "service_verification_requests";
      const { count, error } = await supabase
        .from(table)
        .select("*", { count: "exact", head: true })
        .in("status", ["approved", "rejected"]);

      if (!error && count !== null) {
        setReviewedCount(count);
      }
    } catch (error) {
      console.error("Error fetching reviewed count:", error);
    }
  };

  useEffect(() => {
    if (user && isAdmin(userData)) {
      fetchRequests(false);
      fetchReviewedCount();
    }
  }, [user, userData, activeTab, requestType]);

  const handleApprove = async () => {
    if (!selectedRequest) return;
    setProcessing(true);
    try {
      const now = new Date().toISOString();

      if (requestType === "identity") {
        // 1. Update User Profile
        const { error: profileErr } = await supabase
          .from("profiles")
          .update({
            verification_status: "approved",
            verified_identity: true,
            updated_at: now,
          })
          .eq("id", selectedRequest.userId);
        if (profileErr) throw profileErr;

        // 2. Update Request Status if request exists
        if (selectedRequest.requestId || selectedRequest.id) {
          await supabase
            .from("identity_verification_requests")
            .update({
              status: "approved",
              reviewed_at: now,
              updated_at: now,
            })
            .or(`id.eq.${selectedRequest.requestId || selectedRequest.id},user_id.eq.${selectedRequest.userId}`);
        }

        // 3. Create Notification for user
        await supabase.from("notifications").insert({
          id: crypto.randomUUID(),
          user_id: selectedRequest.userId,
          role: "user",
          type: "identity_approved",
          message: "تم توثيق هويتك بنجاح. يمكنك الآن شراء الخدمات في المنصة.",
          read: false,
          created_at: now,
        });

        // 4. Send Approval Email via Resend
        try {
          const userEmail = (selectedRequest.userEmail || selectedRequest.email || "").trim();
          if (userEmail) {
            await sendEmailViaBackend({
              type: "verification",
              to: userEmail,
              toName: selectedRequest.fullName || "مستخدم",
            });
            toast.success("تم إرسال بريد التوثيق للمستخدم");
          }
        } catch (emailError) {
          console.error("Error sending approval email:", emailError);
          toast.warning("فشل إرسال البريد الإلكتروني، لكن تم اعتماد التوثيق");
        }
      } else {
        // 1. Update Service Request Status
        const { error: reqErr } = await supabase
          .from("service_verification_requests")
          .update({
            status: "approved",
            reviewed_at: now,
            updated_at: now,
          })
          .eq("id", selectedRequest.id);
        if (reqErr) throw reqErr;

        // 2. Update Service Status
        if (selectedRequest.serviceId) {
          const { error: srvErr } = await supabase
            .from("services")
            .update({
              status: "published",
              updated_at: now,
            })
            .eq("id", selectedRequest.serviceId);
          if (srvErr) throw srvErr;
        }

        // 3. Create Notification for user
        await supabase.from("notifications").insert({
          id: crypto.randomUUID(),
          user_id: selectedRequest.userId,
          role: "user",
          type: "service_approved",
          message: `تم اعتماد ونشر خدمتك: ${selectedRequest.serviceTitle}`,
          read: false,
          service_id: selectedRequest.serviceId || null,
          created_at: now,
        });
      }

      toast.success("تم قبول التوثيق بنجاح");
      setSelectedRequest(null);
      verificationsCache.current = {}; // clear cache on status change
      fetchRequests(true);
      fetchReviewedCount();
    } catch (error) {
      console.error("Approval error:", error);
      toast.error("حدث خطأ أثناء الاعتماد");
    } finally {
      setProcessing(false);
    }
  };

  const openRejectModal = () => {
    if (!selectedRequest) return;
    setRejectionReason("");
    setShowRejectModal(true);
  };

  const handleConfirmReject = async () => {
    if (!selectedRequest) return;
    if (!rejectionReason.trim()) {
      toast.error("يرجى كتابة سبب الرفض");
      return;
    }

    setProcessing(true);
    try {
      const now = new Date().toISOString();

      if (requestType === "identity") {
        // 1. Update User Profile
        const { error: profErr } = await supabase
          .from("profiles")
          .update({
            verification_status: "rejected",
            verified_identity: false,
            updated_at: now,
          })
          .eq("id", selectedRequest.userId);
        if (profErr) throw profErr;

        // 2. Update Request Status if request exists
        if (selectedRequest.requestId || selectedRequest.id) {
          await supabase
            .from("identity_verification_requests")
            .update({
              status: "rejected",
              reviewer_note: rejectionReason,
              reviewed_at: now,
              updated_at: now,
            })
            .or(`id.eq.${selectedRequest.requestId || selectedRequest.id},user_id.eq.${selectedRequest.userId}`);
        }

        // 3. Create Notification
        await supabase.from("notifications").insert({
          id: crypto.randomUUID(),
          user_id: selectedRequest.userId,
          role: "user",
          type: "identity_rejected",
          message: `تم رفض طلب توثيق الهوية. السبب: ${rejectionReason}`,
          created_at: now,
          read: false,
        });
      } else {
        // 1. Update Request Status
        const { error: reqErr } = await supabase
          .from("service_verification_requests")
          .update({
            status: "rejected",
            reviewer_note: rejectionReason,
            reviewed_at: now,
            updated_at: now,
          })
          .eq("id", selectedRequest.id);
        if (reqErr) throw reqErr;

        // 2. Update Service Status
        if (selectedRequest.serviceId) {
          const { error: srvErr } = await supabase
            .from("services")
            .update({
              status: "rejected",
              updated_at: now,
            })
            .eq("id", selectedRequest.serviceId);
          if (srvErr) throw srvErr;
        }

        // 3. Create Notification
        await supabase.from("notifications").insert({
          id: crypto.randomUUID(),
          user_id: selectedRequest.userId,
          role: "user",
          type: "service_rejected",
          message: `تم رفض نشر خدمتك (${selectedRequest.serviceTitle}). السبب: ${rejectionReason}`,
          created_at: now,
          read: false,
          service_id: selectedRequest.serviceId || null,
        });
      }

      toast.info("تم رفض الطلب وإرسال السبب للمستخدم");
      setShowRejectModal(false);
      setSelectedRequest(null);
      verificationsCache.current = {}; // clear cache on status change
      fetchRequests(true);
      fetchReviewedCount();
    } catch (error) {
      console.error("Rejection error:", error);
      toast.error("حدث خطأ أثناء الرفض");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div dir="rtl">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              {requestType === "identity"
                ? "طلبات توثيق الهوية"
                : "طلبات مراجعة الخدمات"}
            </h1>
            <p className="text-gray-500 mt-1">
              {requestType === "identity"
                ? "مراجعة واعتماد وثائق المستخدمين"
                : "مراجعة واعتماد الخدمات الجديدة للمشترين"}
            </p>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex bg-gray-100 p-1 rounded-xl w-fit my-4">
          <button
            onClick={() => setRequestType("identity")}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
              requestType === "identity"
                ? "bg-main text-white shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            توثيق الهوية
          </button>
          <button
            onClick={() => setRequestType("service")}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
              requestType === "service"
                ? "bg-main text-white shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            مراجعة الخدمات
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => setActiveTab("pending")}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === "pending"
                ? "bg-main text-white shadow-md shadow-main/20"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            قيد المراجعة
          </button>
          <button
            onClick={() => setActiveTab("reviewed")}
            className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
              activeTab === "reviewed"
                ? "bg-main text-white shadow-md shadow-main/20"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            تمت المراجعة
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                activeTab === "reviewed"
                  ? "bg-white/20 text-white"
                  : "bg-gray-200 text-gray-700"
              }`}
            >
              {reviewedCount}
            </span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="grid gap-6">
            <VerificationSkeleton />
            <VerificationSkeleton />
            <VerificationSkeleton />
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <HiCheckCircle className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">
              لا توجد طلبات معلقة
            </h3>
            <p className="text-gray-500 mt-2">جميع الطلبات تمت مراجعتها</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {requests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 flex-wrap">
                  <div className="w-12 h-12 bg-main-soft text-main rounded-full flex items-center justify-center shrink-0">
                    <HiUser className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-gray-900 break-all">
                      {requestType === "identity"
                        ? req.fullName
                        : req.serviceTitle}
                    </h3>
                    <div className="flex flex-wrap gap-2 mt-1">
                      <span
                        className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full"
                        style={{ wordBreak: "break-word" }}
                      >
                        {requestType === "identity"
                          ? req.userEmail
                          : req.fullName}
                      </span>
                      {requestType === "identity" ? (
                        <>
                          <span className="px-2 py-0.5 bg-main-soft text-main text-xs rounded-full font-medium">
                            {(req.verificationData?.entityType || req.entityType) === "organization"
                              ? "مؤسسة"
                              : "فرد"}
                          </span>
                          <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs rounded-full font-medium">
                            {(req.verificationData?.userType || req.userType) === "seller"
                              ? "مقدم خدمة"
                              : "طالب خدمة"}
                          </span>
                        </>
                      ) : (
                        <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs rounded-full font-medium">
                          مراجعة خدمة
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-gray-400 text-xs mt-2">
                      <HiClock />
                      {formatDateTime(req.createdAt, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      }, "الآن")}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {activeTab === "pending" ? (
                    <button
                      onClick={async () => {
                        setSelectedRequest(req);
                        // جلب الوثيقة من identity_documents إذا لم تكن موجودة inline
                        if (
                          requestType === "identity" &&
                          !req.verificationData?.documentBase64 &&
                          req.verificationData?.hasDocument
                        ) {
                          setLoadingDocument(true);
                          try {
                            const reqId = req.requestId || req.id;
                            const { data: docRows, error: docErr } = await supabase
                              .from("identity_documents")
                              .select("document_url")
                              .eq("request_id", reqId)
                              .limit(1);

                            if (!docErr && docRows && docRows.length > 0) {
                              const docUrl = docRows[0].document_url;
                              setSelectedRequest((prev) => ({
                                ...prev,
                                verificationData: {
                                  ...prev.verificationData,
                                  documentBase64: docUrl,
                                },
                              }));
                            }
                          } catch (fetchErr) {
                            console.error("Error fetching document:", fetchErr);
                          } finally {
                            setLoadingDocument(false);
                          }
                        }
                      }}
                      className="px-6 py-2 bg-main hover:bg-main-muted text-white rounded-lg font-bold transition-colors w-full md:w-auto shadow-md shadow-main/20"
                    >
                      مراجعة الطلب
                    </button>
                  ) : (
                    <div
                      className={`px-4 py-2 rounded-lg font-bold text-sm ${
                        req.status === "approved"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {req.status === "approved" ? "تم الاعتماد" : "مرفوض"}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div
            className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-modal-in"
          >
              {/* Modal Header */}
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h2 className="text-xl font-bold text-gray-900">
                  تفاصيل طلب التوثيق
                </h2>
                <button
                  onClick={() => setSelectedRequest(null)}
                  className="text-gray-400 hover:text-red-500"
                >
                  <HiXCircle className="w-8 h-8" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 overflow-y-auto flex-1">
                <div className="grid md:grid-cols-2 gap-8">
                  {/* Info Section */}
                  <div className="space-y-4">
                    <h3 className="font-bold text-gray-800 border-b pb-2">
                      بيانات المستخدم
                    </h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-500">الاسم</p>
                        <p className="font-semibold text-gray-900">
                          {selectedRequest.fullName}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">البريد الإلكتروني</p>
                        <p className="font-semibold text-gray-900 break-words">
                          {selectedRequest.userEmail}
                        </p>
                      </div>
                      {requestType === "identity" && (
                        <div>
                          <p className="text-gray-500">نوع الحساب</p>
                          <p className="font-semibold text-gray-900">
                            {(selectedRequest.verificationData?.userType || selectedRequest.userType) ===
                            "seller"
                              ? "مقدم خدمة"
                              : "طالب خدمة"}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-gray-500">
                          {requestType === "identity"
                            ? "نوع الكيان"
                            : "البريد الإلكتروني"}
                        </p>
                        <p className="font-semibold text-gray-900">
                          {requestType === "identity"
                            ? (selectedRequest.verificationData?.entityType || selectedRequest.entityType) ===
                              "organization"
                              ? "مؤسسة / شركة"
                              : "فرد"
                            : selectedRequest.userEmail}
                        </p>
                      </div>
                    </div>

                    {requestType === "identity" ? (
                      <>
                        <h3 className="font-bold text-gray-800 border-b pb-2 mt-6">
                          بيانات الوثيقة
                        </h3>
                        <div className="space-y-3 text-sm">
                          {selectedRequest.verificationData?.companyName && (
                            <div>
                              <p className="text-gray-500">اسم الشركة</p>
                              <p className="font-semibold text-gray-900">
                                {selectedRequest.verificationData.companyName}
                              </p>
                            </div>
                          )}
                          {selectedRequest.verificationData
                            ?.commercialRegNumber && (
                            <div>
                              <p className="text-gray-500">رقم السجل التجاري</p>
                              <p className="font-semibold text-gray-900">
                                {
                                  selectedRequest.verificationData
                                    .commercialRegNumber
                                }
                              </p>
                            </div>
                          )}
                          {selectedRequest.verificationData?.registeredName && (
                            <div>
                              <p className="text-gray-500">الاسم المسجل</p>
                              <p className="font-semibold text-gray-900">
                                {
                                  selectedRequest.verificationData
                                    .registeredName
                                }
                              </p>
                            </div>
                          )}
                          {selectedRequest.verificationData
                            ?.freelanceDocNumber && (
                            <div>
                              <p className="text-gray-500">
                                رقم وثيقة العمل الحر
                              </p>
                              <p className="font-semibold text-gray-900">
                                {
                                  selectedRequest.verificationData
                                    .freelanceDocNumber
                                }
                              </p>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <h3 className="font-bold text-gray-800 border-b pb-2 mt-6">
                          بيانات الخدمة
                        </h3>
                        <div className="space-y-3 text-sm">
                          <div>
                            <p className="text-gray-500">عنوان الخدمة</p>
                            <p className="font-semibold text-gray-900">
                              {selectedRequest.serviceTitle}
                            </p>
                          </div>
                          <div>
                            <Link
                              to={`/service/${selectedRequest.serviceId}`}
                              className="text-blue-600 hover:underline inline-flex items-center gap-1"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              مشاهدة مسودة الخدمة
                            </Link>
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Document Preview */}
                  <div className="border rounded-xl p-2 bg-gray-50">
                    <p className="text-center text-gray-500 text-sm mb-2 font-medium">
                      المستند المرفق
                    </p>
                    {requestType === "identity" ? (
                      loadingDocument ? (
                        <div className="h-64 flex flex-col items-center justify-center text-gray-400 gap-2">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-main"></div>
                          <span className="text-sm">جاري تحميل الوثيقة...</span>
                        </div>
                      ) : selectedRequest.verificationData?.documentBase64 ? (
                        (selectedRequest.verificationData.documentBase64.startsWith("data:application/pdf") || selectedRequest.verificationData.documentBase64.includes(".pdf")) ? (
                          <iframe
                            src={
                              selectedRequest.verificationData.documentBase64
                            }
                            className="w-full h-64 md:h-80 rounded-lg border bg-white"
                            title="Document PDF"
                          />
                        ) : (
                          <div
                            className="cursor-pointer group relative"
                            onClick={() =>
                              setExpandedImage(
                                selectedRequest.verificationData.documentBase64,
                              )
                            }
                          >
                            <img
                              src={
                                selectedRequest.verificationData.documentBase64
                              }
                              alt="Document"
                              className="w-full h-auto rounded-lg border bg-white object-contain max-h-80 group-hover:opacity-90 transition-opacity"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/10 transition-colors rounded-lg">
                              <span className="bg-white/90 text-gray-800 text-xs px-2 py-1 rounded shadow opacity-0 group-hover:opacity-100 transition-opacity">
                                تكبير الصورة
                              </span>
                            </div>
                          </div>
                        )
                      ) : (
                        <div className="h-64 flex items-center justify-center text-gray-400">
                          لا يوجد مستند
                        </div>
                      )
                    ) : selectedRequest.verificationDocumentBase64 ? (
                      (selectedRequest.verificationDocumentBase64.startsWith("data:application/pdf") || selectedRequest.verificationDocumentBase64.includes(".pdf")) ? (
                        <iframe
                          src={selectedRequest.verificationDocumentBase64}
                          className="w-full h-64 md:h-80 rounded-lg border bg-white"
                          title="Service Document PDF"
                        />
                      ) : (
                        <div
                          className="cursor-pointer group relative"
                          onClick={() =>
                            setExpandedImage(
                              selectedRequest.verificationDocumentBase64,
                            )
                          }
                        >
                          <img
                            src={selectedRequest.verificationDocumentBase64}
                            alt="Service Document"
                            className="w-full h-auto rounded-lg border bg-white object-contain max-h-80 group-hover:opacity-90 transition-opacity"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/10 transition-colors rounded-lg">
                            <span className="bg-white/90 text-gray-800 text-xs px-2 py-1 rounded shadow opacity-0 group-hover:opacity-100 transition-opacity">
                              تكبير الصورة
                            </span>
                          </div>
                        </div>
                      )
                    ) : (
                      <div className="h-64 flex items-center justify-center text-gray-400">
                        لا توجد وثيقة مرفقة للخدمة
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="p-6 border-t border-gray-100 bg-gray-50 flex gap-4">
                <button
                  onClick={openRejectModal}
                  disabled={processing}
                  className="flex-1 py-3 px-4 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl font-bold transition-colors disabled:opacity-50"
                >
                  رفض الطلب
                </button>
                <button
                  onClick={handleApprove}
                  disabled={processing}
                  className="flex-1 py-3 px-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition-colors shadow-lg disabled:opacity-50"
                >
                  {processing ? "جاري المعالجة..." : "اعتماد التوثيق"}
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Rejection Reason Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div
            className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-modal-in"
          >
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-red-50">
                <h2 className="text-xl font-bold text-red-800 flex items-center gap-2">
                  <HiXCircle />
                  رفض طلب التوثيق
                </h2>
                <button
                  onClick={() => setShowRejectModal(false)}
                  className="text-gray-400 hover:text-red-500"
                >
                  <HiXCircle className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  سبب الرفض (مطلوب)
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="يرجى توضيح سبب الرفض للمستخدم..."
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 min-h-[120px]"
                />
              </div>

              <div className="p-6 border-t border-gray-100 bg-gray-50 flex gap-4">
                <button
                  onClick={() => setShowRejectModal(false)}
                  className="flex-1 py-2.5 px-4 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleConfirmReject}
                  disabled={processing || !rejectionReason.trim()}
                  className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                >
                  {processing ? "جاري الرفض..." : "تأكيد الرفض"}
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Image Zoom Modal */}
      {expandedImage && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm cursor-pointer animate-fade-in"
          onClick={() => setExpandedImage(null)}
        >
          <div
            className="relative max-w-5xl max-h-[90vh] overflow-hidden rounded-lg shadow-2xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
              <button
                onClick={() => setExpandedImage(null)}
                className="absolute top-4 right-4 z-10 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full backdrop-blur-sm transition-colors"
              >
                <HiXCircle className="w-8 h-8" />
              </button>
              <img
                src={expandedImage}
                alt="Document Full View"
                className="w-full h-full object-contain max-h-[90vh] bg-white"
              />
            </div>
          </div>
        )}
    </div>
  );
};

export default AdminVerification;
