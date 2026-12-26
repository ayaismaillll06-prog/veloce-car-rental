const jwt = require("jsonwebtoken");
const crypto = require('crypto');
const catchAsync = require("../utils/catchAsync");
const appError = require("../utils/appError");
const User = require("../models/userModel");
const Email = require("../utils/email");
const { promisify } = require("node:util");
const { sign } = require("node:crypto");
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};
const createSendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  const cookieOptions = {
    expires: new Date(
      Date.now() + process.env.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000,
    ),
    httpOnly: true,
  };
  res.cookie("jwt", token, cookieOptions);
  user.password = undefined;
  res.status(statusCode).json({
    status: "success",
    token: token,
    data: {
      user,
    },
  });
};
const signUp = catchAsync(async (req, res, next) => {
  const newUser = await User.create({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    confirmPassword: req.body.confirmPassword,
    phone: req.body.phone,
    role: "customer",
  });
  createSendToken(newUser, 201, res);
});
const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return new appError("please enter password and email",  401);
  }
  const user = await User.findOne({email}).select("+password");
  if (!user || !(await user.correctPassword(req.body.password, user.password))) {
    return next(new appError("invalid email or password", 401));
  }
  createSendToken(user, 200, res);
});
const protect = catchAsync(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies && req.cookies.jwt) {
    token = req.cookies.jwt;
  }

  if (!token) {
    return next(
      new appError(
        "You are not logged in. Please log in to get access.",
        401
      )
    );
  }

  const decoded = await promisify(jwt.verify)(
    token,
    process.env.JWT_SECRET
  );

  const currentUser = await User.findById(decoded.id);

  if (!currentUser) {
    return next(
      new AppError("The user belonging to this token does not exist.", 401)
    );
  }

  if (currentUser.changedPasswordAfter(decoded.iat)) {
    return next(
      new AppError("You changed your password. Please log in again.", 401)
    );
  }

  req.user = currentUser;
  next();
});
const logout = (req, res) => {
  res.clearCookie("jwt", {
    httpOnly: true,
  });

  res.status(200).json({
    status: "success",
  });
};
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new appError("You do not have permission", 403));
    }

    next();
  };
};
const forgetPassword = catchAsync(async (req, res, next) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) {
    return next(new AppError("There is no user with that email address.", 404));
  }
 const resetToken= user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });
  try {
const resetUrl = `${req.protocol}://${req.get("host")}/api/v1/auth/resetPassword/${resetToken}`;
    await new Email(user, resetUrl).sendPasswordReset();
    res.status(200).json({
      status: "sucess",
      message: "Token sent to email.",
    });
  } catch (err) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });
      console.error("EMAIL ERROR:", err);
    return next(
      new appError(
        "There was an error sending the email. Please try again.",
        500,
      ),
    );
  }
});
const resetPassword = catchAsync(async (req, res, next) => {
  const hashedToken = crypto
    .createHash("sha256")
    .update(req.params.token)
    .digest("hex");
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });
  if (!user) {
    return next(new AppError("Token is invalid or has expired.", 400));
  }

  ((user.password = req.body.password),
    (user.confirmPassword = req.body.confirmPassword),
    (user.passwordResetToken = undefined),
    (user.passwordResetExpires = undefined),
    await user.save());
  createSendToken(user, 200, res);
});
const updatePassword = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user._id).select("+password");
  if (
    !user ||
    !(await user.correctPassword (req.body.currentPassword, user.password))
  ) {
    return next(new appError("Your current password is wrong", 401));
  }
  ((user.password = req.body.password),
    (user.confirmPassword = req.body.confirmPassword));
  await user.save();
  createSendToken(user, 200, res);
});
module.exports = {
  signUp,
  login,
  protect,
  logout,
  restrictTo,
  forgetPassword,
  resetPassword,
  updatePassword,
};
