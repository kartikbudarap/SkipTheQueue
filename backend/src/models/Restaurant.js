const mongoose = require('mongoose');

const DEFAULT_RESTAURANT = {
  name: 'Tasty Bites Restaurant',
  phone: '+91 9876543210',
  email: 'info@tastybites.com',
  address: '123 Food Street, Mumbai, Maharashtra 400001',
  openingHours: '9:00 AM - 11:00 PM',
  description: 'Serving delicious food since 2010'
};

const restaurantSchema = new mongoose.Schema(
  {
    // Contact and location
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true
    },
    address: {
      type: String,
      required: [true, 'Address is required']
    },

    // Public restaurant information
    openingHours: {
      type: String,
      required: [true, 'Opening hours are required'],
      default: '9:00 AM - 11:00 PM'
    },
    description: String,
    logo: String,
    logoPublicId: String,
    socialMedia: {
      facebook: String,
      instagram: String,
      twitter: String
    }
  },
  {
    timestamps: true
  }
);

async function getOrCreateRestaurant() {
  const existingRestaurant = await this.findOne();

  if (existingRestaurant) {
    return existingRestaurant;
  }

  return this.create(DEFAULT_RESTAURANT);
}

restaurantSchema.statics.getRestaurant = getOrCreateRestaurant;

module.exports = mongoose.model('Restaurant', restaurantSchema);
