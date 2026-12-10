import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    name: String,
    email: {
        type: String,
        unique: true
    },
    password: String,
    role: {
        type: String,
        default: 'student'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    collection: 'Users'
});

const users = mongoose.model('users', userSchema);

export default users;