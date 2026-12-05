const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, "Email is required"],
        lowercase: true,
        trim: true,
        unique: true
    },
    name: {
        type: String,
        required: [true, "Name is required"]
    },
    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user"
    },
    isEmailVerified: {
        type: Boolean,
        required: true,
        default: false
    },
    password: {
        type: String,
        required: [true, "Password is required"]

    }
},
    {
        timestamps: true
    });

const userModel = mongoose.model("user", userSchema);

module.exports = userModel