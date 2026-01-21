const mongoose = require('mongoose');

mongoose.connect('mongodb://127.0.0.1:27017/mini-project');

const userSchema = new mongoose.Schema({
    username: { type: String },
    email: { type: String },
    password: { type: String },
    post : [{ type: mongoose.Schema.Types.ObjectId, ref: 'post' }],
    profile: { type: String, default: '/default.png' }
});

module.exports = mongoose.model('user', userSchema);