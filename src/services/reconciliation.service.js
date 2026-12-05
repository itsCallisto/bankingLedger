const accountModel = require("../models/account.model");
const AppError = require("../utils/appError");
const ledgerModel = require("../models/ledger.model");
const transactionModel = require("../models/transaction.model")

async function reconsileAccount(fromAccount, userId) {
    let totalCredits = 0;
    let totalDebits = 0;
    console.log("Account Number:", fromAccount);
    console.log("User ID:", userId);
    const account = await accountModel.findOne({
        accountNumber: fromAccount,
        userId,
        accountType: "CUSTOMER"
    });
    if (!account) {
        throw new AppError("No such account found", 404);
    }

    const result = await ledgerModel.aggregate([
        {
            $match: {
                accountId: account._id
            }
        },
        {
            $group: {
                _id: "$entryType",
                total: {
                    $sum: "$amountPaise"
                },
                count: {
                    $sum: 1
                }
            }
        }
    ]);
    for (const item of result) {
        if (item._id === "CREDIT") {
            totalCredits = item.total;
        }

        if (item._id === "DEBIT") {
            totalDebits = item.total;
        }
    }
    const ledgerBalance = totalCredits - totalDebits;
    const differencePaise = account.balancePaise - ledgerBalance;

    const status = differencePaise === 0
        ? "RECONCILED"
        : "DISCREPANCY";

    return {
        accountNumber: account.accountNumber,
        accountBalancePaise: account.balancePaise,
        totalCredits,
        totalDebits,
        ledgerBalancePaise: ledgerBalance,
        differencePaise,
        status
    };

}


async function reconcileTransaction(transactionId, userId) {

    const issues = [];
    const transaction = await transactionModel.findOne({
        transactionId
    });

    if (!transaction) {
        throw new AppError("Transaction not found", 404);
    }
    const account = await accountModel.findOne({
        userId,
        _id: {
            $in: [
                transaction.sourceAccountId,
                transaction.destinationAccountId
            ]
        }
    });
    if (!account) {
        throw new AppError("Authentifiaction error", 404);
    }
    console.log("Authenticated userId:", userId);
    console.log("Source account:", transaction.sourceAccountId);
    console.log("Destination account:", transaction.destinationAccountId);

    let entries = [];
    if (transaction.status === "COMPLETED") {
        entries = await ledgerModel.find({
            transactionRef: transaction._id
        });
        const debitEntry = entries.filter(e => e.entryType === "DEBIT");
        const creditEntry = entries.filter(e => e.entryType === "CREDIT");
        if (entries.length !== 2) {
            issues.push("Expected exactly two ledger entries");
        }

        if (debitEntry.length !== 1) {
            issues.push("Expected exactly one debit entry");
        }

        if (creditEntry.length !== 1) {
            issues.push("Expected exactly one credit entry");
        }

        if (debitEntry.length === 1 &&
            !debitEntry[0].accountId.equals(transaction.sourceAccountId)) {
            issues.push("Debit entry belongs to the wrong account");
        }

        if (creditEntry.length === 1 &&
            !creditEntry[0].accountId.equals(transaction.destinationAccountId)) {
            issues.push("Credit entry belongs to the wrong account");
        }
        if (
            debitEntry.length === 1 &&
            debitEntry[0].amountPaise !== transaction.amountPaise
        ) {
            issues.push("Debit amount mismatch");
        }

        if (
            creditEntry.length === 1 &&
            creditEntry[0].amountPaise !== transaction.amountPaise
        ) {
            issues.push("Credit amount mismatch");
        }


        if (
            creditEntry.length === 1 &&
            creditEntry[0].currency !== transaction.currency
        ) {
            issues.push("Credit Currency Mismatch");
        }
        if (
            debitEntry.length === 1 &&
            debitEntry[0].currency !== transaction.currency
        ) {
            issues.push("Debit Currency mismatch");
        }




    }

    else {
        return {
            transactionId: transaction.transactionId,
            status: "NOT_ELIGIBLE",
            transactionStatus: transaction.status,
            issues
        }
    }

    const status = issues.length === 0
        ? "RECONCILED"
        : "DISCREPANCY";

    return {
        transactionId: transaction.transactionId,
        ledgerEntryCount: entries.length,
        transactionStatus: transaction.status,
        status,
        issues
    };
}


module.exports = { reconsileAccount, reconcileTransaction }