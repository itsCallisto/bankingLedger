
const accountService = require("../services/account.service")
async function createAccountController(req, res, next) {

    try {
        const userId = req.user.userId;
        const { account } = await accountService.createAccount(userId);
        return res.status(201).json({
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
        const { account } = await accountService.getAllAccount(userId);
        return res.status(201).json({
            account
        })
    }
    catch (err) {
        next(err)
    }
}

module.exports = { createAccountController,getAllAccountController }