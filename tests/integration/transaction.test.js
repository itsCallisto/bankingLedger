const request = require("supertest");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const app = require("../../src/app");
const userModel = require("../../src/models/user.model");
const accountModel = require("../../src/models/account.model");
const transactionModel = require("../../src/models/transaction.model");
const ledgerModel = require("../../src/models/ledger.model");

describe("Transaction API", () => {
    let user;
    let tokenCookie;
    let sender;
    let receiver;

    beforeEach(async () => {
        const email = `transaction-${crypto.randomUUID()}@example.com`;
        const password = "TestPassword123";

        user = await userModel.create({
            name: "Transaction Test User",
            email,
            password: await bcrypt.hash(password, 10)
        });

        const loginResponse = await request(app)
            .post("/api/auth/login")
            .send({ email, password });

        expect(loginResponse.status).toBe(201);

        tokenCookie = loginResponse.headers["set-cookie"]
            .find(cookie => cookie.startsWith("token="))
            .split(";")[0];

        [sender, receiver] = await accountModel.create([
            {
                userId: user._id,
                accountNumber: `TEST-${crypto.randomUUID()}`,
                accountType: "CUSTOMER",
                balancePaise: 10000
            },
            {
                userId: user._id,
                accountNumber: `TEST-${crypto.randomUUID()}`,
                accountType: "CUSTOMER",
                balancePaise: 0
            }
        ]);
    });

    afterEach(async () => {
        if (!user) return;

        const transactions = await transactionModel
            .find({ initiatedBy: user._id })
            .select("_id");

        await ledgerModel.deleteMany({
            transactionRef: { $in: transactions.map(tx => tx._id) }
        });
        await transactionModel.deleteMany({ initiatedBy: user._id });
        await accountModel.deleteMany({ userId: user._id });
        await userModel.deleteOne({ _id: user._id });
    });

    test("transfers paise and writes matching debit and credit entries", async () => {
        const response = await request(app)
            .post("/api/transaction/transfer")
            .set("Cookie", tokenCookie)
            .set("Idempotency-key", crypto.randomUUID())
            .send({
                fromAccount: sender.accountNumber,
                toAccount: receiver.accountNumber,
                amountPaise: 2500
            });

        expect(response.status).toBe(201);
        expect(response.body.message).toBe("Transfer Successfully");
        expect(response.body.transaction).toHaveProperty("transactionId");

        const updatedSender = await accountModel.findById(sender._id);
        const updatedReceiver = await accountModel.findById(receiver._id);

        expect(updatedSender.balancePaise).toBe(7500);
        expect(updatedReceiver.balancePaise).toBe(2500);

        const entries = await ledgerModel.find({
            transactionRef: response.body.transaction._id
        });

        expect(entries).toHaveLength(2);
        expect(entries.map(entry => entry.entryType).sort())
            .toEqual(["CREDIT", "DEBIT"]);
        expect(entries.every(entry => entry.amountPaise === 2500)).toBe(true);
    });

    test("does not create a duplicate transfer for the same idempotency key", async () => {
        const idempotencyKey = crypto.randomUUID();
        const transfer = {
            fromAccount: sender.accountNumber,
            toAccount: receiver.accountNumber,
            amountPaise: 2500
        };

        const firstResponse = await request(app)
            .post("/api/transaction/transfer")
            .set("Cookie", tokenCookie)
            .set("Idempotency-key", idempotencyKey)
            .send(transfer);

        const retryResponse = await request(app)
            .post("/api/transaction/transfer")
            .set("Cookie", tokenCookie)
            .set("Idempotency-key", idempotencyKey)
            .send(transfer);

        expect(firstResponse.status).toBe(201);
        expect(retryResponse.status).toBe(201);
        expect(retryResponse.body.transaction.transactionId)
            .toBe(firstResponse.body.transaction.transactionId);

        expect(await transactionModel.countDocuments({ initiatedBy: user._id }))
            .toBe(1);
        expect(await ledgerModel.countDocuments({
            transactionRef: firstResponse.body.transaction._id
        })).toBe(2);
    });

    test("rejects a non-positive transfer amount", async () => {
        const response = await request(app)
            .post("/api/transaction/transfer")
            .set("Cookie", tokenCookie)
            .set("Idempotency-key", crypto.randomUUID())
            .send({
                fromAccount: sender.accountNumber,
                toAccount: receiver.accountNumber,
                amountPaise: 0
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Invalid transfer amount");
    });
});