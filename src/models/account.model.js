const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: function () {
            return this.accountType === "CUSTOMER";
        },
        index: true
    },

    accountNumber: {
        type: String,
        required: true,
        unique: true
    },

    accountType: {
        type: String,
        enum: ["CUSTOMER", "SYSTEM"],
        required: true,
        default: "CUSTOMER"
    },

    systemAccountType: {
        type: String,
        enum: ["BANK_RESERVE", "CLEARING"],
        default: null
    },

    balancePaise: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
        validate: {
            validator: Number.isSafeInteger,
            message: "Balance must be a safe integer in paise"
        }
    },

    status: {
        type: String,
        enum: ["ACTIVE", "FROZEN", "CLOSED"],
        default: "ACTIVE"
    },

    currency: {
        type: String,
        default: "INR",
        immutable: true
    }

}, {
    timestamps: true
});

const accountModel = mongoose.model("account",accountSchema);

module.exports=accountModel;