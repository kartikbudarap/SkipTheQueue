const mongoose = require('mongoose');

const USER_ROLES = ['user', 'seller', 'admin'];
const EMAIL_PATTERN = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;

const userSchema = new mongoose.Schema(
  {
    // Account identity
    fullname: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters long']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_PATTERN, 'Please enter a valid email']
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long']
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'user'
    },

    // Shared profile details
    phone: {
      type: String,
      default: ''
    },
    address: {
      type: String,
      default: ''
    },
    avatar: {
      type: String,
      default: ''
    },
    avatarPublicId: {
      type: String,
      default: ''
    },

    // Seller-only profile details
    shiftTiming: {
      type: String,
      default: ''
    },
    experience: {
      type: String,
      default: ''
    },
    specialization: {
      type: String,
      default: ''
    },

    // Email verification state
    emailVerified: {
      type: Boolean,
      default: false
    },
    verificationToken: String,
    verificationExpires: Date
  },
  {
    timestamps: true
  }
);

function hidePasswordWhenSerialized() {
  const user = this.toObject();
  delete user.password;
  return user;
}

userSchema.methods.toJSON = hidePasswordWhenSerialized;

module.exports = mongoose.model('User', userSchema);
