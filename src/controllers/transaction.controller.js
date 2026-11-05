const transactionService = require("../services/transaction.service");


async function transferController(req,res,next){
    try{
        const userId = req.user.userId;
        const {fromAccount,toAccount,amount} = req.body;
        const idempotencyKey = req.get("Idempotency-key");
        const transaction = await transferService({
            userId,
            fromAccount,
            toAccount,
            amount,
            idempotencyKey
        });
        return res.status(201).json({
            message:"Transfer Successfully",
            transaction
        })

    }
    catch(err){
        next(err)
    }
}
module.exports = {transferController}