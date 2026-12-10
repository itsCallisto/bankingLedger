const accountModel = require("../models/account.model");
const userModel = require("../models/user.model")
const crypto = require("crypto");
const AppError = require("../utils/appError")

function generateAccountNumber() {
    return crypto.randomInt(0, 1_000_000_000_000).toString().padStart(12, "0")
}
async function createAccount(userId) {
    const user = await userModel.findById(userId);
    if (!user) {
        throw new AppError("Invalid user", 401)
    }
    let account;
    try {
        account = await accountModel.create({
            userId,
            accountNumber: generateAccountNumber(),

        })
    }

    catch (err) {
        if (err.code === 11000) {
            throw new AppError("Duplication key error", 409)
        }
        throw err;
    }


    return account;
}

async function getAllAccount(userId) {
    const user = await userModel.findById(userId);
    if (!user) {
        throw new AppError("Invalid user", 401)
    }
    let account;
    try {
        account = await accountModel.find({ userId });
    }

    catch (err) {

        throw err;
    }


    return account;
}


async function getAccount(userId, accountNumber) {
    const user = await userModel.findById(userId);
    if (!user) {
        throw new AppError("Invalid user", 401)
    }
    let account;
    try {
        account = await accountModel.findOne({ userId, accountNumber });
    }

    catch (err) {

        throw err;
    }


    return account;
}


async function getBalance(userId, accountNum) {

    const account = await accountModel.findOne({
        userId,
        accountNumber: accountNum,
        accountType: "CUSTOMER"
    }).select("accountNumber balancePaise currency");

    if (!account) {
        throw new AppError("Account not found", 404);
    }


    
    return account;
}




module.exports = { createAccount, getAllAccount, getAccount,getBalance }
