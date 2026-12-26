const carController = require("../controllers/carController");
const authController = require("../controllers/authControllers");
const { uploadCars, resizeCar } = require("../middelware/uploadMiddelware");
const express = require("express");
const Car = require("../models/carModel");
const router = express.Router();
router.use(authController.protect);
router.get("/availability", carController.getAvailableCars);
router
  .route("/")
  .get(carController.getAllCars)
  .post(
    authController.restrictTo("admin"),
    uploadCars,
    resizeCar,
    carController.createCar,
  );

router
  .route("/:id")
  .get(carController.getCar)
  .delete(authController.restrictTo("admin"), carController.deleteCar)
  .patch(authController.restrictTo("admin"), carController.updateCar);
module.exports = router;
