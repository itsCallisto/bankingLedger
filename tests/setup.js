const mongoose = require("mongoose");
const connectDB = require("../src/config/db");

beforeAll(async () => {
    const uri = await process.env.MONGO_URI_TEST;

    if (!uri) {
        throw new Error("MONGO_URI_TEST is missing");
    }

    const databaseName = new URL(uri).pathname.replace("/", "");

    if (!databaseName.endsWith("_test")) {
        throw new Error(
            `Unsafe test database: ${databaseName}`
        );
    }

    await connectDB(uri);
});

afterAll(async () => {
    await mongoose.disconnect();
});