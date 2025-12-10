const axios = require('axios');
const logger = require('@/logger');

// Định nghĩa URL cơ sở của Third-Party API
const BASE_URL = process.env.EUP_API_URL || 'https://api.thirdparty.com';
const API_KEY = process.env.EUP_API_KEY
const CONSUMER_ID=process.env.EUP_CONSUMER_ID;

const apiClient = axios.create({
    baseURL: BASE_URL,
    timeout: 20000, // Timeout 10 giây
    headers: {
        // Thêm các header cần thiết, ví dụ: Authorization, Content-Type
        'Content-Type': 'application/json',
        "X-Eupfin-Api-Key": API_KEY,
        "Consumer-Id": CONSUMER_ID,
    }
});

const REALTIME_PATH = '/realtimeAll'
const DRIVER_PATH = '/drivers'

/**
 * Hàm ví dụ để gọi GET data
 * @returns {Promise<any>} Dữ liệu phản hồi
 */

async function getRealtime() {
    try {
        const response = await apiClient.post(BASE_URL + REALTIME_PATH);
        return response.data; // Axios tự động parse JSON và trả về .data
    } catch (error) {
        logger.error(`Lỗi khi gọi GET ${REALTIME_PATH}:` + error.message);
        // Xử lý lỗi cụ thể (ví dụ: log chi tiết lỗi 4xx/5xx)
        if (error.response) {
            logger.error('Status:' + error.response.status);
            logger.error('Data:' + error.response.data);
        }
        // Ném lỗi để Express route có thể bắt
        throw new Error('Lỗi từ Third-Party API');
    }
}

/**
 * Hàm ví dụ để gọi GET driver
 * @returns {Promise<any>} Dữ liệu phản hồi
 */

async function getDriver() {
    try {
        const response = await apiClient.get(BASE_URL + DRIVER_PATH);
        return response.data; // Axios tự động parse JSON và trả về .data
    } catch (error) {
        logger.error(`Lỗi khi gọi GET ${DRIVER_PATH}:` + error.message);
        // Xử lý lỗi cụ thể (ví dụ: log chi tiết lỗi 4xx/5xx)
        if (error.response) {
            logger.error('Status:' + error.response.status);
            logger.error('Data:' + error.response.data);
        }
        // Ném lỗi để Express route có thể bắt
        throw new Error('Lỗi từ Third-Party API');
    }
}


module.exports = {
    getRealtime,
    getDriver,
    apiClient // Export cả instance nếu cần tùy chỉnh request
};