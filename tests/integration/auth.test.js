const request = require("supertest");
const app = require("../../src/app");
const userModel = require("../../src/models/user.model");
const bcrypt = require("bcrypt");

describe("POST /api/auth/register", () => {
    const testEmail = "registration-test@example.com";
    beforeEach(async () => {
        await userModel.deleteOne({ email: testEmail });
    });
    test("Should register a new user successfully", async () => {


        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: testEmail,
                password: "TestPassword123"
            });
        expect(response.status).toBe(201);
        expect(response.body.user).toHaveProperty("_id");
        expect(response.body.user.name).toBe("Test User");
        expect(response.body.user.email).toBe(testEmail);
        expect(response.body.message).toBe("Registration successful");
        expect(response.body.user).not.toHaveProperty("password");
        const savedUser = await userModel.findOne({ email: testEmail });
        expect(savedUser).not.toBeNull();
        const isPasswordCorrect = await bcrypt.compare(
            "TestPassword123",
            savedUser.password
        );

        expect(isPasswordCorrect).toBe(true);
    })
    test("Should reject registration with an existing email", async () => {

        const firstResponse = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: testEmail,
                password: "TestPassword123"
            });

        expect(firstResponse.status).toBe(201);
        const secondResponse = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: testEmail,
                password: "TestPassword123"
            });
        expect(secondResponse.status).toBe(409);
        expect(secondResponse.body.message).toBe("Email Already Exists");
        const userCount = await userModel.countDocuments({ email: testEmail });

        expect(userCount).toBe(1);

    });
    afterAll(async () => {
        await userModel.deleteOne({ email: testEmail });
    });
})


describe("POST /api/auth/login", () => {
    const testEmail = "login-test@gmail.com";
    beforeEach(async () => {
        await userModel.deleteOne({ email: testEmail })
        const hashedPassword = await bcrypt.hash("TestPassword123", 10);

        await userModel.create({
            email: testEmail,
            name: "Login Test User",
            password: hashedPassword
        });
    })
    test("testing the login", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: testEmail,
                password: "TestPassword123"

            })
        const tokenCookie = response.headers["set-cookie"]
            .find(cookie => cookie.startsWith("token="));

        const savedUser = await userModel.findOne({ email: testEmail });
        expect(savedUser).not.toBeNull();
        expect(tokenCookie).toBeDefined();

        expect(tokenCookie).toContain("HttpOnly");
        expect(tokenCookie).toContain("SameSite=Strict");
        expect((response).status).toBe(201);
        expect((response).body.message).toBe("Login Successfull");
        expect(response.body.user).toHaveProperty("_id");
        expect(response.body.user).toHaveProperty("name");
        expect(response.body.user).toHaveProperty("email");
        expect(response.body.user).not.toHaveProperty("password");
        const isPasswordCorrect = await bcrypt.compare(
            "TestPassword123",
            savedUser.password
        );


        expect(isPasswordCorrect).toBe(true);

        if (!savedUser) {
            expect((response).status).toBe(400);
            expect((response).body.message).toBe("Invalid Email or Password")
        }






    })

    test("should reject login with an incorrect password", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: testEmail,
                password: "WrongPassword123"
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Invalid Email or Password");
    });
    afterAll(async () => {
        await userModel.deleteOne({ email: testEmail });
    });
})

