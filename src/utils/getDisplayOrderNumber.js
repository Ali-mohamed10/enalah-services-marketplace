/**
 * Returns a human-friendly display order number.
 * Uses the orderNumber field if available, otherwise falls back to a truncated version
 * of the Firestore document ID for backward compatibility with older orders.
 *
 * @param {object|string} order - The order object or just the order string ID.
 * @returns {string} The display string for the order.
 */
export const getDisplayOrderNumber = (order) => {
  if (!order) return "";
  
  let idToProcess = "";
  if (typeof order === "object") {
    if (order.orderNumber) return order.orderNumber;
    idToProcess = order.id || "";
  } else if (typeof order === "string") {
    idToProcess = order;
  }
  
  if (!idToProcess) return "";
  
  // Extract all digits from the technical ID (e.g., ORDER_D_1781174990339_5684)
  const numbersOnly = idToProcess.replace(/\D/g, "");
  if (numbersOnly.length > 0) {
    // Return last 8 digits as a clean fallback number
    return numbersOnly.slice(-8);
  }
  
  return idToProcess.slice(0, 8);
};
