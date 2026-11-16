const mongoose = require("mongoose");
const crypto = require("crypto");
const ledgerModel = require("../models/ledger.model")
const accountModel = require("../models/account.model");
const transactionModel = require("../models/transaction.model");
const AppError = require("../utils/appError");

async function transfer({
    userId,
    fromAccount,
    toAccount,
    amountPaise,
    idempotencyKey
}) {

    if (!fromAccount || !toAccount) {
        throw new AppError("Both account numbers are required", 400);
    }

    if (fromAccount === toAccount) {
        throw new AppError("Cannot transfer to the same account", 400);
    }

    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
        throw new AppError("Invalid transfer amount", 400);
    }

    if (!idempotencyKey || typeof idempotencyKey !== "string") {
        throw new AppError("Idempotency key is required", 400);
    }

    const session = await mongoose.startSession();

    let transaction;

    try {

        await session.withTransaction(async () => {


            const sender = await accountModel.findOne({
                userId,
                accountNumber: fromAccount,
                accountType: "CUSTOMER"
            }).session(session);

            if (!sender) {
                throw new AppError("Sender account not found", 404);
            }


            const receiver = await accountModel.findOne({
                accountNumber: toAccount,
                accountType: "CUSTOMER"
            }).session(session);

            if (!receiver) {
                throw new AppError("Receiver account not found", 404);
            }


            if (sender.status !== "ACTIVE") {
                throw new AppError("Sender account is inactive", 403);
            }

            if (receiver.status !== "ACTIVE") {
                throw new AppError("Receiver account is inactive", 403);
            }


            if (sender.currency !== receiver.currency) {
                throw new AppError("Currency mismatch", 400);
            }


            const senderResult = await accountModel.updateOne(
                {
                    _id: sender._id,
                    balancePaise: { $gte: amountPaise },
                    status: "ACTIVE"
                },
                {
                    $inc: {
                        balancePaise: -amountPaise
                    }
                },
                { session }
            );

            if (senderResult.modifiedCount !== 1) {
                throw new AppError("Insufficient balance or sender account unavailable", 400);
            }


            const receiverResult = await accountModel.updateOne(
                {
                    _id: receiver._id,
                    status: "ACTIVE"
                },
                {
                    $inc: {
                        balancePaise: amountPaise
                    }
                },
                { session }
            );

            if (receiverResult.modifiedCount !== 1) {
                throw new AppError("Receiver account update failed", 400);
            }


            [transaction] = await transactionModel.create(
                [
                    {
                        transactionId: crypto.randomUUID(),
                        initiatedBy: userId,
                        type: "TRANSFER",
                        amountPaise,
                        currency: sender.currency,
                        sourceAccountId: sender._id,
                        destinationAccountId: receiver._id,
                        status: "COMPLETED",
                        idempotencyKey
                    }
                ],
                { session }
            );

            await ledgerModel.create(
                [
                    {
                        transactionRef: transaction._id,
                        accountId: sender._id,
                        entryType: "DEBIT",
                        amountPaise,
                        currency: sender.currency
                    },
                    {
                        transactionRef: transaction._id,
                        accountId: receiver._id,
                        entryType: "CREDIT",
                        amountPaise,
                        currency: sender.currency
                    }
                ],
                { session }
            );
        });

        return transaction;

    } finally {

        await session.endSession();
    }
}

async function getTransactioninfo(userId, transactionId) {
    const accounts = await accountModel.find({
        userId,
        accountType: "CUSTOMER"
    }).select("_id");
    const accountIds = accounts.map(account => account._id)
    const transactioninfo = await transactionModel.findOne({
        transactionId,
        $or: [
            { sourceAccountId: { $in: accountIds } },
            { destinationAccountId: { $in: accountIds } }
        ]
    }).select("sourceAccountId destinationAccountId amountPaise status type");
    if (!transactioninfo) {
        throw new AppError("No transaction record found", 401)
    }

    return transactioninfo;

}

async function getAllTransactions(userId, page, limit) {
    const accounts = await accountModel.find({
        userId,
        accountType: "CUSTOMER"
    }).select("_id");
    const accountIds = accounts.map(account => account._id)
    const query = {
       
        $or: [
            { sourceAccountId: { $in: accountIds } },
            { destinationAccountId: { $in: accountIds } }
        ]
    };
   
    const skip = (page-1) * limit;



   const [transactions,totalRecords] = await Promise.all([
    transactionModel.find(query)
    .select("sourceAccountId destinationAccountId amountPaise status type currency createdAt")
    .sort({createdAt : -1, _id:-1})
    .skip(skip)
    .limit(limit),

    transactionModel.countDocuments(query)

   ])
    const totalPages = Math.ceil(totalRecords /limit);
   return{
    pagination:{
        currentPage: page,
        limit,
        totalRecords,
        totalPages,
        hasNextPage: page<totalPages,
        hasPreviousPage: page>1
    },
    transactions
   };

}

module.exports = { transfer, getTransactioninfo,getAllTransactions };