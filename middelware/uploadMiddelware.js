const multer = require("multer");
const sharp = require("sharp");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const fs = require("fs");
const path = require("path");
const User = require("../models/userModel");
const multerStorage = multer.memoryStorage();
const multerFileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new AppError("Please upload only images", 400), false);
  }
};
const upload = multer({
  storage: multerStorage,
  fileFilter: multerFileFilter,
});
const uploadUserphoto = upload.single("photo");
const resizeUserphoto = catchAsync(async (req, res, next) => {
  if (!req.file) return next();
  const userId = req.user?.id || req.user?._id || res.locals.currentUser?._id;
  if (!userId) return next(new AppError('Please log in before uploading a profile photo.', 401));
  req.file.filename = `user.${userId}.${Date.now()}.jpeg`;
  const uploadPath = path.join(__dirname, "../public/img/users");
  await fs.promises.mkdir(uploadPath, { recursive: true });
  await sharp(req.file.buffer)
    .resize(500, 500, { fit: "cover" })
    .jpeg({ quality: 90 })
    .toFile(path.join(uploadPath, req.file.filename));
  next();
});
const uploadCars = upload.array("images", 5);
const resizeCar = catchAsync(async (req, res, next) => {
  if (!req.files || req.files.length === 0) return next();
  const uploadPath = path.join(__dirname, "../public/img/cars");
  await fs.promises.mkdir(uploadPath, { recursive: true });
  const timestamp = Date.now();
  await Promise.all(
    req.files.map(async (file, index) => {
      file.filename = `car-${timestamp}-${index + 1}.jpeg`;
      await sharp(file.buffer)
        .resize(1200, 800, { fit: "cover" })
        .jpeg({ quality: 90 })
        .toFile(path.join(uploadPath, file.filename));
    }),
  );
  req.body.images = req.files.map((file) => file.filename);
  next();
});
module.exports = {
  uploadUserphoto,
  uploadCars,
  resizeCar,
  resizeUserphoto,
};
