const authController = require("../controllers/authControllers");
const express = require("express");

const router = express.Router();

router.post("/signUp", authController.signUp);
router.post("/login", authController.login);

router.post("/forgetPassword", authController.forgetPassword);
router.patch("/resetPassword/:token", authController.resetPassword);

router.get("/logout", authController.logout);

router.patch(
  "/updateMyPassword",
  authController.protect,
  authController.updatePassword,
);

module.exports = router;
