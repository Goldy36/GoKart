import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, default: "Home" },
    line1: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    lat: Number,
    lng: Number
  },
  { _id: true }
);

const permanentAddressSchema = new mongoose.Schema(
  {
    line1: String,
    line2: String,
    landmark: String,
    city: String,
    state: String,
    country: { type: String, default: "India" },
    zipCode: String
  },
  { _id: false }
);

const workDetailsSchema = new mongoose.Schema(
  {
    companyName: String,
    jobTitle: String,
    department: String,
    workEmail: String,
    workPhone: String,
    officeAddress: String,
    experienceYears: Number
  },
  { _id: false }
);

const profileDetailsSchema = new mongoose.Schema(
  {
    bio: String,
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer_not_to_say"]
    },
    permanentAddress: permanentAddressSchema,
    work: workDetailsSchema
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80, match: /^[^<>\x00-\x1f\x7f]+$/ },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    suspended: { type: Boolean, default: false },
    phone: String,
    avatar: String,
    role: {
      type: String,
      enum: ["user", "restaurant", "restaurantOwner", "delivery", "admin"],
      default: "user"
    },
    addresses: [addressSchema],
    profile: profileDetailsSchema,
    favourites: [{ type: mongoose.Schema.Types.ObjectId, ref: "FoodItem" }],
    pastOrderTags: [String]
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model("User", userSchema);
