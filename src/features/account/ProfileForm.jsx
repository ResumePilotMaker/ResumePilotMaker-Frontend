import { useCallback, useState } from "react";
import { FaSave, FaUndo } from "react-icons/fa";
import { useResume } from "../../contex/resumeContext";
import { accountApi } from "../../services/platform";
import { useApiAction } from "../../hooks/useApiAction";
import { Button } from "../../components/common/ui";
import { TextArea, TextInput } from "../../components/common/form";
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
  else if (name.length > 255) errors.name = "Name must be 255 characters or fewer";
  if (phone && !/^[+\d][\d\s()-]{5,49}$/.test(phone.trim())) errors.phone = "Enter a valid phone number";
  if (location.length > 255) errors.location = "Location must be 255 characters or fewer";
  return errors;
};

const ProfileForm = ({ autoFocus }) => {
  const { user, setUser } = useResume();
  const [form, setForm] = useState(() => fromUser(user));
  const [errors, setErrors] = useState({});

  const original = fromUser(user);
  // Only changed fields are sent (the API accepts partial updates).
  const changes = Object.fromEntries(
    Object.entries(form)
      .map(([key, value]) => [key, key === "bio" ? value : value.trim()])
      .filter(([key, value]) => value !== original[key]),
  );
  const dirty = Object.keys(changes).length > 0;

  const update = useApiAction(useCallback((body) => accountApi.updateProfile(body), []), {
    success: "Profile updated",
    error: "Could not update your profile",
    onSuccess: (data) => {
      setUser(data.user);
      setForm(fromUser(data.user));
    },
  });

  const set = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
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
      <SectionTitle title="Profile" description="This is how you appear across ResumePilot. Your email is managed in the Email tab." />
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
        <TextInput label="Email" value={user?.email ?? ""} disabled hint="Change it in the Email tab" />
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
          label="Bio"
          value={form.bio}
          onChange={set("bio")}
          error={fieldError("bio")}
          rows={5}
          maxLength={BIO_MAX}
          placeholder="A short introduction about you and what you are looking for."
          hint={`${form.bio.length}/${BIO_MAX} characters`}
        />
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
        {dirty && <span className="mr-auto text-xs font-medium text-amber-600">You have unsaved changes</span>}
        <Button variant="secondary" onClick={() => { setForm(original); setErrors({}); }} disabled={!dirty || update.pending}>
          <FaUndo /> Discard
        </Button>
        <Button type="submit" disabled={!dirty || update.pending}>
          <FaSave /> {update.pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
};

export default ProfileForm;
