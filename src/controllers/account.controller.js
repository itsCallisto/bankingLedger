const accountService = require("../services/account.service")
async function createAccountController(req, res, next) {

    try {
        const userId = req.user.userId;
        const account = await accountService.createAccount(userId);
        return res.status(201).json({
            message: "account creation is succesfull",
            account
        })
    }
    catch (err) {
        next(err)
    }


}

async function getAllAccountController(req, res, next) {
    try {
        const userId = req.user.userId;
        const account = await accountService.getAllAccount(userId);
        return res.status(200).json({
            account
        })
    }
    catch (err) {
        next(err)
    }
}
async function getAccountController(req, res, next) {
    try {
        const { accountNumber } = req.params;
        const userId = req.user.userId;
        const account = await accountService.getAccount(userId, accountNumber);
        const accountResponse = {
            accountId: account._id,
            accountNumber: account.accountNumber,
            balancePaise: account.balancePaise,
            currency: account.currency,
            status: account.status
        };
        return res.status(200).json({
            message: "Account fetched successfully",
            accountResponse
        })
    }
    catch (err) {
        next(err)
    }
}

async function getBalanceController(req, res, next) {
    try {
        const { accountNumber } = req.params;
        const userId = req.user.userId;

        const account = await accountService.getBalance(
            userId,
            accountNumber
        );

        const balance = {
            accountNumber: account.accountNumber,
            balancePaise: account.balancePaise,
            currency: account.currency
        };

        return res.status(200).json({
            message: "Balance fetched successfully",
            balance
        });

    } catch (err) {
        next(err);
    }
}

module.exports = { createAccountController, getAllAccountController, getAccountController,getBalanceController }
