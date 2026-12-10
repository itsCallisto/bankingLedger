const authService = require("../services/auth.service")


async function reguser(req, res, next) {
    try {
        const { user,token} = await authService.registerUser(req.body);
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict"
        })
        return res.status(201).json({
            message: "Registration successful",
            user
        })
    }
    catch (err) {
        next(err)


    }
}

async function loginuser(req, res, next) {
    try {
        const { user, token } = await authService.loginUser(req.body);
         res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict"
        })

        return res.status(201).json({
            message: "Login Successfull",
            user
        })
    }
    catch (err) {
        next(err)
    }

}

module.exports = { reguser,loginuser }