const mongoose = require("mongoose");
const carSchema = new mongoose.Schema({
  model: {
    type: String,
    required: [true, "please enter car model"],
  },
  brand: {
  type: String,
  required: [true, "Please enter car brand"],
},
year: {
  type: Number,
  required: [true, "Enter car year"],
  min: 1900,
  max: new Date().getFullYear() + 1,
},
  category: {
    type: String,
    enum: ["economy", "sedan", "SUV", "luxury"],
    default: "economy",
  },
  transmission: {
    type: String,
    enum: ["automatic", "manual"],
    default: "automatic",
  },
  fuelType: {
    type: String,
  },
  seats: {
    type: Number,
    default: 5,
     min: 1,
  },
pricePerDay: {
  type: Number,
  required: [true, "Please enter the price"],
  min: 0,
},
  images: [String],
  licensePlate: {
    type: String,
    required: [true, "the car must have a licenceplate"],
    trim:true,
    unique: true,
    uppercase:true,
  },
  status: {
    type: String,
    required: true,
    enum: ["available", "maintenance", "inactive"],
   default: "available",
  },
},{ timestamps: true },);
const Car = mongoose.model("Car", carSchema);
module.exports = Car;
