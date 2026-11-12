const mongoose = require("mongoose");

const ledgerSchema = new mongoose.Schema({
    transactionRef: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "transaction",
        required: true,
        index: true
    },

    accountId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "account",
        required: true,
        index: true
    },

    entryType: {
        type: String,
        enum: ["DEBIT", "CREDIT"],
        required: true
    },

    amountPaise: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isSafeInteger,
            message: "Amount must be a safe integer"
        }
    },

    currency: {
        type: String,
        required: true,
        default: "INR",
        immutable: true
    }

}, {
    timestamps: {
        createdAt: true,
        updatedAt: false
    }
});


ledgerSchema.index(
    { transactionRef: 1, accountId: 1, entryType: 1 },
    { unique: true }
);

module.exports = mongoose.model("ledger", ledgerSchema);