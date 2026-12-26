const factory = require("../controllers/handelerFactory");
const Car = require("../models/carModel");
const Booking = require("../models/bookingModel");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const createCar = factory.createOne(Car);
const updateCar = factory.updateOne(Car);
const deleteCar = factory.deleteOne(Car);
const getCar = factory.getOne(Car);
const getAllCars = factory.getAll(Car);
const getAvailableCars = catchAsync(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  if (!startDate || !endDate) {
    return next(new AppError("Please provide startDate and endDate", 400));
  }
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return next(new AppError("Please provide valid dates", 400));
  }
  if (start > end) {
    return next(new AppError("End date must be after start date", 400));
  }
  const bookedCarId = await Booking.distinct("car", {
    status: { $nin: ["cancelled", "completed"] },
    startDate: { $lt: end },
    endDate: { $gt: start },
  });
  const cars = await Car.find({
    status: "available",
    _id: { $nin: bookedCarId },
  });

  res.status(200).json({
    status: "success",
    results: cars.length,
    data: {
      cars,
    },
  });
});
module.exports = {
  createCar,
  updateCar,
  deleteCar,
  getCar,
  getAllCars,
  getAvailableCars,
};
