const express = require("express");
const cookieParser = require("cookie-parser")
const authRouter = require("./routes/auth.route")
const accountRouter = require("../src/routes/account.route")
const transactionRouter = require("../src/routes/transaction.route")
const reconsilationRouter = require("../src/routes/reconsilation.route")
const errorHandler = require("./middlewares/error.middleware");
const app = express();

app.use(express.json());
app.use(cookieParser())
app.use("/api/auth",authRouter)
app.use("/api/account",accountRouter)
app.use("/api/transaction",transactionRouter)
app.use("/api/reconciliation",reconsilationRouter)
app.use(errorHandler);


module.exports = app;