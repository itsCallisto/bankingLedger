function errorHandler(err, req, res, next) {
    const statusCode = err.statusCode || 500;

    if (statusCode >= 500) {
        console.error(err);
    }

    return res.status(statusCode).json({
        status: err.status || "error",
        message: statusCode >= 500
            ? "Internal Server Error"
            : err.message
    });
}

module.exports = errorHandler;