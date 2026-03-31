const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messages');

const { CheckLogin } = require('../utils/authHandler'); 
// Sửa import thành uploadImage thay vì upload
const { uploadImage } = require('../utils/uploadHandler');

// 1. Lấy message cuối cùng của mỗi user (get "/")
router.get('/', CheckLogin, messageController.getLatestMessages);

// 2. Lấy toàn bộ message với 1 user cụ thể (get "/:userID")
router.get('/:userID', CheckLogin, messageController.getMessagesWithUser);

// 3. Post tin nhắn (post "/") - Dùng uploadImage.single('file')
router.post('/', CheckLogin, uploadImage.single('file'), messageController.sendMessage);

module.exports = router;