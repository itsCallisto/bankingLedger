const express = require("express");
const reconsileAccount = require("../controllers/reconsilation.controller")
const authMiddleware = require("../middlewares/auth.middleware")
const router = express.Router();

router.get("/:accountNumer",authMiddleware.authUser,reconsileAccount.reconcileAccountController)

module.exports = router;