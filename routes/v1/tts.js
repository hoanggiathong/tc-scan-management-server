const authorizationMiddleware = require("@/middleware/authorization");
const express = require('express');
const router = express.Router();

const axios = require('axios');

const logger = require('@/logger');

router.get('/', async (req, res, next) => {
    try {
        const text = req.query.q;

        if (!text) {
            return res.status(400).send('Missing "text" query parameter');
        }

        const url = "https://translate.google.com/translate_tts?ie=UTF-8&q=" + encodeURIComponent(text) + "&tl=vi&client=tw-ob";

        const response = await axios.get(url, {
            responseType: 'stream',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.36'
            }
        });

        res.setHeader('Content-Type', response.headers['content-type']);

        response.data.pipe(res);

    } catch (error) {
        logger.error('Lỗi khi proxy Google TTS:', error.message);

        // Xử lý lỗi (ví dụ: Google block IP, Lỗi mạng...)
        if (error.response) {
            // Lỗi từ phía Google (4xx, 5xx)
            res.status(error.response.status).send('Lỗi từ dịch vụ Google Translate');
        } else {
            // Lỗi mạng hoặc lỗi hệ thống
            res.status(500).send('Lỗi máy chủ nội bộ');
        }
    }
})

module.exports = router;