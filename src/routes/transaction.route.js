const express = require("express");

const transactionController = require("../controllers/transaction.controller");
const authMiddleware = require("../middlewares/auth.middleware");

const router = express.Router();





// Transfer money
router.post(
    "/transfer",
    authMiddleware.authUser,
    transactionController.transferController
);

router.post(
    "/transfer/:transactionId",
    authMiddleware.authUser,
    transactionController.transferController
);
router.get("/",authMiddleware.authUser,transactionController.getAlltransactionController);

module.exports = router;