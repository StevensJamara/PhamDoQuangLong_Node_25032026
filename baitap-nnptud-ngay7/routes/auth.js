var express = require("express");
var router = express.Router();
let userController = require('../controllers/users');
let bcrypt = require('bcrypt');
let jwt = require('jsonwebtoken');
let fs = require('fs');
let path = require('path');
const { CheckLogin } = require("../utils/authHandler");
const { ChangePasswordValidator, validatedResult } = require('../utils/validateHandler');

// Đọc file private key để ký JWT
const privateKey = fs.readFileSync(path.join(__dirname, '../private.pem'), 'utf8');

router.post('/register', async function (req, res, next) {
    try {
        let { username, password, email } = req.body;
        // Trả lại chuỗi ObjectId 24 ký tự hợp lệ thay vì dùng "r3"
        let newUser = await userController.CreateAnUser(
            username, password, email, "69b0ddec842e41e8160132b8" 
        )
        res.send(newUser)
    } catch (error) {
        res.status(404).send(error.message)
    }
})

router.post('/login', async function (req, res, next) {
    try {
        let { username, password } = req.body;
        let user = await userController.GetAnUserByUsername(username);
        if (!user) {
            return res.status(404).send({ message: "Thông tin đăng nhập sai" })
        }
        if (user.lockTime > Date.now()) {
            return res.status(403).send({ message: "Bạn đang bị khóa tài khoản tạm thời" })
        }
        if (bcrypt.compareSync(password, user.password)) {
            user.loginCount = 0;
            await user.save();
            
            // KÝ TOKEN BẰNG RS256 và PRIVATE KEY
            let token = jwt.sign({
                id: user._id
            }, privateKey, {
                expiresIn: '1h',
                algorithm: 'RS256'
            });
            
            res.send({ token: token })
        } else {
            user.loginCount++;
            if (user.loginCount >= 3) {
                user.loginCount = 0;
                user.lockTime = Date.now() + 3600 * 1000; // Khóa 1 tiếng
            }
            await user.save()
            res.status(404).send({ message: "Thông tin đăng nhập sai" })
        }
    } catch (error) {
        res.status(500).send({ message: error.message })
    }
})

router.get('/me', CheckLogin, function(req, res, next){
    res.send(req.user)
})

// === ĐÂY LÀ HÀM CHANGE PASSWORD MỚI ===
router.post('/changepassword', CheckLogin, ChangePasswordValidator, validatedResult, async function (req, res, next) {
    try {
        let { oldpassword, newpassword } = req.body;
        let user = req.user; // Lấy từ middleware CheckLogin

        // 1. Kiểm tra mật khẩu cũ có khớp không
        let isMatch = bcrypt.compareSync(oldpassword, user.password);
        if (!isMatch) {
            return res.status(400).send({ message: "Mật khẩu cũ không chính xác" });
        }

        // 2. Cập nhật mật khẩu mới (Mongoose pre-save hook trong users.js sẽ tự động mã hoá nó)
        user.password = newpassword;
        await user.save();

        res.status(200).send({ message: "Đổi mật khẩu thành công" });
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

module.exports = router;