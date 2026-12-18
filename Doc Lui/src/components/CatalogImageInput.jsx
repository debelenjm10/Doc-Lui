import { useEffect, useRef, useState } from "react";

const allowedImageTypes = new Set([
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp"
]);
const maximumImageSize = 5 * 1024 * 1024;

function CatalogImageInput({ id, label, file, onChange }) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      if (inputRef.current) inputRef.current.value = "";
      return undefined;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const selectImage = event => {
    const selectedFile = event.target.files?.[0] ?? null;
    if (selectedFile && !allowedImageTypes.has(selectedFile.type)) {
      setError("Choose a PNG, JPG, WebP, GIF, or AVIF image.");
      onChange(null);
      event.target.value = "";
      return;
    }
    if (selectedFile && selectedFile.size > maximumImageSize) {
      setError("The image must be 5 MB or smaller.");
      onChange(null);
      event.target.value = "";
      return;
    }

    setError("");
    onChange(selectedFile);
  };

  return (
    <div className="catalog-image-field">
      <label htmlFor={id}>{label} <span>(optional)</span></label>
      <input
        id={id}
        ref={inputRef}
        type="file"
        accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
        onChange={selectImage}
        aria-describedby={`${id}-help${error ? ` ${id}-error` : ""}`}
      />
      <span className="catalog-image-help" id={`${id}-help`}>PNG, JPG, WebP, GIF, or AVIF; up to 5 MB.</span>
      {error && <span className="catalog-image-error" id={`${id}-error`} role="alert">{error}</span>}
      {file && previewUrl && (
        <div className="catalog-image-preview">
          <img src={previewUrl} alt={`Preview of ${file.name}`} />
          <button
            type="button"
            onClick={() => {
              onChange(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
          >
            Remove image
          </button>
        </div>
      )}
    </div>
  );
}

export default CatalogImageInput;
