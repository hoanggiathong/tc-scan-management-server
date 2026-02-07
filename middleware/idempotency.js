const { mcAdd, mcDelete } = require('@/cache')


function factoryIdempotencyMiddleware(prefix) {
    return async (req, res, next) => {
        if (!!process.env.IS_LOCAL) {
            return next();
        }
        const idempotencyKey = req.headers['idempotency-key'];

        if (!idempotencyKey || idempotencyKey === '') {
            next()
            return
            // return res.status(403).json({ message: 'Missing a idempotency key.' });
        }

        try {
            const key = `${prefix}-idempotency-${idempotencyKey}`;

            const isSuccess = await mcAdd(key, "true", { expires: 600 })
            if (!isSuccess) {
                return res.status(409).json({ message: 'Duplicate request detected.' });            }

            // Xử lý dọn dẹp key nếu API lỗi logic
            res.on('finish', async () => {
                // Nếu status code lỗi (400, 500...) thì xóa key để user thử lại
                // Trừ 409 ra (vì 409 là do mình chặn)
                if (res.statusCode >= 400 && res.statusCode !== 409) {
                    try {
                        await mcDelete(key); // Dùng mcDelete
                    } catch (e) {
                    }
                }
            });

            next();
        } catch (err) {
            return res.status(500).json({ message: err.message });
        }
    }
}

module.exports = factoryIdempotencyMiddleware;