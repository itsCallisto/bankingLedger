const userModel = require("../models/user.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken")
const AppError = require("../utils/appError");
const { reguser } = require("../controllers/auth.controller");
async function registerUser(userData) {

    const { name, email, password } = userData;
    const isEmailAlreadyExists = await userModel.findOne({ email });
    if (isEmailAlreadyExists) {
        throw new AppError("Email Already Exists", 409)
    }
    const hash = await bcrypt.hash(password, 10);


    const user = await userModel.create({
        name: name,
        email: email,
        password: hash
    })
    const token = jwt.sign(
        { userId: user._id },
        process.env.JWT,
        { expiresIn: "15m" }
    );



    return {
        user: {
            _id: user._id,
            name: user.name,
            email: user.email
        },
        token

    };

}


async function loginUser(userData) {
    const { email, password } = userData;
    const user = await userModel.findOne({ email });
    if (!user) {
        throw new AppError("Invalid Email or Password", 400)
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        throw new AppError("Invalid Email or Password", 400)
    }
    const token = jwt.sign({
        userId: user._id
    }, process.env.JWT,
        { expiresIn: "15m" }
    );

    return {
        user: {
            _id: user._id,
            name: user.name,
            email: user.email
        },
        token
    }
}

module.exports = { loginUser, registerUser }