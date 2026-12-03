const accountModel = require("../models/account.model");
const AppError = require("../utils/appError");
const ledgerModel = require("../models/ledger.model");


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


module.exports = { reconsileAccount }