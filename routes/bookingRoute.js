const bookingController = require("../controllers/bookingController");
const authController = require("../controllers/authControllers");
const express = require("express");
const router = express.Router();
router.use(authController.protect);
router.get(
  "/checkout-session/:bookingId",
  bookingController.getCheckoutSession
);

router.get(
  "/verify-payment",
  bookingController.verifyPayment
);
router.get("/myBookings", bookingController.getMyBookings);
router.post("/", bookingController.createBooking);
router.patch("/:id/cancel", bookingController.cancelBooking);
router.patch(
  "/:id/confirm",
  authController.restrictTo("employee", "admin"),
  bookingController.confirmBooking,
);
router.patch(
  "/:id/pickup",
  authController.restrictTo("employee"),
  bookingController.pickupCar,
);
router.patch(
  "/:id/return",
  authController.restrictTo("employee"),
  bookingController.returnCar,
);

router.use(authController.restrictTo("admin"));
router.route("/").get(bookingController.getallBooking);
router
  .route("/:id")
  .get(bookingController.getBooking)
  .patch(bookingController.updateBooking)
  .delete(bookingController.deleteBooking);
module.exports = router;
