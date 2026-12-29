import { useEffect, useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { MAX_UPLOAD_BYTES, shrinkImage } from "../../lib/image";
import { MEAL_TYPES } from "../../lib/nutrition";
import Field from "../ui/Field";
import Notice from "../ui/Notice";
import Spinner from "../ui/Spinner";

export default function PhotoPicker({ onAnalyze, loading }) {
  const inputRef = useRef(null);
  const [image, setImage] = useState(null); // { file, url }
  const [preview, setPreview] = useState(true); // false when the browser can't show the format
  const [mealType, setMealType] = useState("");
  const [dragging, setDragging] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => image && URL.revokeObjectURL(image.url), [image]);

  const choose = (file) => {
    if (inputRef.current) inputRef.current.value = ""; // allow choosing the same file again
    if (!file) return;
    // Some systems report no type for HEIC photos.
    if (!file.type.startsWith("image/") && !/\.hei[cf]$/i.test(file.name)) {
      setError("Please choose an image file.");
      return;
    }
    setError("");
    setPreview(true);
    setImage({ file, url: URL.createObjectURL(file) });
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files[0]);
  };

  const handleAnalyze = async () => {
    setPreparing(true);
    const upload = await shrinkImage(image.file);
    setPreparing(false);
    if (upload.size > MAX_UPLOAD_BYTES) {
      setError("This image is larger than 10 MB. Please choose a smaller one.");
      return;
    }
    onAnalyze(upload, mealType);
  };

  const busy = loading || preparing;
  return (
    <div className="space-y-5">
      <Notice>{error}</Notice>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        aria-label="Meal photo"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => choose(event.target.files[0])}
      />
      {image ? (
        <div className="relative overflow-hidden rounded-xl bg-[var(--cx-surface-elevated)]">
          {preview ? (
            <img src={image.url} alt="Your meal" onError={() => setPreview(false)} className="h-64 w-full object-cover" />
          ) : (
            <p className="cx-muted flex h-64 items-center justify-center p-6 text-center text-sm">
              {image.file.name} is ready. This browser can&apos;t preview it.
            </p>
          )}
          <button
            type="button"
            onClick={() => setImage(null)}
            disabled={busy}
            aria-label="Remove photo"
            className="absolute end-3 top-3 rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-black/80"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex min-h-56 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
            dragging
              ? "border-primary-500 bg-primary-500/10"
              : "border-[var(--cx-border)] bg-[var(--cx-surface-elevated)] hover:border-primary-500/50"
          }`}
        >
          <span className="mb-4 rounded-full bg-primary-500/10 p-4 text-primary-400">
            <Upload size={28} aria-hidden="true" />
          </span>
          <span className="text-sm font-medium">Take or choose a photo</span>
          <span className="cx-muted mt-1 text-xs">JPEG, PNG, WebP or HEIC, up to 10 MB</span>
        </button>
      )}
      <Field label="Meal (optional)" value={mealType} onChange={(event) => setMealType(event.target.value)}>
        <option value="">Not sure</option>
        {MEAL_TYPES.map((type) => (
          <option key={type}>{type}</option>
        ))}
      </Field>
      <button type="button" onClick={handleAnalyze} disabled={busy || !image} className="cx-btn-primary w-full !py-3">
        {busy && <Spinner />}
        {busy ? "Analyzing…" : "Analyze photo"}
      </button>
    </div>
  );
}
