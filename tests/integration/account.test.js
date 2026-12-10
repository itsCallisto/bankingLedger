const request = require("supertest")
const app = require("../../src/app");
const accountModel = require("../../src/models/account.model");
const userModel = require("../../src/models/user.model")
const bcrypt = require("bcrypt")

describe("Account API", () => {
    const testEmail = "account-test@gmail.com";
    let tokenCookie;
    let hashedPassword;
    let existingUser;



    beforeEach(async () => {
        existingUser = await userModel.findOne({ email: testEmail });

        if (existingUser) {
            await accountModel.deleteMany({ userId: existingUser._id });
            await userModel.deleteOne({ _id: existingUser._id });
        }

        hashedPassword = await bcrypt.hash("TestPassword123", 10);

        await userModel.create({
            email: testEmail,
            name: "Test User",
            password: hashedPassword
        });

        const loginResponse = await request(app)
            .post("/api/auth/login")
            .send({
                email: testEmail,
                password: "TestPassword123"
            });

        expect(loginResponse.status).toBe(201);

        tokenCookie = loginResponse.headers["set-cookie"]
            .find(cookie => cookie.startsWith("token="))
            .split(";")[0];
    });






    test("creates an account", async () => {
        const response = await request(app)
            .post("/api/account/createaccount")
            .set("Cookie", tokenCookie);

        expect(response.status).toBe(201);
        expect(response.body.message).toBe("account creation is succesfull");
        expect(response.body.account).toHaveProperty("accountNumber");
        expect(response.body.account).toHaveProperty("balancePaise", 0);
        expect(response.body.account).toHaveProperty("currency", "INR");
        expect(response.body.account).toHaveProperty("status", "ACTIVE");

        const savedAccount = await accountModel.findOne({
            accountNumber: response.body.account.accountNumber
        });

        expect(savedAccount).not.toBeNull();
    });


    test("gets all accounts for the authenticated user", async () => {
        const createdResponse = await request(app)
            .post("/api/account/createaccount")
            .set("Cookie", tokenCookie);

        const accountNumber = createdResponse.body.account.accountNumber;

        const response = await request(app)
            .get("/api/account/getAllaccount")
            .set("Cookie", tokenCookie);

        expect(response.status).toBe(200);
        expect(response.body.account).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    accountNumber
                })
            ])
        );
    });
    test("checking balance", async () => {
        const createdResponse = await request(app)
            .post("/api/account/createaccount")
            .set("Cookie", tokenCookie);

        const accountNumber = createdResponse.body.account.accountNumber;
        const response = await request(app)
            .get(`/api/account/${accountNumber}/balance`)
            .set("Cookie", tokenCookie)
        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Balance fetched successfully");
        expect(response.body.balance).toEqual({
            accountNumber,
            balancePaise: 0,
            currency: "INR"

        })
       

    })
     afterAll(async () => {
            await accountModel.deleteMany({ userId: existingUser._id })
            await userModel.deleteOne({ email: testEmail });
        });



 });
