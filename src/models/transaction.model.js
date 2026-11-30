const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
    {
        transactionId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        type: {
            type: String,
            enum: ["DEPOSIT", "WITHDRAWAL", "TRANSFER"],
            required: true
        },
        initiatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: true
        },
        requestHash: {
            type: String,
            required: true
        },

        amountPaise: {
            type: Number,
            required: true,
            min: [1, "Transaction amount must be greater than zero"],
            validate: {
                validator: Number.isSafeInteger,
                message: "Amount must be a safe integer in paise"
            }
        },

        currency: {
            type: String,
            required: true,
            default: "INR",
            immutable: true
        },

        sourceAccountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "account",
            required: true
        },

        destinationAccountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "account",
            required: true
        },

        status: {
            type: String,
            enum: ["PENDING", "COMPLETED", "FAILED", "REVERSED"],
            default: "PENDING",
            required: true
        },

        idempotencyKey: {
            type: String,
            required: true,
            trim: true,

        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate transaction processing keys.
transactionSchema.index(
    { initiatedBy: 1, idempotencyKey: 1 },
    { unique: true }
);

const transactionModel = mongoose.model(
    "transaction",
    transactionSchema
);

module.exports = transactionModel;