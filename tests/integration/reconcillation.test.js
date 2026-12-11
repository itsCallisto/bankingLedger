const request = require("supertest");
const crypto = require("crypto");
const bcrypt = require("bcrypt");

const app = require("../../src/app");
const userModel = require("../../src/models/user.model");
const accountModel = require("../../src/models/account.model");
const ledgerModel = require("../../src/models/ledger.model");

describe("Account reconciliation", () => {
    let user;
    let tokenCookie;

    beforeEach(async () => {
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
        await accountModel.deleteMany({ userId: user._id });
        await userModel.deleteOne({ _id: user._id });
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

    test("reconcillation of non-zero balance",async ()=>{
        
    })
});