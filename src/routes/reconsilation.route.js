const express = require("express");
const reconciliationController = require("../controllers/reconsilation.controller");
const authMiddleware = require("../middlewares/auth.middleware");

const router = express.Router();

router.post(
    "/transaction/reconcile",
    authMiddleware.authUser,
    reconciliationController.reconcileTransactionController
);

router.get(
    "/:accountNumber",
    authMiddleware.authUser,
    reconciliationController.reconcileAccountController
);

module.exports = router;