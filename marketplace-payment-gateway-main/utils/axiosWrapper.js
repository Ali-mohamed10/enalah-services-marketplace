/**
 * Safe axios wrapper with timeout and error handling
 */

const axios = require("axios");

/**
 * Create a safe axios request with timeout and error handling
 * @param {object} config - Axios request configuration
 * @returns {Promise<object>}
 */
const safeAxiosRequest = async (config) => {
  const timeout = config.timeout || 30000; // 30 seconds default timeout

  try {
    const response = await axios({
      ...config,
      timeout,
      validateStatus: (status) => status < 500, // Don't throw on 4xx errors
    });

    return {
      success: response.status >= 200 && response.status < 300,
      status: response.status,
      data: response.data,
      headers: response.headers,
    };
  } catch (error) {
    if (error.code === "ECONNABORTED") {
      throw new Error("Request timeout - PayTabs API did not respond in time");
    }

    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      return {
        success: false,
        status: error.response.status,
        data: error.response.data,
        error: error.response.data?.message || error.message,
      };
    }

    if (error.request) {
      // The request was made but no response was received
      throw new Error("No response received from PayTabs API");
    }

    // Something happened in setting up the request that triggered an Error
    throw new Error(`Request setup error: ${error.message}`);
  }
};

module.exports = {
  safeAxiosRequest,
};
