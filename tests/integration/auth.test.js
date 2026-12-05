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

