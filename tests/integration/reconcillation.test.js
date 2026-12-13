const request = require("supertest");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const app = require("../../src/app");
const userModel = require("../../src/models/user.model");
const accountModel = require("../../src/models/account.model");
const ledgerModel = require("../../src/models/ledger.model");
const transactionModel = require("../../src/models/transaction.model");

describe("Account reconciliation", () => {
    let user;
    let tokenCookie;
    let sender;
    let testAccount;
    let receiver;

    beforeEach(async () => {
        user = null;
        sender = null;
        testAccount = null;
        receiver = null;

        const email = `reconciliation-${crypto.randomUUID()}@example.com`;
        const password = "TestPassword123";

        user = await userModel.create({
            name: "Reconciliation Test User",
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

        [sender, testAccount, receiver] = await accountModel.create([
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

        const accounts = await accountModel
            .find({ userId: user._id })
            .select("_id");
        const accountIds = accounts.map(account => account._id);

        await ledgerModel.deleteMany({
            accountId: { $in: accountIds }
        });
        await transactionModel.deleteMany({
            initiatedBy: user._id
        });
        await accountModel.deleteMany({
            userId: user._id
        });
        await userModel.deleteOne({
            _id: user._id
        });
    });

    test("reconciles an empty account with a zero balance", async () => {
        const createResponse = await request(app)
            .post("/api/account/createaccount")
            .set("Cookie", tokenCookie);

        expect(createResponse.status).toBe(201);

        const account = createResponse.body.account;
        expect(account.balancePaise).toBe(0);

        expect(await ledgerModel.countDocuments({
            accountId: account._id
        })).toBe(0);

        const response = await request(app)
            .get(`/api/reconciliation/${account.accountNumber}`)
            .set("Cookie", tokenCookie);

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual({
            accountNumber: account.accountNumber,
            accountBalancePaise: 0,
            totalCredits: 0,
            totalDebits: 0,
            ledgerBalancePaise: 0,
            differencePaise: 0,
            status: "RECONCILED"
        });
    });

    test("reconciles when credits minus debits equal the account balance", async () => {
        const incomingTransfer = await request(app)
            .post("/api/transaction/transfer")
            .set("Cookie", tokenCookie)
            .set("Idempotency-key", crypto.randomUUID())
            .send({
                fromAccount: sender.accountNumber,
                toAccount: testAccount.accountNumber,
                amountPaise: 10000
            });

        expect(incomingTransfer.status).toBe(201);

        const outgoingTransfer = await request(app)
            .post("/api/transaction/transfer")
            .set("Cookie", tokenCookie)
            .set("Idempotency-key", crypto.randomUUID())
            .send({
                fromAccount: testAccount.accountNumber,
                toAccount: receiver.accountNumber,
                amountPaise: 2000
            });

        expect(outgoingTransfer.status).toBe(201);

        const response = await request(app)
            .get(`/api/reconciliation/${testAccount.accountNumber}`)
            .set("Cookie", tokenCookie);

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual({
            accountNumber: testAccount.accountNumber,
            accountBalancePaise: 8000,
            totalCredits: 10000,
            totalDebits: 2000,
            ledgerBalancePaise: 8000,
            differencePaise: 0,
            status: "RECONCILED"
        });
    });
    test("reports a discrepancy when the account balance differs from its ledger", async () => {
        const incomingTransfer = await request(app)
            .post("/api/transaction/transfer")
            .set("Cookie", tokenCookie)
            .set("Idempotency-key", crypto.randomUUID())
            .send({
                fromAccount: sender.accountNumber,
                toAccount: testAccount.accountNumber,
                amountPaise: 10000
            });

        expect(incomingTransfer.status).toBe(201);

        const outgoingTransfer = await request(app)
            .post("/api/transaction/transfer")
            .set("Cookie", tokenCookie)
            .set("Idempotency-key", crypto.randomUUID())
            .send({
                fromAccount: testAccount.accountNumber,
                toAccount: receiver.accountNumber,
                amountPaise: 2000
            });

        expect(outgoingTransfer.status).toBe(201);


        const updateResult = await accountModel.updateOne(
            { _id: testAccount._id },
            { $inc: { balancePaise: 100 } }
        );

        expect(updateResult.modifiedCount).toBe(1);

        const response = await request(app)
            .get(`/api/reconciliation/${testAccount.accountNumber}`)
            .set("Cookie", tokenCookie);

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual({
            accountNumber: testAccount.accountNumber,
            accountBalancePaise: 8100,
            totalCredits: 10000,
            totalDebits: 2000,
            ledgerBalancePaise: 8000,
            differencePaise: 100,
            status: "DISCREPANCY"
        });
    });
    test("returns 404 when reconciling an unknown account", async () => {
        const unknownAccountNumber = `TEST-${crypto.randomUUID()}`;

        const response = await request(app)
            .get(`/api/reconciliation/${unknownAccountNumber}`)
            .set("Cookie", tokenCookie);

        expect(response.status).toBe(404);
    });
    test("returns 404 when another user requests the sender's reconciliation report", async () => {
        const email = `other-user-${crypto.randomUUID()}@example.com`;
        const password = "TestPassword123";

        const otherUser = await userModel.create({
            name: "Other User",
            email,
            password: await bcrypt.hash(password, 10)
        });

        try {
            const login = await request(app)
                .post("/api/auth/login")
                .send({ email, password });

            expect(login.status).toBe(201);

            const tokenCookie = login.headers["set-cookie"]
                .find(cookie => cookie.startsWith("token="))
                .split(";")[0];

            // The cookie belongs to the other user; the sender account does not.
            const response = await request(app)
                .get(`/api/reconciliation/${sender.accountNumber}`)
                .set("Cookie", tokenCookie);

            expect(response.status).toBe(404);
            expect(response.body).not.toHaveProperty("data.accountBalancePaise");
        } finally {
            await userModel.deleteOne({ _id: otherUser._id });
        }
    });
    test("returns 401 and no account data when the login cookie is missing", async () => {
        const response = await request(app)
            .get(`/api/reconciliation/${sender.accountNumber}`);

        expect(response.status).toBe(401);
        expect(response.body).not.toHaveProperty("data");
    });
    test("reports a negative difference when the stored balance is lower than the ledger", async () => {
        const transfer = await request(app)
            .post("/api/transaction/transfer")
            .set("Cookie", tokenCookie)
            .set("Idempotency-key", crypto.randomUUID())
            .send({
                fromAccount: sender.accountNumber,
                toAccount: testAccount.accountNumber,
                amountPaise: 8000
            });

        expect(transfer.status).toBe(201);


        const update = await accountModel.updateOne(
            { _id: testAccount._id },
            { $inc: { balancePaise: -100 } }
        );
        expect(update.modifiedCount).toBe(1);

        const response = await request(app)
            .get(`/api/reconciliation/${testAccount.accountNumber}`)
            .set("Cookie", tokenCookie);

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual({
            accountNumber: testAccount.accountNumber,
            accountBalancePaise: 7900,
            totalCredits: 8000,
            totalDebits: 0,
            ledgerBalancePaise: 8000,
            differencePaise: -100,
            status: "DISCREPANCY"
        });
    });
    test("adds multiple credits and reports zero debits for the receiving account", async () => {
        // Amounts are in paise: ₹30, then ₹20.
        for (const amountPaise of [3000, 2000]) {
            const transfer = await request(app)
                .post("/api/transaction/transfer")
                .set("Cookie", tokenCookie)
                .set("Idempotency-key", crypto.randomUUID())
                .send({
                    fromAccount: sender.accountNumber,
                    toAccount: testAccount.accountNumber,
                    amountPaise
                });

            expect(transfer.status).toBe(201);
        }

        const response = await request(app)
            .get(`/api/reconciliation/${testAccount.accountNumber}`)
            .set("Cookie", tokenCookie);

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual({
            accountNumber: testAccount.accountNumber,
            accountBalancePaise: 5000,
            totalCredits: 5000,
            totalDebits: 0,
            ledgerBalancePaise: 5000,
            differencePaise: 0,
            status: "RECONCILED"
        });
    });
    test("reconciles a completed transfer with one matching debit and one matching credit", async () => {
        const transfer = await request(app)
            .post("/api/transaction/transfer")
            .set("Cookie", tokenCookie)
            .set("Idempotency-key", crypto.randomUUID())
            .send({
                fromAccount: sender.accountNumber,
                toAccount: receiver.accountNumber,
                amountPaise: 3000
            });

        expect(transfer.status).toBe(201);

        const transactionId = transfer.body.transaction.transactionId;
        const response = await request(app)
            .post("/api/reconciliation/transaction/reconcile")
            .set("Cookie", tokenCookie)
            .send({ transactionId });

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual({
            transactionId,
            transactionStatus: "COMPLETED",
            ledgerEntryCount: 2,
            status: "RECONCILED",
            issues: []
        });
    });

});
describe("transaction reconciliation with invalid ledger entries", () => {
    let transaction;
    let user;
    let tokenCookie;
    let sender;
    let testAccount;
    let receiver;
    beforeEach(async () => {
        user = null;
        sender = null;
        testAccount = null;
        receiver = null;

        const email = `reconciliation-${crypto.randomUUID()}@example.com`;
        const password = "TestPassword123";

        user = await userModel.create({
            name: "Reconciliation Test User",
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

        [sender, testAccount, receiver] = await accountModel.create([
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
            },
            {
                userId: user._id,
                accountNumber: `TEST-${crypto.randomUUID()}`,
                accountType: "CUSTOMER",
                balancePaise: 0
            }
        ]);
        const transfer = await request(app)
            .post("/api/transaction/transfer")
            .set("Cookie", tokenCookie)
            .set("Idempotency-key", crypto.randomUUID())
            .send({
                fromAccount: sender.accountNumber,
                toAccount: receiver.accountNumber,
                amountPaise: 3000
            });

        expect(transfer.status).toBe(201);
        transaction = transfer.body.transaction;
    });

    async function getReconciliationReport() {
        const response = await request(app)
            .post("/api/reconciliation/transaction/reconcile")
            .set("Cookie", tokenCookie)
            .send({ transactionId: transaction.transactionId });

        expect(response.status).toBe(200);
        return response.body.data;
    }

    test("reports a missing credit when only the sender's debit remains", async () => {
        const result = await ledgerModel.deleteOne({
            transactionRef: transaction._id,
            accountId: receiver._id,
            entryType: "CREDIT"
        });
        expect(result.deletedCount).toBe(1);

        const report = await getReconciliationReport();

        expect(report.status).toBe("DISCREPANCY");
        expect(report.ledgerEntryCount).toBe(1);
        expect(report.issues).toHaveLength(2);
        expect(report.issues).toContain("Expected exactly two ledger entries");
        expect(report.issues).toContain("Expected exactly one credit entry");
    });

    test("reports an extra debit when the transaction has three entries", async () => {

        await ledgerModel.create({
            transactionRef: transaction._id,
            accountId: testAccount._id,
            entryType: "DEBIT",
            amountPaise: transaction.amountPaise,
            currency: transaction.currency
        });

        const report = await getReconciliationReport();

        expect(report.status).toBe("DISCREPANCY");
        expect(report.ledgerEntryCount).toBe(3);
        expect(report.issues).toHaveLength(2);
        expect(report.issues).toContain("Expected exactly two ledger entries");
        expect(report.issues).toContain("Expected exactly one debit entry");
    });

    test("reports two debits and no credit even though the entry count is two", async () => {
        const result = await ledgerModel.updateOne(
            {
                transactionRef: transaction._id,
                accountId: receiver._id,
                entryType: "CREDIT"
            },
            { $set: { entryType: "DEBIT" } }
        );
        expect(result.modifiedCount).toBe(1);

        const report = await getReconciliationReport();

        expect(report.status).toBe("DISCREPANCY");
        expect(report.ledgerEntryCount).toBe(2);
        expect(report.issues).toHaveLength(2);
        expect(report.issues).toContain("Expected exactly one debit entry");
        expect(report.issues).toContain("Expected exactly one credit entry");
    });
    test("Wrong account on a ledger entry", async () => {
        const result = await ledgerModel.updateOne(
            {
                transactionRef: transaction._id,
                accountId: sender._id,
                entryType: "DEBIT"
            },
            { $set: { accountId: testAccount._id } }
        );
        expect(result.modifiedCount).toBe(1);
        const report = await getReconciliationReport();
        expect(report.status).toBe("DISCREPANCY");
        expect(report.issues).toContain("Debit entry belongs to the wrong account");
    })
    test("Wrong amount on a ledger entry", async () => {
        const result = await ledgerModel.updateOne(
            {
                transactionRef: transaction._id,
                accountId: sender._id,
                entryType: "DEBIT"
            },
            { $set: { amountPaise: 3001 } }
        );
        expect(result.modifiedCount).toBe(1);
        const report = await getReconciliationReport();
        expect(report.status).toBe("DISCREPANCY");
        expect(report.issues).toContain("Debit amount mismatch");
    })
    test.each(["PENDING", "FAILED", "REVERSED"])(
        "returns NOT_ELIGIBLE when the transaction status is %s",
        async (transactionStatus) => {
            const result = await transactionModel.updateOne(
                { _id: transaction._id },
                { $set: { status: transactionStatus } }
            );
            expect(result.modifiedCount).toBe(1);

            const report = await getReconciliationReport();

            expect(report).toEqual({
                transactionId: transaction.transactionId,
                transactionStatus,
                status: "NOT_ELIGIBLE",
                issues: []
            });
        }
    );
    test("returns 401 and no transaction report when the login cookie is missing", async () => {
        const response = await request(app)
            .post("/api/reconciliation/transaction/reconcile")
            .send({ transactionId: transaction.transactionId });

        expect(response.status).toBe(401);
        expect(response.body).not.toHaveProperty("data");
    });
    test("lets both account owners reconcile their transfer but rejects an unrelated user", async () => {
        const extraUserIds = [];
        let receiverAccount;

        async function createLoggedInUser(name) {
            const email = `reconciliation-${crypto.randomUUID()}@example.com`;
            const password = "TestPassword123";

            const newUser = await userModel.create({
                name,
                email,
                password: await bcrypt.hash(password, 10)
            });
            extraUserIds.push(newUser._id);

            const login = await request(app)
                .post("/api/auth/login")
                .send({ email, password });

            expect(login.status).toBe(201);

            const cookie = login.headers["set-cookie"]
                .find(value => value.startsWith("token="))
                .split(";")[0];

            return { userId: newUser._id, cookie };
        }

        function requestReport(transactionId, cookie) {
            return request(app)
                .post("/api/reconciliation/transaction/reconcile")
                .set("Cookie", cookie)
                .send({ transactionId });
        }

        try {
            const receiverOwner = await createLoggedInUser("Receiver Owner");
            const outsider = await createLoggedInUser("Unrelated User");

            // The receiver from the shared setup belongs to the sender's owner.
            // Create a separate account that actually belongs to the second user.
            receiverAccount = await accountModel.create({
                userId: receiverOwner.userId,
                accountNumber: `TEST-${crypto.randomUUID()}`,
                accountType: "CUSTOMER",
                balancePaise: 0
            });

            const transfer = await request(app)
                .post("/api/transaction/transfer")
                .set("Cookie", tokenCookie)
                .set("Idempotency-key", crypto.randomUUID())
                .send({
                    fromAccount: sender.accountNumber,
                    toAccount: receiverAccount.accountNumber,
                    amountPaise: 3000
                });

            expect(transfer.status).toBe(201);
            const { transactionId } = transfer.body.transaction;

            const senderReport = await requestReport(transactionId, tokenCookie);
            expect(senderReport.status).toBe(200);
            expect(senderReport.body.data).toMatchObject({
                transactionId,
                status: "RECONCILED"
            });

            const receiverReport = await requestReport(transactionId, receiverOwner.cookie);
            expect(receiverReport.status).toBe(200);
            expect(receiverReport.body.data).toEqual(senderReport.body.data);

            const outsiderReport = await requestReport(transactionId, outsider.cookie);
            expect(outsiderReport.status).toBe(404);
            expect(outsiderReport.body).not.toHaveProperty("data");
        } finally {
            if (receiverAccount) {
                await ledgerModel.deleteMany({ accountId: receiverAccount._id });
                await accountModel.deleteOne({ _id: receiverAccount._id });
            }
            await userModel.deleteMany({ _id: { $in: extraUserIds } });
        }
    });
});