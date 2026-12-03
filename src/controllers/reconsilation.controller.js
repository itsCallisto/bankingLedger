const reconciliationService = require("../services/reconciliation.service");

async function reconcileAccountController(req, res, next) {
    try {
        const accountNumber = req.params.accountNumber;
        const userId = req.user.userId;

        const reconciliationData =
            await reconciliationService.reconsileAccount(accountNumber, userId);

        return res.status(200).json({
            message: "Reconciliation data fetched successfully",
            data: reconciliationData
        });

    } catch (error) {
        next(error);
    }
}

async function reconcileTransactionController(req, next, next) {
    try {
        const {transactionId} = req.body;
        const userId = req.user.userId;

        const reconciliationTransactionData =
            await reconciliationService.reconcileTransaction(transactionId, userId);

        return res.status(200).json({
            message: "Reconciliation data fetched successfully",
            data: reconciliationTransactionData
        });

    } catch (error) {
        next(error);
    }
}

module.exports = { reconcileAccountController,reconcileTransactionController };