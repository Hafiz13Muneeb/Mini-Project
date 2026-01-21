const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
    userid: { type: mongoose.Schema.Types.ObjectId, ref: 'user' },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    likes: { type: Number, default: 0 },
    whoLiked: [{ type: mongoose.Schema.Types.ObjectId, ref: 'user' }],
    post: { type: String }
});

module.exports = mongoose.model('post', postSchema);