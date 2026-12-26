const AppError = require("../utils/appError");
const handelCastErrorDB = (err) => {
  const message = `Invalid ${err.path}:${err.value}`;
  return new AppError(message, 400);
};
const handelDupliateFieldDB = (err) => {
  message = "Dupliace fileld.Please try another one";
  return new AppError(message, 400);
};
const handelVlidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map((el) => el.message);
  const message = `invalid input data ${errors.join(". ")}`;
  return new AppError(message, 400);
};
const InvalidJWTError = () => {
  const message = `invalid Token. Please login again`;
  return new AppError(message, 400);
};
const handelJWTExpiredError = () => {
  const message = `Your Token Expired.Please login again`;
  return new AppError(message, 400);
};
const handelMulterError = (err) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return new AppError("File too large .Please uploade a smaller image", 400);
  }
  if (err.code === "LIMIT_FILE_FILE") {
    return new AppError("Too many files or unexpected file name", 400);
  }
  return new AppError("Error while uploading files.", 400);
};
const handelInvalidJson = () => {
  return new AppError(
    "Invalid JSON format. Please check your request body.",
    400,
  );
};
const sendErrorDev = (err, req, res) => {
  return res.status(err.statusCode || 500).json({
    status: err.status,
    error: err,
    message: err.message,
    stack: err.stack,
  });
};
const sendErrorProd = (err, req, res) => {
  if (err.isOperational) {
    return res.status(err.statusCode || 500).json({
      status: err.status,
      messgae: err.message,
    });
  }
  console.log("error:", err);
  res.status(500).json({
    status: "fail",
    message: "Something went wrong",
  });
};
module.exports = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || error;
  if (process.env.NODE_ENV === "development") {
    return sendErrorDev(err, req, res);
  }
  if (process.env.NODE_ENV === "production") {
    let error = err;
    if (error.name === "CastError") {
      error = handelCastErrorDB(error);
    }
    if (error.name === 11000) {
      error = handelDupliateFieldDB(error);
    }
    if (error.name === "ValidationError") {
      error = handelVlidationErrorDB(error);
    }
    if (error.name === "JsonWebTokenError") {
      error = InvalidJWTError();
    }
    if (error.name === "TokenExpiredError") {
      error = handelJWTExpiredError();
    }
    if (error.name === "MulterError") {
      error = handelMulterError(error);
    }
    if (
      error instanceof SyntaxError &&
      error.status === 400 &&
      "body" in error
    ) {
      error = handelInvalidJson();
    }
    return sendErrorProd(error, req, res);
  }
  return res.status(500).json({
    status: "error",
    message: "Something went wrong",
  });
};
