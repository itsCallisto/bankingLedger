const reconciliationService = require("../services/reconciliation.service");

async function reconcileAccountController(req, res, next) {
    try {
        const accountNumber = req.params.accountNumber;
        const userId = req.user._id; // Verify against your auth middleware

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

module.exports = { reconcileAccountController };