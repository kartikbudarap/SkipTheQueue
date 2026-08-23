const express = require('express');
const userController = require('../controllers/user.controller');
const { auth } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Every profile route operates on the user attached by auth middleware.
router.get('/profile', auth, userController.getProfile);
router.put('/profile', auth, upload.single('avatar'), userController.updateProfile);
router.put('/change-password', auth, userController.changePassword);

module.exports = router;
