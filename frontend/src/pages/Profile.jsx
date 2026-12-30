import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AccountSettings from "../components/AccountSettings";
import Field from "../components/ui/Field";
import Notice from "../components/ui/Notice";
import Spinner, { PageLoader } from "../components/ui/Spinner";
import { useToast } from "../components/ui/Toast";
import useLoad from "../hooks/useLoad";
import { errorMessage } from "../lib/errors";
import { formatNumber } from "../lib/nutrition";
import profileService from "../services/profileService";

const EMPTY = { age: "", gender: "Male", height_cm: "", weight_kg: "", activity_level: "Sedentary", goal: "Maintenance" };
const FIELDS = Object.keys(EMPTY);

const loadProfile = () =>
  profileService.getProfile().catch((err) => {
    if (err.response?.status === 404) return EMPTY;
    throw err;
  });

export default function Profile() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, error: loadError, loading, reload } = useLoad(loadProfile);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (data) setForm(Object.fromEntries(FIELDS.map((key) => [key, data[key]])));
  }, [data]);

  const bind = (key) => ({
    value: form[key],
    onChange: (event) => setForm({ ...form, [key]: event.target.value }),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const saved = await profileService.saveProfile({
        ...form,
        age: Number(form.age),
        height_cm: Number(form.height_cm),
        weight_kg: Number(form.weight_kg),
      });
      toast(`Saved. Your daily target is ${formatNumber(saved.daily_calorie_target)} kcal.`);
      navigate("/dashboard");
    } catch (err) {
      setError(errorMessage(err, "Your profile could not be saved. Please try again."));
      setSaving(false);
    }
  };

  if (!form) {
    if (loading || data) return <PageLoader label="Loading your profile…" />;
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-20">
        <Notice onRetry={reload}>{errorMessage(loadError, "Your profile could not be loaded.")}</Notice>
      </div>
    );
  }

  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Your profile</h1>
        <p className="cx-muted mt-2">Used to work out your daily calorie and macro targets.</p>
      </div>

      <form onSubmit={handleSubmit} className="cx-card space-y-5">
        <Notice>{error}</Notice>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Sex" hint="The formula differs for men and women" {...bind("gender")}>
            <option>Male</option>
            <option>Female</option>
          </Field>
          <Field label="Age (years)" type="number" inputMode="numeric" required min="13" max="120" placeholder="25" {...bind("age")} />
          <Field label="Height (cm)" type="number" inputMode="decimal" required min="100" max="250" step="any" placeholder="175" {...bind("height_cm")} />
          <Field label="Weight (kg)" type="number" inputMode="decimal" required min="25" max="400" step="any" placeholder="70" {...bind("weight_kg")} />
        </div>
        <Field label="Activity level" {...bind("activity_level")}>
          <option value="Sedentary">Sedentary (little or no exercise)</option>
          <option value="Lightly Active">Lightly active (1-3 days a week)</option>
          <option value="Moderately Active">Moderately active (3-5 days a week)</option>
          <option value="Very Active">Very active (6-7 days a week)</option>
          <option value="Extra Active">Extra active (physical job or daily training)</option>
        </Field>
        <Field label="Goal" {...bind("goal")}>
          <option value="Weight Loss">Weight loss (500 kcal below what you burn)</option>
          <option value="Maintenance">Maintenance (as much as you burn)</option>
          <option value="Muscle Gain">Muscle gain (300 kcal above what you burn)</option>
        </Field>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)} className="cx-btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="cx-btn-primary">
            {saving && <Spinner />}
            Save
          </button>
        </div>
      </form>
      <AccountSettings />
    </section>
  );
}
