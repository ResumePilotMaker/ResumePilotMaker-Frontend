import { useCallback, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import {
  Camera,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useResume } from "../../contex/resumeContext";
import { accountApi } from "../../services/platform";
import { useApiAction } from "../../hooks/useApiAction";
import { Button } from "../../components/common/ui";
import { TextArea, TextInput } from "../../components/common/form";
import { initials } from "../../utils/roles";
import { resizeImageToDataUrl } from "./avatarUtils";
import SectionTitle from "./SectionTitle";

const BIO_MAX = 2000;

const fromUser = (user) => ({
  name: user?.name ?? "",
  phone: user?.phone ?? "",
  location: user?.location ?? "",
  bio: user?.bio ?? "",
});

const validate = ({ name, phone, location }) => {
  const errors = {};
  if (!name.trim()) errors.name = "Name is required";
  else if (name.length > 255)
    errors.name = "Name must be 255 characters or fewer";
  if (phone && !/^[+\d][\d\s()-]{5,49}$/.test(phone.trim()))
    errors.phone = "Enter a valid phone number";
  if (location.length > 255)
    errors.location = "Location must be 255 characters or fewer";
  return errors;
};

/**
 * Single-source Profile & Photo editor.
 *
 * Profile photos save immediately via `accountApi.updateProfile({ avatar_url })`
 * so header, sidebar, and form stay in sync with zero duplicate uploaders.
 * Text fields track unsaved changes cleanly with Save / Discard actions.
 */
const ProfileForm = ({ autoFocus, onSelectEmailTab }) => {
  const { user, setUser, resumes } = useResume();
  const [form, setForm] = useState(() => fromUser(user));
  const [errors, setErrors] = useState({});
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const fileInputRef = useRef(null);

  const original = fromUser(user);

  // Only changed text fields are sent (the API accepts partial updates).
  const changes = Object.fromEntries(
    Object.entries(form)
      .map(([key, value]) => [key, key === "bio" ? value : value.trim()])
      .filter(([key, value]) => value !== original[key]),
  );
  const dirty = Object.keys(changes).length > 0;

  const update = useApiAction(
    useCallback((body) => accountApi.updateProfile(body), []),
    {
      success: "Profile updated",
      error: "Could not update your profile",
      onSuccess: (data) => {
        setUser(data.user);
        setForm(fromUser(data.user));
      },
    },
  );

  const set = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handlePhotoPick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || avatarBusy) return;

    setAvatarError("");
    setAvatarBusy(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      const response = await accountApi.updateProfile({ avatar_url: dataUrl });
      if (response?.data?.user) {
        setUser(response.data.user);
      }
      toast.success("Profile photo updated");
    } catch (error) {
      const message =
        error?.response?.data?.errors?.[0]?.msg ||
        error?.response?.data?.message ||
        error?.message ||
        "Could not update profile photo";
      setAvatarError(message);
      toast.error(message);
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!user?.avatarUrl || avatarBusy) return;
    setAvatarError("");
    setAvatarBusy(true);
    try {
      const response = await accountApi.updateProfile({ avatar_url: "" });
      if (response?.data?.user) {
        setUser(response.data.user);
      }
      toast.success("Profile photo removed");
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Could not remove profile photo";
      setAvatarError(message);
      toast.error(message);
    } finally {
      setAvatarBusy(false);
    }
  };

  const latestResume = resumes?.[0];
  const canPrefillFromResume =
    Boolean(latestResume) &&
    ((!form.phone.trim() && Boolean(latestResume?.personalInfo?.phone)) ||
      (!form.location.trim() && Boolean(latestResume?.personalInfo?.location)) ||
      (!form.bio.trim() && Boolean(latestResume?.summary)));

  const handlePrefillFromResume = () => {
    if (!latestResume) return;
    setForm((prev) => ({
      ...prev,
      phone: prev.phone.trim() || latestResume?.personalInfo?.phone || "",
      location:
        prev.location.trim() || latestResume?.personalInfo?.location || "",
      bio:
        prev.bio.trim() ||
        String(latestResume?.summary || "").slice(0, BIO_MAX),
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length || !dirty) return;
    await update.run(changes);
  };

  const fieldError = (key) => errors[key] || update.fieldErrors[key];

  return (
    <form onSubmit={submit} noValidate>
      <SectionTitle
        title="Personal Profile"
        description="Update your photo, display name, and contact details used across ResumePilot."
      />

      {/* Unified Single-Source Profile Photo Strip */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-white bg-linear-to-br from-brand-600 to-accent-600 text-lg font-bold text-white shadow-sm">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user?.name || "Profile photo"}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{initials(form.name || user?.name)}</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900">Profile Photo</p>
            <p className="mt-0.5 text-xs text-slate-500">
              JPG, PNG, WebP or GIF · auto-cropped square · saves immediately
            </p>
            {avatarError && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {avatarError}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handlePhotoPick}
            className="hidden"
            aria-label="Upload profile photo"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={avatarBusy}
            onClick={() => fileInputRef.current?.click()}
          >
            {avatarBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {avatarBusy
              ? "Saving..."
              : user?.avatarUrl
                ? "Change photo"
                : "Upload photo"}
          </Button>
          {user?.avatarUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={avatarBusy}
              onClick={handleRemovePhoto}
              className="text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </Button>
          )}
        </div>
      </div>

      {/* Smart Prefill from Latest Resume */}
      {canPrefillFromResume && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-brand-200/80 bg-brand-50/60 px-4 py-3 text-xs">
          <span className="flex items-center gap-2 font-medium text-brand-950">
            <Sparkles
              className="h-3.5 w-3.5 shrink-0 text-brand-600"
              aria-hidden="true"
            />
            <span>
              Fill empty fields from{" "}
              <strong>{latestResume.title || "your latest resume"}</strong>
            </span>
          </span>
          <button
            type="button"
            onClick={handlePrefillFromResume}
            className="font-bold text-brand-700 transition hover:text-brand-800 hover:underline"
          >
            Fill empty fields →
          </button>
        </div>
      )}

      {/* Personal Details Grid */}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextInput
          label="Full name"
          required
          value={form.name}
          onChange={set("name")}
          error={fieldError("name")}
          autoComplete="name"
          autoFocus={autoFocus}
          maxLength={255}
        />

        <TextInput
          label="Email address"
          labelRight={
            onSelectEmailTab ? (
              <button
                type="button"
                onClick={onSelectEmailTab}
                className="text-xs font-semibold text-brand-600 transition hover:text-brand-700 hover:underline"
              >
                Change →
              </button>
            ) : null
          }
          value={user?.email ?? ""}
          disabled
        />

        <TextInput
          label="Phone"
          value={form.phone}
          onChange={set("phone")}
          error={fieldError("phone")}
          placeholder="+880 1700-000000"
          autoComplete="tel"
          maxLength={50}
        />

        <TextInput
          label="Location"
          value={form.location}
          onChange={set("location")}
          error={fieldError("location")}
          placeholder="Dhaka, Bangladesh"
          autoComplete="address-level2"
          maxLength={255}
        />

        <TextArea
          className="sm:col-span-2"
          label="Professional bio"
          labelRight={
            <span className="text-[11px] font-medium tabular-nums text-slate-400">
              {form.bio.length}/{BIO_MAX}
            </span>
          }
          value={form.bio}
          onChange={set("bio")}
          error={fieldError("bio")}
          rows={4}
          maxLength={BIO_MAX}
          placeholder="Short overview of your career background, core strengths, and target roles."
        />
      </div>

      {/* Action Footer */}
      <div className="mt-8 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-5">
        {dirty ? (
          <span className="mr-auto inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Unsaved changes
          </span>
        ) : (
          <span className="mr-auto text-xs text-slate-400">
            All changes saved
          </span>
        )}

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            setForm(original);
            setErrors({});
          }}
          disabled={!dirty || update.pending}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Discard
        </Button>

        <Button type="submit" size="sm" disabled={!dirty || update.pending}>
          {update.pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {update.pending ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  );
};

export default ProfileForm;
