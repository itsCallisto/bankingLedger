const express = require("express");
const authController = require("../controllers/auth.controller")
const authMiddleware = require("../middlewares/auth.middleware")
const router = express.Router();

router.post("/register",authController.reguser);
router.post("/login",authMiddleware.authUser,authController.loginuser);

module.exports = router;