const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const factory = require("../controllers/handelerFactory");
const Booking = require("../models/bookingModel");
const Car = require("../models/carModel");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const getCheckoutSession = catchAsync(async (req, res, next) => {
  const booking = await Booking.findOne({
    _id: req.params.bookingId,
    user: req.user.id,
  });
  if (!booking) {
    return next(new AppError("Booking not found", 404));
  }
  if (booking.status !== "pending") {
    return next(new AppError("Booking is not pending", 404));
  }
  if (booking.paymentStatus !== "unpaid") {
    return next(new AppError("Booking already paid", 400));
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    allowed_payment_method_types: ['card'],

    success_url: `${req.protocol}://${req.get("host")}/payment-success/?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${req.protocol}://${req.get("host")}/payment-cancel`,
    customer_email: req.user.email,
    client_reference_id: booking._id.toString(),
    metadata: {
      bookingId: booking._id.toString(),
      userId: req.user.id.toString(),
    },

    line_items: [
      {
        price_data: {
          currency: process.env.STRIPE_CURRENCY || "egp",

          unit_amount: Math.round(booking.totalPrice * 100),

          product_data: {
            name: `${booking.car.brand} ${booking.car.model} Rental`,
            description: `Car rental from ${booking.startDate.toDateString()} to ${booking.endDate.toDateString()}`,
          },
        },
        quantity: 1,
      },
    ],
  });
  booking.stripeSessionId = session.id;
  await booking.save();
  res.status(200).json({
    status: "success",
    session,
  });
});
const verifyPayment = catchAsync(async (req, res, next) => {
  const { session_id } = req.query;
  if (!session_id) {
    return next(new AppError("Please provide session_id", 400));
  }
  const session = await stripe.checkout.sessions.retrieve(session_id);
  if (session.payment_status !== "paid") {
    return next(new AppError("Payment has not been completed", 400));
  }
  const booking = await Booking.findOne({
    _id: session.metadata.bookingId,
    user: req.user.id,
    stripeSessionId: session.id,
    paymentStatus: "unpaid",
  });

  if (!booking) {
    return next(new AppError("Booking not found or already paid", 404));
  }
  if (
    session.amount_total !== Math.round(booking.totalPrice * 100) ||
    session.currency !== (process.env.STRIPE_CURRENCY || "egp").toLowerCase()
  ) {
    return next(new AppError("Payment amount mismatch", 400));
  }
  booking.paymentStatus = "paid";
  await booking.save();
  res.status(200).json({
    status: "success",
    message: "Payment verified successfully",
    data: {
      booking,
    },
  });
});
const createBooking = catchAsync(async (req, res, next) => {
  const { car: carId, startDate, endDate } = req.body;
  if (!carId || !startDate || !endDate) {
    return next(new AppError("Please provide car, startDate and endDate", 400));
  }
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return next(new AppError("Invalid date format", 400));
  }
  if (start >= end) {
    return next(new AppError("end date must be greater than start", 400));
  }
  const car = await Car.findById(carId);
  if (!car) {
    return next(new AppError("Car not found", 404));
  }
  if (car.status !== "available") {
    return next(new AppError("Car not available", 404));
  }
  const conflictingBooking = await Booking.findOne({
    car: carId,
    status: { $nin: ["cancelled", "completed"] },
    startDate: { $lt: end },
    endDate: { $gt: start },
  });
  if (conflictingBooking) {
    return next(
      new AppError("This car is already booked for these dates", 409),
    );
  }
  const millisecondsPerDay = 1000 * 60 * 60 * 24;
  const days = Math.ceil((end - start) / millisecondsPerDay);
  const pricePerDay = car.pricePerDay;
  const totalPrice = days * pricePerDay;
  const booking = await Booking.create({
    user: req.user._id,
    car: car._id,
    startDate: start,
    endDate: end,
    days,
    pricePerDay,
    totalPrice,
    status: "pending",
    paymentStatus: "unpaid",
  });
  await booking.populate([
    { path: "user", select: "name phone" },
    { path: "car", select: "brand model licensePlate" },
  ]);

  res.status(201).json({
    status: "success",
    data: {
      booking,
    },
  });
});
const getMyBookings = catchAsync(async (req, res, next) => {
  const bookings = await Booking.find({ user: req.user._id });
  res.status(200).json({
    status: "success",
    results: bookings.length,
    data: { bookings },
  });
});
const cancelBooking = catchAsync(async (req, res, next) => {
  const booking = await Booking.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!booking) {
    return next(new AppError("Booking not found", 404));
  }

  if (!["pending", "confirmed"].includes(booking.status)) {
    return next(
      new AppError("You cannot cancel this booking at this stage", 400),
    );
  }

  booking.status = "cancelled";
  await booking.save();

  res.status(200).json({
    status: "success",
    data: { booking },
  });
});

const confirmBooking = catchAsync(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return next(new AppError("Booking not found", 404));
  }
  if (booking.status !== "pending") {
    return next(
      new AppError("only panding bookings can only be confirmed", 404),
    );
  }
  booking.status = "confirmed";
  await booking.save();
  res.status(200).json({
    status: "success",
    data: { booking },
  });
});
const pickupCar = catchAsync(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return next(new AppError("Booking not found", 404));
  }
  if (booking.status !== "confirmed") {
    return next(
      new AppError("only confirmed bookings can only be activated", 404),
    );
  }
  booking.status = "active";
  await booking.save();
  res.status(200).json({
    status: "success",
    data: { booking },
  });
});
const returnCar = catchAsync(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return next(new AppError("Booking not found", 404));
  }
  if (booking.status !== "active") {
    return next(
      new AppError("only active bookings can only be completed", 404),
    );
  }
  booking.status = "completed";
  await booking.save();
  res.status(200).json({
    status: "success",
    data: { booking },
  });
});
const getBooking = factory.getOne(Booking);
const getallBooking = factory.getAll(Booking);
const deleteBooking = factory.deleteOne(Booking);
const updateBooking = factory.updateOne(Booking);
//const createBooking=factory.createOne(Booking)
module.exports = {
  getBooking,
  getallBooking,
  deleteBooking,
  updateBooking,
  createBooking,
  getMyBookings,
  cancelBooking,
  confirmBooking,
  pickupCar,
  returnCar,
  verifyPayment,
  getCheckoutSession,
};
