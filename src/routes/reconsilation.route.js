const express = require("express");
const reconsileAccount = require("../controllers/reconsilation.controller")
const authMiddleware = require("../middlewares/auth.middleware")
const router = express.Router();

router.get("/:accountNumber", authMiddleware.authUser, reconsileAccount.reconcileAccountController);

router.get("/tranaction", authMiddleware.authUser, reconsileAccount.reconcileTransactionController);

module.exports = router;