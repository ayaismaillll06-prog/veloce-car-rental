const validator=require('validator')
const mongoose=require('mongoose')
const bookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
    required: [true, "booking must belong to customer"],
  },
  car: {
    type: mongoose.Schema.ObjectId,
    ref: "Car",
    required: [true, "booking must belong to car"],
  },
  startDate: {
     type: Date, 
     required: true 

  },
endDate: {
  type: Date,
  required: [true, "Please enter booking end date"],
  validate: {
    validator: function (el) {
      return el > this.startDate;
    },
    message: "End date must be after start date",
  },
},
days: {
  type: Number,
  required: true,
},

pricePerDay: {
  type: Number,
  required: true,
},

totalPrice: {
  type: Number,
  required: true,
},
status: {
  type: String,
  enum: [
    "pending",
    "confirmed",
    "active",
    "completed",
    "cancelled",
  ],
  default: "pending",
},
paymentStatus: {
  type: String,
  enum: ["unpaid", "paid", "refunded"],
  default: "unpaid",
},
stripeSessionId: {
  type: String,
},
},{ timestamps: true });
/*bookingSchema.virtual('totalPrice').get(function(){
    return this.days*this.price
})*/
bookingSchema.pre(/^find/, function () {
  this.populate({
    path: "user",
    select: "name phone",
  }).populate({
    path: "car",
    select: "brand model licensePlate",
  });
});
const Booking=mongoose.model("Booking",bookingSchema)
module.exports=Booking