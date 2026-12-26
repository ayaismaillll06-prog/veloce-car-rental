const factory = require("./handelerFactory");
const User = require("../models/userModel");
const catchAsync=require('../utils/catchAsync')
const AppError = require("../utils/appError");
const createUser = factory.createOne(User);
const deleteUser = factory.deleteOne(User);
const updateUser = factory.updateOne(User);
const getUser = factory.getOne(User);
const getAllUsers = factory.getAll(User);
const filterObj = (obj, ...allowedFildes) => {
  const newObj = {};
  Object.keys(obj).forEach((el) => {
    if (allowedFildes.includes(el)) newObj[el] = obj[el];
  });
  return newObj;
};
const updateMe = catchAsync(async (req, res, next) => {
  if (req.body.password || req.body.confirmPassword) {
    return next(new AppError("This route not for password updates ", 400));
  }
  const filterBody = filterObj(req.body, "name", "email", "phone");
  if (req.file) filterBody.photo = req.file.filename;
  const updatedUser = await User.findByIdAndUpdate(req.user.id, filterBody, {
    new: true,
    runValidators: true,
  });
  res.status(200).json({
    status: "success",
    updatedUser,
  });
});
module.exports = {
  createUser,
  deleteUser,
  updateUser,
  getUser,
  getAllUsers,
  updateMe,
};
