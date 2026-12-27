const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
const Car = require("../models/carModel");
const Booking = require("../models/bookingModel");
const {
  uploadCars,
  resizeCar,
  uploadUserphoto,
  resizeUserphoto,
} = require("../middelware/uploadMiddelware");

function getTokenUser(req) {
  try {
    const token = req.cookies?.jwt;
    if (!token) return null;
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}
async function loadCurrentUser(req) {
  const payload = getTokenUser(req);
  return payload ? User.findById(payload.id) : null;
}
function requireLogin(req, res, next) {
  if (!res.locals.currentUser) return res.redirect("/login");
  next();
}
function requireAdmin(req, res, next) {
  if (!res.locals.currentUser) return res.redirect("/login");
  if (res.locals.currentUser.role !== "admin") {
    return res.status(403).render("error", {
      title: "Access denied",
      message: "You do not have permission to access the admin dashboard.",
    });
  }
  next();
}

router.use(async (req, res, next) => {
  res.locals.currentUser = await loadCurrentUser(req);
  res.locals.year = new Date().getFullYear();
  res.locals.page = "";
  next();
});

router.get("/", async (req, res, next) => {
  try {
    const cars = await Car.find({ status: "available" })
      .sort("-createdAt")
      .limit(6);
    res.render("home", {
      title: "Find your perfect drive",
      cars,
      page: "home",
    });
  } catch (e) {
    next(e);
  }
});
router.get("/cars", async (req, res, next) => {
  try {
    const filter = { status: "available" };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) {
      const search = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { brand: new RegExp(search, "i") },
        { model: new RegExp(search, "i") },
      ];
    }
    const cars = await Car.find(filter).sort("-createdAt");
    res.render("cars", {
      title: "Explore cars",
      cars,
      query: req.query,
      page: "cars",
    });
  } catch (e) {
    next(e);
  }
});
router.get("/cars/:id", async (req, res, next) => {
  try {
    const car = await Car.findById(req.params.id);
    if (!car)
      return res.status(404).render("error", {
        title: "Car not found",
        message: "This car is no longer available.",
      });
    res.render("car-detail", { title: `${car.brand} ${car.model}`, car });
  } catch (e) {
    next(e);
  }
});
router.get("/login", (req, res) =>
  res.render("login", { title: "Welcome back" }),
);
router.get("/signup", (req, res) =>
  res.render("signup", { title: "Create account" }),
);
router.post("/login", async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email }).select(
      "+password",
    );
    if (
      !user ||
      !(await user.correctPassword(req.body.password, user.password))
    ) {
      return res.status(401).render("login", {
        title: "Welcome back",
        error: "Incorrect email or password.",
      });
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });
    res.cookie("jwt", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return res.redirect(user.role === "admin" ? "/admin" : "/");
  } catch (e) {
    next(e);
  }
});
router.post("/signup", async (req, res, next) => {
  try {
    // Public sign-up must never accept a role from the request body.
    const user = await User.create({
      name: req.body.name,
      email: req.body.email,
      password: req.body.password,
      confirmPassword: req.body.confirmPassword,
      phone: req.body.phone,
      role: "customer",
    });
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });
    res.cookie("jwt", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.redirect("/");
  } catch (e) {
    res
      .status(400)
      .render("signup", { title: "Create account", error: e.message });
  }
});

router.get("/profile", requireLogin, (req, res) => {
  res.render("profile", {
    title: "My profile",
    page: "profile",
    updated: req.query.updated === "1",
  });
});
router.post(
  "/profile",
  requireLogin,
  (req, res, next) => {
    req.user = res.locals.currentUser;
    next();
  },
  uploadUserphoto,
  resizeUserphoto,
  async (req, res, next) => {
    try {
      const allowed = {
        name: String(req.body.name || "").trim(),
        email: String(req.body.email || "")
          .trim()
          .toLowerCase(),
        phone: String(req.body.phone || "").trim(),
      };
      if (!allowed.name || !allowed.email || !allowed.phone) {
        return res.status(400).render("profile", {
          title: "My profile",
          page: "profile",
          updated: false,
          error: "Name, email, and phone number are required.",
        });
      }
      if (req.file) allowed.photo = req.file.filename;
      await User.findByIdAndUpdate(res.locals.currentUser._id, allowed, {
        new: true,
        runValidators: true,
      });
      return res.redirect("/profile?updated=1");
    } catch (e) {
      return res.status(400).render("profile", {
        title: "My profile",
        page: "profile",
        updated: false,
        error:
          e.code === 11000
            ? "This email address is already in use."
            : e.message,
      });
    }
  },
);

router.get("/logout", (req, res) => {
  res.clearCookie("jwt");
  res.redirect("/");
});

router.get("/payment-success", async (req, res) => {
  if (!res.locals.currentUser) return res.redirect("/login");
  res.render("payment-success", {
    title: "Payment confirmation",
    sessionId: req.query.session_id || "",
  });
});
router.get("/payment-cancel", (req, res) =>
  res.render("payment-cancel", { title: "Payment cancelled" }),
);

