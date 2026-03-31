const Message = require('../schemas/messages');
const mongoose = require('mongoose');

// Lấy toàn bộ message với 1 user (get "/:userID")
exports.getMessagesWithUser = async (req, res) => {
    try {
        const currentUserId = req.user._id; // Lấy ID user hiện tại từ middleware auth
        const { userID } = req.params;

        const messages = await Message.find({
            $or: [
                { from: currentUserId, to: userID },
                { from: userID, to: currentUserId }
            ]
        }).sort({ createdAt: 1 }); // Sắp xếp theo thời gian cũ -> mới

        res.status(200).json({ success: true, data: messages });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// Gửi tin nhắn mới (post "/")
exports.sendMessage = async (req, res) => {
    try {
        const currentUserId = req.user._id;
        const { to, text } = req.body;
        
        let messageType = 'text';
        let messageText = text;

        // Xử lý nếu có file gửi lên (sử dụng middleware uploadHandler)
        if (req.file) {
            messageType = 'file';
            messageText = req.file.path; // Đường dẫn file được lưu
        }

        const newMessage = new Message({
            from: currentUserId,
            to: to,
            messageContent: {
                type: messageType,
                text: messageText
            }
        });

        await newMessage.save();
        res.status(201).json({ success: true, data: newMessage });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// Lấy message cuối cùng của mỗi cuộc hội thoại (get "/")
exports.getLatestMessages = async (req, res) => {
    try {
        const currentUserId = req.user._id;

        const latestMessages = await Message.aggregate([
            {
                // Lấy tất cả tin nhắn có liên quan đến user hiện tại
                $match: {
                    $or: [
                        { from: new mongoose.Types.ObjectId(currentUserId) },
                        { to: new mongoose.Types.ObjectId(currentUserId) }
                    ]
                }
            },
            {
                // Sắp xếp mới nhất lên đầu để lấy $first
                $sort: { createdAt: -1 }
            },
            {
                // Nhóm theo người nhắn cùng (đối tác)
                $group: {
                    _id: {
                        $cond: [
                            { $eq: ["$from", new mongoose.Types.ObjectId(currentUserId)] },
                            "$to",  // Nếu mình là người gửi, nhóm theo người nhận
                            "$from" // Nếu mình là người nhận, nhóm theo người gửi
                        ]
                    },
                    latestMessage: { $first: "$$ROOT" }
                }
            },
            {
                // Đẩy object message ra ngoài
                $replaceRoot: { newRoot: "$latestMessage" }
            },
            {
                $sort: { createdAt: -1 } // Sắp xếp lại danh sách kết quả
            }
        ]);

        res.status(200).json({ success: true, data: latestMessages });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};