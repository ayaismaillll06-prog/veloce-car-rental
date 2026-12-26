const express = require("express");
const app = express();
const cookieParser = require("cookie-parser");
const authRouter = require("./routes/authRoute");
const userRouter = require("./routes/userRoute");
const carRoute = require("./routes/carRoute");
const BookingRoute = require("./routes/bookingRoute");
const AppError = require("./utils/appError");
const ErrorController = require("./controllers/errorController");
const viewRoutes = require("./routes/viewRoutes");

app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(require("path").join(__dirname, "public")));
app.set("view engine", "pug");
app.set("views", require("path").join(__dirname, "views"));
app.use("/", viewRoutes);
app.use(express.json());
app.use("/api/v1/users", userRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/cars", carRoute);
app.use("/api/v1/bookings", BookingRoute);
app.all("/{*splat}", (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});
app.use(ErrorController);
module.exports = app;
