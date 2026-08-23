import { useCallback, useState } from "react";
import { apiClient, responseData } from "../../../shared/lib/apiClient";
import { readSession, saveSession } from "../../../shared/lib/authStorage";

const fallbackProfile = {
  fullname: "Student",
  email: "user@food.com",
  phone: "",
  address: "",
  avatar: "",
};

export default function useUserProfile(showToast) {
  const [profile, setProfile] = useState(
    () => readSession().user || fallbackProfile,
  );
  const [isEditing, setIsEditing] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const updateField = useCallback((field, value) => {
    setProfile((current) => ({
      ...current,
      [field === "fullName" ? "fullname" : field]: value,
    }));
  }, []);

  const uploadAvatar = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () =>
      setProfile((current) => ({ ...current, avatar: reader.result }));
    reader.readAsDataURL(file);
  }, []);

  const saveProfile = useCallback(async () => {
    setSaving(true);
    try {
      const form = new FormData();
      form.append("fullname", profile.fullname || profile.fullName || "");
      form.append("phone", profile.phone || "");
      form.append("address", profile.address || "");
      if (avatarFile) form.append("avatar", avatarFile);
      const response = await apiClient.put("/users/profile", form);
      const updatedProfile = responseData(response);
      const { token } = readSession();
      setProfile(updatedProfile);
      if (token) saveSession(token, updatedProfile);
      setAvatarFile(null);
      setIsEditing(false);
      showToast("Profile updated successfully!");
      return updatedProfile;
    } catch (error) {
      showToast(error.message || "Failed to update profile", "error");
      return null;
    } finally {
      setSaving(false);
    }
  }, [avatarFile, profile, showToast]);

  return {
    profile,
    isEditing,
    setIsEditing,
    saving,
    updateField,
    uploadAvatar,
    saveProfile,
  };
}