router.get("/my-bookings", requireLogin, async (req, res, next) => {
  try {
    const bookings = await Booking.find({
      user: res.locals.currentUser._id,
    }).sort("-createdAt");
    res.render("bookings", { title: "My bookings", bookings });
  } catch (e) {
    next(e);
  }
});
router.post("/bookings", requireLogin, async (req, res, next) => {
  try {
    const { car: carId, startDate, endDate } = req.body;
    const start = new Date(startDate),
      end = new Date(endDate);
    if (
      !carId ||
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start >= end
    )
      throw new Error("Please choose a valid rental date range.");
    const car = await Car.findById(carId);
    if (!car || car.status !== "available")
      throw new Error("This car is currently unavailable.");
    const conflict = await Booking.findOne({
      car: carId,
      status: { $nin: ["cancelled", "completed"] },
      startDate: { $lt: end },
      endDate: { $gt: start },
    });
    if (conflict)
      throw new Error("This car is already booked for those dates.");
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    await Booking.create({
      user: res.locals.currentUser._id,
      car: car._id,
      startDate: start,
      endDate: end,
      days,
      pricePerDay: car.pricePerDay,
      totalPrice: days * car.pricePerDay,
    });
    res.redirect("/my-bookings");
  } catch (e) {
    const car = await Car.findById(req.body.car).catch(() => null);
    if (car)
      return res.status(400).render("car-detail", {
        title: `${car.brand} ${car.model}`,
        car,
        error: e.message,
      });
    next(e);
  }
});
router.post("/bookings/:id/cancel", requireLogin, async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      user: res.locals.currentUser._id,
    });
    if (!booking) return res.status(404).redirect("/my-bookings");
    if (!["pending", "confirmed"].includes(booking.status))
      return res.redirect("/my-bookings");
    booking.status = "cancelled";
    await booking.save();
    res.redirect("/my-bookings");
  } catch (e) {
    next(e);
  }
});

// Admin dashboard and fleet management.
router.get("/admin", requireAdmin, async (req, res, next) => {
  try {
    const [cars, bookings, customers, pendingBookings] = await Promise.all([
      Car.find().sort("-createdAt"),
      Booking.find().sort("-createdAt").limit(30),
      User.countDocuments({ role: "customer" }),
      Booking.countDocuments({ status: "pending" }),
    ]);
    res.render("admin/dashboard", {
      title: "Admin dashboard",
      cars,
      bookings,
      customers,
      pendingBookings,
      page: "admin",
    });
  } catch (e) {
    next(e);
  }
});
router.get("/admin/cars/new", requireAdmin, (req, res) =>
  res.render("admin/car-form", {
    title: "Add a car",
    formTitle: "Add a new car",
    action: "/admin/cars",
    car: {},
  }),
);
router.post(
  "/admin/cars",
  requireAdmin,
  uploadCars,
  resizeCar,
  async (req, res, next) => {
    try {
      const payload = { ...req.body, images: req.body.images || [] };
      await Car.create(payload);
      res.redirect("/admin");
    } catch (e) {
      res.status(400).render("admin/car-form", {
        title: "Add a car",
        formTitle: "Add a new car",
        action: "/admin/cars",
        car: req.body,
        error: e.message,
      });
    }
  },
);
router.get("/admin/cars/:id/edit", requireAdmin, async (req, res, next) => {
  try {
    const car = await Car.findById(req.params.id);
    if (!car)
      return res.status(404).render("error", {
        title: "Car not found",
        message: "This car does not exist.",
      });
    res.render("admin/car-form", {
      title: "Edit car",
      formTitle: "Edit car details",
      action: `/admin/cars/${car._id}/edit`,
      car,
    });
  } catch (e) {
    next(e);
  }
});
router.post(
  "/admin/cars/:id/edit",
  requireAdmin,
  uploadCars,
  resizeCar,
  async (req, res, next) => {
    try {
      const car = await Car.findById(req.params.id);
      if (!car)
        return res.status(404).render("error", {
          title: "Car not found",
          message: "This car does not exist.",
        });
      const payload = { ...req.body };
      const newImages = req.body.images || [];

      if (newImages.length > 0) {
        payload.images = [...newImages, ...(car.images || [])];
      }

      await Car.findByIdAndUpdate(car._id, payload, {
        runValidators: true,
      });
      res.redirect("/admin");
    } catch (e) {
      next(e);
    }
  },
);
router.post("/admin/cars/:id/delete", requireAdmin, async (req, res, next) => {
  try {
    await Car.findByIdAndDelete(req.params.id);
    res.redirect("/admin");
  } catch (e) {
    next(e);
  }
});
router.post(
  "/admin/bookings/:id/status",
  requireAdmin,
  async (req, res, next) => {
    try {
      const allowed = [
        "pending",
        "confirmed",
        "active",
        "completed",
        "cancelled",
      ];
      if (!allowed.includes(req.body.status))
        return res.status(400).redirect("/admin");
      await Booking.findByIdAndUpdate(
        req.params.id,
        { status: req.body.status },
        { runValidators: true },
      );
      res.redirect("/admin");
    } catch (e) {
      next(e);
    }
  },
);

module.exports = router;
