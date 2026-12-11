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
        const oldUSer = await userModel.findOne({ email: testEmail });

        if (oldUSer) {
            await accountModel.deleteMany({ userId: existingUser._id });
            await userModel.deleteOne({ _id: existingUser._id });
        }

        hashedPassword = await bcrypt.hash("TestPassword123", 10);

        existingUser = await userModel.create({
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
    test("rejects unauthenticated account access", async () => {
        const response = await request(app)
            .get("/api/account/getAllaccount");

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Authentification required");
    });
    test("rejects unauthenticated creation of account access", async () => {
        const response = await request(app)
            .post("/api/account/createaccount");

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Authentification required");
    });
    // test("rejects unauthenticated account access", async () => {
    //     const response = await request(app)
    //         .get(`/api/account/${accountNumber}`);

    //     expect(response.status).toBe(401);
    //     expect(response.body.message).toBe("Authentification required");
    // });
    // test("rejects unauthenticated account access", async () => {
    //     const response = await request(app)
    //         .get(`/api/account/${accountNumber}/balance`);

    //     expect(response.status).toBe(401);
    //     expect(response.body.message).toBe("Authentification required");
    // });

    test("returns 404 for a nonexistent account", async () => {
        const response = await request(app)
            .get("/api/account/999999999999/balance")
            .set("Cookie", tokenCookie);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Account not found");
    });
    test("prevents a user from accessing another user's account", async () => {
        const accountResponse = await request(app)
            .post("/api/account/createaccount")
            .set("Cookie", tokenCookie);

        const accountNumber = accountResponse.body.account.accountNumber;

        const secondEmail = "account-other-user@gmail.com";
        const secondPassword = "OtherPassword123";
        const hashedPassword = await bcrypt.hash(secondPassword, 10);

        await userModel.deleteOne({ email: secondEmail });

        const secondUser = await userModel.create({
            email: secondEmail,
            name: "Other User",
            password: hashedPassword
        });

        const loginResponse = await request(app)
            .post("/api/auth/login")
            .send({
                email: secondEmail,
                password: secondPassword
            });

        const secondTokenCookie = loginResponse.headers["set-cookie"]
            .find(cookie => cookie.startsWith("token="))
            .split(";")[0];

        const response = await request(app)
            .get(`/api/account/${accountNumber}/balance`)
            .set("Cookie", secondTokenCookie);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Account not found");

        await accountModel.deleteMany({ userId: secondUser._id });
        await userModel.deleteOne({ _id: secondUser._id });
    });
    test("gets a single account for the authenticated user", async () => {
        const createdResponse = await request(app)
            .post("/api/account/createaccount")
            .set("Cookie", tokenCookie);

        expect(createdResponse.status).toBe(201);

        const accountNumber = createdResponse.body.account.accountNumber;

        const response = await request(app)
            .get(`/api/account/${accountNumber}`)
            .set("Cookie", tokenCookie);

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Account fetched successfully");
        expect(response.body.accountResponse).toEqual(
            expect.objectContaining({
                accountNumber,
                balancePaise: 0,
                currency: "INR",
                status: "ACTIVE"
            })
        );
    });
    test("rejects unauthenticated single-account access", async () => {
        const response = await request(app)
            .get("/api/account/999999999999");

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Authentification required");
    });
    test("rejects an invalid authentication token", async () => {
    const response = await request(app)
        .get("/api/account/getAllaccount")
        .set("Cookie", "token=invalid-token");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid or expired token");
});

    test("rejects unauthenticated balance access", async () => {
        const response = await request(app)
            .get("/api/account/999999999999/balance");

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Authentification required");
    });
    test("returns multiple accounts for the authenticated user", async () => {
        const firstResponse = await request(app)
            .post("/api/account/createaccount")
            .set("Cookie", tokenCookie);

        const secondResponse = await request(app)
            .post("/api/account/createaccount")
            .set("Cookie", tokenCookie);

        expect(firstResponse.status).toBe(201);
        expect(secondResponse.status).toBe(201);

        const firstAccountNumber =
            firstResponse.body.account.accountNumber;

        const secondAccountNumber =
            secondResponse.body.account.accountNumber;

        const response = await request(app)
            .get("/api/account/getAllaccount")
            .set("Cookie", tokenCookie);

        expect(response.status).toBe(200);
        expect(response.body.account).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    accountNumber: firstAccountNumber
                }),
                expect.objectContaining({
                    accountNumber: secondAccountNumber
                })
            ])
        );
    });
    afterAll(async () => {
        const testUser = await userModel.findOne({
            email: testEmail
        });

        if (testUser) {
            await accountModel.deleteMany({
                userId: testUser._id
            });

            await userModel.deleteOne({
                _id: testUser._id
            });
        }
    });



});
