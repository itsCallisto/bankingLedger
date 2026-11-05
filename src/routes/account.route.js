const express = require("express");

const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware")
const accountController = require("../controllers/account.controller")



router.post("/createaccount", authMiddleware.authUser, accountController.createAccountController);
router.get("/getAllaccount", authMiddleware.authUser, accountController.getAllAccountController);
router.get("/:accountNumber", authMiddleware.authUser, accountController.getAccountController);



module.exports = router;