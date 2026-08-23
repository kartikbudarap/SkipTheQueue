const User = require('../models/User');
const { hashPassword, passwordMatches } = require('../services/auth.service');
const { removeLocalUpload } = require('../utils/localUploads');

function getValidationMessage(error) {
  return Object.values(error.errors)
    .map((validationError) => validationError.message)
    .join(', ');
}

function buildProfileUpdate(req) {
  const { fullname, phone, address } = req.body;
  const update = { fullname, phone, address };

  if (req.user.role === 'seller') {
    update.shiftTiming = req.body.shiftTiming;
    update.experience = req.body.experience;
    update.specialization = req.body.specialization;
  }

  if (req.file) {
    update.avatar = `/uploads/${req.file.filename}`;
  }

  return update;
}

function getProfile(req, res) {
  return res.json({
    message: 'User profile retrieved successfully',
    data: req.user
  });
}

async function updateProfile(req, res) {
  try {
    const update = buildProfileUpdate(req);

    const user = await User.findByIdAndUpdate(
      req.user._id,
      update,
      { new: true, runValidators: true }
    ).select('-password');

    const avatarWasReplaced = req.file && req.user.avatar !== user.avatar;
    if (avatarWasReplaced) {
      await removeLocalUpload(req.user.avatar);
    }

    return res.json({
      message: 'Profile updated successfully',
      data: user
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: getValidationMessage(error) });
    }

    return res.status(500).json({ error: 'Failed to update profile' });
  }
}

async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return res.status(400).json({
        error: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({
        error: 'New password must contain between 6 and 128 characters'
      });
    }

    const user = await User.findById(req.user._id);

    if (!user.password) {
      return res.status(400).json({
        error: 'This account does not have a password. Use password reset to create one.'
      });
    }

    const currentPasswordMatches = await passwordMatches(
      currentPassword,
      user.password
    );
    if (!currentPasswordMatches) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    user.password = await hashPassword(newPassword);
    await user.save();

    return res.json({ message: 'Password updated successfully' });
  } catch {
    return res.status(500).json({ error: 'Failed to change password' });
  }
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword
};
