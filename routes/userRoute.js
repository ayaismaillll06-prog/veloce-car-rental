const userController = require("../controllers/userController");
const authController = require("../controllers/authControllers");
const{uploadUserphoto,resizeUserphoto}=require('../middelware/uploadMiddelware')
const express = require("express");

const router = express.Router();

router.use(authController.protect);
router.patch(
  '/updateMe',
  uploadUserphoto,
  resizeUserphoto,
  userController.updateMe
);

router
  .route("/")
  .get(authController.restrictTo("admin"), userController. getAllUsers)
  .post(authController.restrictTo("admin"), userController.createUser);

router
  .route("/:id")
  .get(authController.restrictTo("admin"), userController.getUser)
  .patch(authController.restrictTo("admin"), userController.updateUser)
  .delete(authController.restrictTo("admin"), userController.deleteUser);

module.exports = router;
