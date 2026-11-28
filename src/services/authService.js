// Authentication and user management — Supabase Auth + profiles table

import axios from "axios";
import { supabase } from "../lib/supabaseClient";
import { isAdminEmail } from "../utils/adminConstants";
import { profileFromDb, profileToDb } from "./profileMapper";

const backendUrl =
  import.meta.env.VITE_BACKEND_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "https://backend-marketplaces.vercel.app";

/**
 * @param {string} username
 * @returns {Promise<boolean>}
 */
export const checkUsernameExists = async (username) => {
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .limit(1);
  if (error) {
    console.error("Error checking username:", error);
    throw error;
  }
  return (data?.length ?? 0) > 0;
};

/**
 * Create account with email/password + profile row
 */
export const signUpWithEmail = async (email, password, userData) => {
  try {
    const usernameExists = await checkUsernameExists(userData.username);
    if (usernameExists) {
      throw new Error(
        "اسم المستخدم الذي اخترته مستخدم من قبل، يرجى اختيار اسم آخر.",
      );
    }

    const role = isAdminEmail(email) ? "admin" : "user";

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: userData.fullName || "",
          username: userData.username,
          job_title: userData.jobTitle || "",
          user_type: userData.userType || "buyer",
          region: userData.region || "",
          phone_number: userData.phoneNumber || "",
          terms_accepted: !!userData.termsAccepted,
          role,
        },
      },
    });

    if (authError) throw authError;
    const user = authData.user;
    if (!user) throw new Error("Sign up failed — no user returned");

    // If an active session exists (auto-confirm enabled), handle avatar upload and profile update
    if (authData.session) {
      let profileImageUrl = "";
      if (userData.profileImageFile) {
        try {
          const { uploadFile } = await import("./storageService");
          profileImageUrl = await uploadFile(
            userData.profileImageFile,
            `profile-images/${user.id}/avatar.webp`,
          );
        } catch (uploadErr) {
          console.error("Failed to upload profile image on signup:", uploadErr);
        }
      }

      if (profileImageUrl) {
        await supabase
          .from("profiles")
          .update({ profile_image_url: profileImageUrl, updated_at: new Date().toISOString() })
          .eq("id", user.id);
      }
    }

    // Trigger auto email verification via custom backend if available
    sendCustomEmailVerification(user.id, email, userData.fullName).catch(
      (mailErr) => {
        console.warn(
          "Auto verification email failed to send during signup:",
          mailErr,
        );
      },
    );

    return { user, session: authData.session };
  } catch (error) {
    console.error("Sign up error:", error);
    throw error;
  }
};

export const signInWithEmail = async (email, password) => {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;

    const user = data.user;
    const role = isAdminEmail(email) ? "admin" : "user";

    const { data: existing, error: fetchErr } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    if (fetchErr) throw fetchErr;

    if (existing) {
      const updates = { updated_at: new Date().toISOString() };
      if (existing.role !== role) updates.role = role;
      if (Object.keys(updates).length > 1) {
        await supabase.from("profiles").update(updates).eq("id", user.id);
      }
    } else {
      await supabase.from("profiles").insert({
        id: user.id,
        email,
        role,
        wallet_balance: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    return { user, session: data.session };
  } catch (error) {
    console.error("Sign in error:", error);
    throw error;
  }
};

export const resetPassword = async (email) => {
  const normalizedEmail = email.trim().toLowerCase();
  const resetRedirectUrl = `${typeof window !== "undefined" ? window.location.origin : "https://enalink.sa"}/auth/reset-password`;

  try {
    const response = await axios.post(`${backendUrl}/api/send-password-reset`, {
      email: normalizedEmail,
      redirectTo: resetRedirectUrl,
    });
    return response.data;
  } catch (error) {
    console.warn("Backend password reset failed, falling back to direct Supabase Auth:", error);
    const { error: supaErr } = await supabase.auth.resetPasswordForEmail(
      normalizedEmail,
      { redirectTo: resetRedirectUrl }
    );
    if (supaErr) {
      console.error("Supabase resetPasswordForEmail error:", supaErr);
      const message =
        supaErr.message ||
        error.response?.data?.message ||
        error.message ||
        "حدث خطأ أثناء إرسال رابط إعادة تعيين كلمة المرور.";
      throw new Error(message);
    }
    return { success: true, message: "تم إرسال رابط إعادة تعيين كلمة المرور بنجاح." };
  }
};

export const updatePassword = async (newPassword) => {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) {
    console.error("Update password error:", error);
    throw error;
  }
  return data;
};

export const sendCustomEmailVerification = async (userId, email, name = "") => {
  try {
    const response = await axios.post(
      `${backendUrl}/api/send-email-verification`,
      {
        userId,
        email: email.trim().toLowerCase(),
        name,
      },
    );
    return response.data;
  } catch (error) {
    console.error("Email verification error:", error);
    const message =
      error.response?.data?.message ||
      error.message ||
      "حدث خطأ أثناء إرسال رابط تأكيد البريد الإلكتروني.";
    throw new Error(message);
  }
};

export const logout = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error("Logout error:", error);
    throw error;
  }
};

export const getUserData = async (uid) => {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", uid)
    .maybeSingle();
  if (error) {
    console.error("Get user data error:", error);
    throw error;
  }
  return profileFromDb(data);
};

export const checkIsAdmin = async (uid) => {
  try {
    const userData = await getUserData(uid);
    return userData?.role === "admin";
  } catch (error) {
    console.error("Error checking admin status:", error);
    return false;
  }
};

/**
 * Admin creates a user without switching the current session.
 * Uses gateway Admin API (service role) — do not create users from the browser service key.
 */
export const signUpWithEmailSecondary = async (email, password, userData) => {
  const usernameExists = await checkUsernameExists(userData.username);
  if (usernameExists) {
    throw new Error(
      "اسم المستخدم الذي اخترته مستخدم من قبل، يرجى اختيار اسم آخر.",
    );
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error("يجب تسجيل الدخول كمسؤول لإنشاء مستخدم");
  }

  const response = await axios.post(
    `${backendUrl}/api/admin-create-user`,
    {
      email,
      password,
      userData: {
        ...userData,
        role: isAdminEmail(email) ? "admin" : "user",
      },
    },
    {
      headers: { Authorization: `Bearer ${session.access_token}` },
    },
  );

  return response.data;
};

export { profileFromDb, profileToDb };
