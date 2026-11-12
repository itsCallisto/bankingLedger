const transactionService = require("../services/transaction.service");


async function transferController(req, res, next) {
    try {
        const userId = req.user.userId;
        const { fromAccount, toAccount, amountPaise } = req.body;
        const idempotencyKey = req.get("Idempotency-key");
        const transaction = await transactionService.transfer({
            userId,
            fromAccount,
            toAccount,
            amountPaise,
            idempotencyKey
        });
        return res.status(201).json({
            message: "Transfer Successfully",
            transaction
        })

    }
    catch (err) {
        next(err)

    }
}

async function transferinfoController(req, res, next) {
    try {
        const { transactionId } = req.params;
        const userId = req.user.userId;


        const transaction = await transactionService.getTransactioninfo({
            userId,
            transactionId
        });
        return res.status(201).json({
            message: "Fetched Successfully",
            transaction
        })

    }
    catch (err) {
        next(err)

    }
}


async function getAlltransactionController(req, res, next) {
    try {
        let { page = 1, limit = 10 } = req.query;

        page = Number(page);
        limit = Number(limit);

        if (
            !Number.isInteger(page) ||
            !Number.isInteger(limit) ||
            page < 1 ||
            limit < 1
        ) {
            throw new AppError("Invalid pagination parameters", 400);
        }

        
        limit = Math.min(limit, 50);

        const userId = req.user.userId;

        const result = await transactionService.getAllTransactions({
            userId,
            page,
            limit
        });

        return res.status(200).json({
            message: "Transactions fetched successfully",
            ...result
        });

    } catch (err) {
        next(err);
    }
}

module.exports = { transferController, getAlltransactionController,transferinfoController}