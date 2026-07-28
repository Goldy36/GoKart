import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import client from "../../api/client";
import Loader from "../../components/common/Loader";

const emptyProfileForm = {
  name: "",
  email: "",
  phone: "",
  avatar: "",
  bio: "",
  dateOfBirth: "",
  gender: "prefer_not_to_say",
  permanentAddress: {
    line1: "",
    line2: "",
    landmark: "",
    city: "",
    state: "",
    country: "India",
    zipCode: ""
  }
};

const toDateInputValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
};

const mapUserToForm = (rawUser) => {
  const profile = rawUser?.profile || {};
  const fallbackAddress = rawUser?.addresses?.[0] || {};
  const permanentAddress = profile.permanentAddress || {};
  const mergedAddress = {
    line1: permanentAddress.line1 || fallbackAddress.line1 || "",
    line2: permanentAddress.line2 || "",
    landmark: permanentAddress.landmark || "",
    city: permanentAddress.city || fallbackAddress.city || "",
    state: permanentAddress.state || fallbackAddress.state || "",
    country: permanentAddress.country || "India",
    zipCode: permanentAddress.zipCode || fallbackAddress.zipCode || ""
  };

  return {
    name: rawUser?.name || "",
    email: rawUser?.email || "",
    phone: rawUser?.phone || "",
    avatar: rawUser?.avatar || "",
    bio: profile.bio || "",
    dateOfBirth: toDateInputValue(profile.dateOfBirth),
    gender: profile.gender || "prefer_not_to_say",
    permanentAddress: mergedAddress
  };
};

