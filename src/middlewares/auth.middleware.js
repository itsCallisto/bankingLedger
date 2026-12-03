const jwt = require("jsonwebtoken");


async function authUser(req, res, next) {
    try {
        const token = req.cookies.token;
        if (!token) {
            return res.status(401).json({
                message: "Authentification required"
            })
        }
        const decoded = jwt.verify(token, process.env.JWT)

        req.user = { userId: decoded.userId };
        return next();
    }
    catch (err) {
        return res.status(401).json({
            message: "Invalid or expired token"
        })
    }





}
module.exports = {authUser};