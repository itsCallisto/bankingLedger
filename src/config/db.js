const mongoose = require("mongoose");

async function connectDB(uri = process.env.MONGO_URI) {
    if (!uri) {
        throw new Error("MongoDB connection URI is missing");
    }

    await mongoose.connect(uri);
    console.log("Connected to MongoDB");
}

module.exports = connectDB;