const ProfilePage = () => {
  const [user, setUser] = useState(null);
  const [form, setForm] = useState(emptyProfileForm);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const avatarInputRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await client.get("/auth/me");
      setUser(data.user);
      setForm(mapUserToForm(data.user));
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveProfile = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    if (!form.email.trim()) {
      toast.error("Email is required");
      return;
    }

    setSavingProfile(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        avatar: form.avatar || "",
        bio: form.bio.trim(),
        dateOfBirth: form.dateOfBirth || "",
        gender: form.gender,
        permanentAddress: {
          line1: form.permanentAddress.line1.trim(),
          line2: form.permanentAddress.line2.trim(),
          landmark: form.permanentAddress.landmark.trim(),
          city: form.permanentAddress.city.trim(),
          state: form.permanentAddress.state.trim(),
          country: form.permanentAddress.country.trim(),
          zipCode: form.permanentAddress.zipCode.trim()
        }
      };
      const { data } = await client.put("/user/profile", payload);
      if (data?.user) {
        setUser(data.user);
        setForm(mapUserToForm(data.user));
      } else {
        await load();
      }
      toast.success("Profile updated");
      setIsEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarSelect = (event) => {
    const input = event.target;
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      input.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image size should be less than 10MB");
      input.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        toast.error("Could not read selected image");
        return;
      }
      setForm((prev) => ({ ...prev, avatar: result }));
      toast.success("Profile photo selected. Click Save Profile to update.");
      input.value = "";
    };
    reader.onerror = () => {
      toast.error("Could not read selected image");
      input.value = "";
    };
    reader.readAsDataURL(file);
  };

  const removeAvatar = () => {
    setForm((prev) => ({ ...prev, avatar: "" }));
  };

  const cancelEdit = () => {
    setForm(mapUserToForm(user));
    setIsEditing(false);
  };

  const valueOrFallback = (value) => (String(value || "").trim() ? value : "Not provided");

  if (loading) return <Loader text="Loading profile..." />;
  if (!user) return null;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-white/10 bg-slate-900 p-5 lg:col-span-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Profile Details</h2>
          {isEditing ? (
            <div className="flex gap-2">
              <button
                onClick={cancelEdit}
                className="rounded-md border border-white/20 px-3 py-1 text-xs text-white"
              >
                Cancel
              </button>
              <button
                onClick={saveProfile}
                disabled={savingProfile}
                className="rounded-md bg-gokart-orange px-3 py-1 text-xs text-white disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save"}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="rounded-md border border-white/20 px-3 py-1 text-xs text-white"
            >
              Edit
            </button>
          )}
        </div>

        {isEditing ? (
          <>
            <div className="mt-4 flex items-center gap-4">
              {form.avatar ? (
                <img
                  src={form.avatar}
                  alt="Profile"
                  className="h-24 w-24 rounded-full border border-white/20 object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border border-white/20 bg-black/20 text-2xl font-bold uppercase text-gokart-orange">
                  {form.name?.[0] || "U"}
                </div>
              )}
              <div className="space-y-2">
                <button
                  onClick={() => avatarInputRef.current?.click()}
                  className="rounded-lg bg-gokart-green px-3 py-2 text-sm text-black"
                >
                  Upload / Change Photo
                </button>
                <button
                  onClick={removeAvatar}
                  className="block rounded-lg border border-white/20 px-3 py-2 text-xs text-white"
                >
                  Remove Photo
                </button>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarSelect}
                  className="hidden"
                />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-400">You can upload image up to 10MB.</p>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <input
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                placeholder="Full Name"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              />
              <input
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              />
              <input
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                placeholder="Phone"
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
              />
              <input
                type="date"
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                value={form.dateOfBirth}
                onChange={(e) => setForm((prev) => ({ ...prev, dateOfBirth: e.target.value }))}
              />
              <select
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                value={form.gender}
                onChange={(e) => setForm((prev) => ({ ...prev, gender: e.target.value }))}
              >
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
              <input
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                placeholder="Short Bio"
                value={form.bio}
                onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
              />
            </div>

            <h3 className="mt-6 text-lg font-semibold">Permanent Address</h3>
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              {[
                ["line1", "Address Line 1"],
                ["line2", "Address Line 2"],
                ["landmark", "Landmark"],
                ["city", "City"],
                ["state", "State"],
                ["country", "Country"],
                ["zipCode", "Zip / PIN Code"]
              ].map(([key, placeholder]) => (
                <input
                  key={key}
                  className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                  placeholder={placeholder}
                  value={form.permanentAddress[key]}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      permanentAddress: { ...prev.permanentAddress, [key]: e.target.value }
                    }))
                  }
                />
              ))}
            </div>

          </>
        ) : (
          <div className="mt-4 grid gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt="Profile"
                  className="mx-auto h-24 w-24 rounded-full border border-white/20 object-cover"
                />
              ) : (
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-white/20 bg-black/20 text-2xl font-bold uppercase text-gokart-orange">
                  {user.name?.[0] || "U"}
                </div>
              )}
              <p className="mt-3 text-center font-semibold">{valueOrFallback(user.name)}</p>
              <p className="text-center text-xs text-slate-400">{valueOrFallback(user.email)}</p>
            </div>

            <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-4 md:col-span-2">
              <p className="text-sm">
                <span className="text-slate-400">Phone:</span> {valueOrFallback(user.phone)}
              </p>
              <p className="text-sm">
                <span className="text-slate-400">Date of Birth:</span>{" "}
                {valueOrFallback(toDateInputValue(user.profile?.dateOfBirth))}
              </p>
              <p className="text-sm">
                <span className="text-slate-400">Gender:</span> {valueOrFallback(user.profile?.gender)}
              </p>
              <p className="text-sm">
                <span className="text-slate-400">Bio:</span> {valueOrFallback(user.profile?.bio)}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/20 p-4 md:col-span-3">
              <h3 className="text-base font-semibold">Permanent Address</h3>
              <p className="mt-2 text-sm text-slate-300">
                {[
                  user.profile?.permanentAddress?.line1,
                  user.profile?.permanentAddress?.line2,
                  user.profile?.permanentAddress?.landmark,
                  user.profile?.permanentAddress?.city,
                  user.profile?.permanentAddress?.state,
                  user.profile?.permanentAddress?.country,
                  user.profile?.permanentAddress?.zipCode
                ]
                  .filter(Boolean)
                  .join(", ") || "Not provided"}
              </p>
            </div>

          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
