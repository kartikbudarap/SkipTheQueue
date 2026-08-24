import { createElement } from "react";
import {
  Edit3,
  Save,
  X,
  User,
  Mail,
  Phone,
  MapPin,
  Camera,
} from "lucide-react";

export default function Profile({
  userProfile,
  isEditingProfile,
  setIsEditingProfile,
  handleProfileChange,
  handleSaveProfile,
  handleAvatarUpload,
  loading,
}) {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-6 flex flex-col gap-3 min-[430px]:flex-row min-[430px]:items-center min-[430px]:justify-between">
          <h2 className="text-2xl font-bold text-gray-900">My Profile</h2>
          {!isEditingProfile ? (
            <button
              onClick={() => setIsEditingProfile(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-white transition-all duration-200 hover:bg-orange-600 min-[430px]:w-auto"
            >
              <Edit3 className="w-4 h-4" />
              Edit Profile
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2 min-[430px]:flex">
              <button
                onClick={() => setIsEditingProfile(false)}
                className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-3 py-2 text-gray-700 transition-all duration-200 hover:bg-gray-50 sm:px-4"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={handleSaveProfile}
                disabled={loading}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 font-medium transition-all duration-200 sm:px-4 ${
                  loading
                    ? "bg-gray-400 cursor-not-allowed text-white"
                    : "bg-orange-500 hover:bg-orange-600 text-white"
                }`}
              >
                <Save className="w-4 h-4" />
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}
        </div>

        <div className="mb-8 flex flex-col items-center gap-4 rounded-xl border border-gray-200 p-4 text-center min-[430px]:flex-row min-[430px]:gap-6 min-[430px]:p-6 min-[430px]:text-left">
          <div className="relative">
            {userProfile.avatar ? (
              <img
                src={userProfile.avatar}
                alt="Profile Avatar"
                className="w-24 h-24 rounded-full object-cover border-4 border-orange-100"
              />
            ) : (
              <div className="w-24 h-24 bg-orange-500 rounded-full flex items-center justify-center border-4 border-orange-100">
                <span className="text-white text-2xl font-bold">
                  {(userProfile.fullName || userProfile.fullname)
                    ?.charAt(0)
                    .toUpperCase() || "U"}
                </span>
              </div>
            )}
            {isEditingProfile && (
              <label className="absolute bottom-0 right-0 bg-orange-500 text-white p-2 rounded-full cursor-pointer hover:bg-orange-600 transition-colors">
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-gray-900">
              {userProfile.fullName || userProfile.fullname || "User"}
            </h3>
            <p className="text-gray-600">Food Enthusiast</p>
            <p className="break-all text-sm text-gray-500">{userProfile.email}</p>
          </div>
        </div>

        <div className="space-y-6">
          <ProfileField
            label="Full Name"
            icon={User}
            value={userProfile.fullName || userProfile.fullname || ""}
            field="fullName"
            isEditing={isEditingProfile}
            onChange={handleProfileChange}
            type="text"
          />
          <ProfileField
            label="Email Address"
            icon={Mail}
            value={userProfile.email}
            field="email"
            isEditing={isEditingProfile}
            onChange={handleProfileChange}
            type="email"
            editable={false}
          />
          <ProfileField
            label="Phone Number"
            icon={Phone}
            value={userProfile.phone || ""}
            field="phone"
            isEditing={isEditingProfile}
            onChange={handleProfileChange}
            type="tel"
            placeholder="Enter your phone number"
          />
          <ProfileField
            label="Delivery Address"
            icon={MapPin}
            value={userProfile.address || ""}
            field="address"
            isEditing={isEditingProfile}
            onChange={handleProfileChange}
            type="textarea"
            placeholder="Enter your delivery address"
          />
        </div>
      </div>
    </div>
  );
}

function ProfileField({
  label,
  icon: Icon,
  value,
  field,
  isEditing,
  onChange,
  type = "text",
  placeholder,
  editable = true,
}) {
  return (
    <div className="rounded-xl border border-gray-200 p-3 sm:p-4">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {createElement(Icon, { className: "w-4 h-4 inline mr-2" })}
        {label}
      </label>
      {isEditing && editable ? (
        type === "textarea" ? (
          <textarea
            value={value}
            onChange={(e) => onChange(field, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-xl focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all duration-200 resize-none"
            rows="3"
            placeholder={placeholder}
          />
        ) : (
          <input
            type={type}
            value={value}
            onChange={(e) => onChange(field, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-xl focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all duration-200"
            placeholder={placeholder}
          />
        )
      ) : (
        <p className="break-words font-medium text-gray-900">{value || "Not set"}</p>
      )}
    </div>
  );
}
