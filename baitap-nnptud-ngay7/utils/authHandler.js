let userController = require('../controllers/users')
let jwt = require('jsonwebtoken')
const fs = require('fs')
const path = require('path')

// Đọc file public key
const publicKey = fs.readFileSync(path.join(__dirname, '../public.pem'), 'utf8');

module.exports = {
    CheckLogin: async function (req, res, next) {
        try {
            if (!req.headers.authorization || !req.headers.authorization.startsWith("Bearer")) {
                res.status(401).send({ message: "Bạn chưa đăng nhập" })
                return;
            }
            let token = req.headers.authorization.split(" ")[1];
            
            // Xác thực token bằng public key và thuật toán RS256
            let result = jwt.verify(token, publicKey, { algorithms: ['RS256'] })
            
            if (result.exp * 1000 < Date.now()) {
                res.status(401).send({ message: "Token đã hết hạn" })
                return;
            }
            let user = await userController.GetAnUserById(result.id);
            if (!user) {
                res.status(401).send({ message: "Người dùng không tồn tại" })
                return;
            }
            req.user = user;
            next()
        } catch (error) {
            res.status(401).send({ message: "Xác thực thất bại, vui lòng đăng nhập lại" })
        }
    }
}