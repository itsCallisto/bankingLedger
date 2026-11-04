const express = require("express");

const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware")
const accountController = require("../controllers/account.controller")


router.post("/account", authMiddleware.authUser, accountController.createAccountController);
router.get("/account", authMiddleware.authUser, accountController.getAllAccountController);



module.exports = router;