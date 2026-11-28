/**
 * Admin Utility Functions
 * Helper functions for admin role checking and protection
 */

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Check if current user is admin
 * @param {Object} userData - User data from AuthContext
 * @returns {boolean} - True if user is admin
 */
export const isAdmin = (userData) => {
  return userData?.role === "admin";
};

/**
 * React hook to check if current user is admin
 * @returns {boolean} - True if current user is admin
 */
export const useIsAdmin = () => {
  const { userData } = useAuth();
  return isAdmin(userData);
};

/**
 * Protected route component wrapper
 * Redirects non-admin users
 * Note: Use this as a component wrapper in routes
 */
export const AdminRoute = ({ children }) => {
  const { userData, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && !isAdmin(userData)) {
      navigate("/");
    }
  }, [userData, isLoading, navigate]);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!isAdmin(userData)) {
    return null;
  }

  return children;
};
