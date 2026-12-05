module.exports = {
    testEnvironment: "node",
    setupFiles: ["dotenv/config"],
    setupFilesAfterEnv: ["<rootDir>/tests/setup.js"],
    testMatch: ["**/tests/**/*.test.js"],
    testTimeout: 30000,
    resetModules: false
};