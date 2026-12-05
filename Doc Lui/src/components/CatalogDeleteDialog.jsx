import { useEffect, useRef } from "react";

function CatalogDeleteDialog({ open, itemType, itemName, deleting, error, onCancel, onConfirm }) {
  const dialogRef = useRef(null);
  const titleId = `catalog-delete-title-${itemType}`;
  const descriptionId = `catalog-delete-description-${itemType}`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      className="logout-confirm-dialog catalog-delete-dialog"
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={event => {
        event.preventDefault();
        if (!deleting) onCancel();
      }}
      onClick={event => {
        if (event.target === event.currentTarget && !deleting) onCancel();
      }}
    >
      {open && (
        <>
          <button
            className="logout-confirm-close"
            type="button"
            aria-label={`Close ${itemType} deletion confirmation`}
            onClick={onCancel}
            disabled={deleting}
          >
            ×
          </button>
          <div className="logout-confirm-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 6h18M8 6V4h8v2m3 0-.8 14H5.8L5 6m4 4v6m6-6v6" />
            </svg>
          </div>
          <h2 id={titleId}>Delete {itemType}?</h2>
          <p id={descriptionId}>
            Are you sure you want to permanently delete “{itemName}”? This action cannot be undone.
          </p>
          {error && <p className="logout-confirm-error" role="alert">{error}</p>}
          <div className="logout-confirm-actions">
            <button className="logout-confirm-cancel" type="button" onClick={onCancel} disabled={deleting}>
              Cancel
            </button>
            <button className="logout-confirm-submit catalog-delete-confirm" type="button" onClick={onConfirm} disabled={deleting}>
              {deleting ? "Deleting..." : `Delete ${itemType}`}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

export default CatalogDeleteDialog;
