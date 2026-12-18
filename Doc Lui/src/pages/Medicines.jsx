import { useEffect, useRef, useState } from "react";
import { readAccess } from "../access";
import CatalogDeleteDialog from "../components/CatalogDeleteDialog";
import CatalogImageInput from "../components/CatalogImageInput";
import { getCatalogImageUrl, removeCatalogImage, uploadCatalogImage } from "../catalogImages";
import {
  createMedicine,
  deleteMedicine,
  fetchMedicines,
  fetchMedicineBatches,
  updateMedicineAvailability,
  updateMedicineBatch,
  updateMedicine
} from "../medicines";
import amoxicillinImage from "../../assets/Amoxicillin-clavulanate.avif";
import gabapentinImage from "../../assets/Gabapentin.avif";
import meloxicamImage from "../../assets/Meloxicam.png";
import praziquantelImage from "../../assets/Praziquantel.jpg";
import prednisoloneImage from "../../assets/Prednisolone.jpg";
import pyrantelImage from "../../assets/Pyrantel pamoate.jpg";

const medicineImages = {
  "Amoxicillin-clavulanate": amoxicillinImage,
  "Meloxicam": meloxicamImage,
  "Gabapentin": gabapentinImage,
  "Prednisolone": prednisoloneImage,
  "Pyrantel pamoate": pyrantelImage,
  "Praziquantel": praziquantelImage
};

function getEarliestExpiryDate(batches) {
  return batches
    .map(batch => batch.expiry_date)
    .filter(Boolean)
    .sort()[0] ?? null;
}

function Medicines() {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stockRefreshError, setStockRefreshError] = useState("");
  const [savingId, setSavingId] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [savingNewMedicine, setSavingNewMedicine] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMedicine, setNewMedicine] = useState({ name: "", purpose: "", item_type: "medicine" });
  const [newMedicineImage, setNewMedicineImage] = useState(null);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [editingMedicineImage, setEditingMedicineImage] = useState(null);
  const [removeEditingMedicineImage, setRemoveEditingMedicineImage] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [loadingBatchId, setLoadingBatchId] = useState("");
  const [batchLoadError, setBatchLoadError] = useState("");
  const [editError, setEditError] = useState("");
  const [isAdmin, setIsAdmin] = useState(() => readAccess()?.role === "admin");
  const editDialogRef = useRef(null);
  const sectionRef = useRef(null);

  useEffect(() => {
    const dialog = editDialogRef.current;
    if (!dialog) return;
    if (editingMedicine && !dialog.open) dialog.showModal();
    if (!editingMedicine && dialog.open) dialog.close();
  }, [editingMedicine]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const syncAccess = () => setIsAdmin(readAccess()?.role === "admin");
    window.addEventListener("doc-lui-access-changed", syncAccess);
    window.addEventListener("storage", syncAccess);
    return () => {
      window.removeEventListener("doc-lui-access-changed", syncAccess);
      window.removeEventListener("storage", syncAccess);
    };
  }, []);

  useEffect(() => {
    let active = true;
    let requestStarted = false;
    let requestInFlight = false;
    let initialLoadErrorMessage = "";
    let observer = null;
    const refreshMedicines = async (initialLoad = false) => {
      if (!active || requestInFlight) return;
      requestInFlight = true;
      try {
        const items = await fetchMedicines();
        if (active) {
          setMedicines(items);
          setStockRefreshError("");
          if (initialLoadErrorMessage) {
            const previousError = initialLoadErrorMessage;
            setError(current => current === previousError ? "" : current);
            initialLoadErrorMessage = "";
          }
        }
      } catch (loadError) {
        if (active && initialLoad) {
          initialLoadErrorMessage = `Unable to load medicines: ${loadError.message}`;
          setError(initialLoadErrorMessage);
        } else if (active) {
          setStockRefreshError(`Unable to refresh available stock: ${loadError.message}`);
        }
      } finally {
        requestInFlight = false;
      }
    };
    const loadMedicines = () => {
      if (requestStarted) return;
      requestStarted = true;
      const skeletonMinimum = new Promise(resolve => window.setTimeout(resolve, 500));
      Promise.all([refreshMedicines(true), skeletonMinimum])
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    const refreshWhenVisible = () => {
      if (requestStarted && document.visibilityState === "visible") {
        refreshMedicines();
      }
    };
    const refreshTimer = window.setInterval(refreshWhenVisible, 30000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const cleanup = () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      if (observer) observer.disconnect();
    };

    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) {
      loadMedicines();
      return cleanup;
    }

    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        loadMedicines();
      }
    });
    observer.observe(section);

    return cleanup;
  }, []);

  const changeAvailability = async (medicine, availability) => {
    setSavingId(medicine.id);
    setError("");
    setNotice("");
    try {
      const savedMedicine = await updateMedicineAvailability(medicine.id, availability);
      setMedicines(current => current.map(item => item.id === savedMedicine.id
        ? { ...item, ...savedMedicine, image_path: item.image_path ?? "" }
        : item
      ));
      setNotice(`${savedMedicine.name} marked ${availability === "available" ? "available" : "not available"}.`);
    } catch (saveError) {
      setError(`Unable to update availability: ${saveError.message}`);
    } finally {
      setSavingId("");
    }
  };

  const addMedicine = async event => {
    event.preventDefault();
    setSavingNewMedicine(true);
    setError("");
    setNotice("");
    try {
      const createdMedicine = await createMedicine({ ...newMedicine, imageFile: newMedicineImage });
      setMedicines(current => [...current, createdMedicine].sort((a, b) =>
        (a.display_order ?? 0) - (b.display_order ?? 0) || a.name.localeCompare(b.name)
      ));
      setNewMedicine({ name: "", purpose: "", item_type: "medicine" });
      setNewMedicineImage(null);
      setShowAddForm(false);
      setNotice(`${createdMedicine.name} added.`);
    } catch (saveError) {
      setError(`Unable to add medicine: ${saveError.message}`);
    } finally {
      setSavingNewMedicine(false);
    }
  };

  const removeMedicine = medicine => {
    setPendingDelete(medicine);
    setDeleteError("");
  };

  const confirmDeleteMedicine = async () => {
    if (!pendingDelete || deletingId) return;
    const medicine = pendingDelete;
    setDeletingId(medicine.id);
    setDeleteError("");
    setError("");
    setNotice("");
    try {
      const cleanupError = await deleteMedicine(medicine.id);
      setMedicines(current => current.filter(item => item.id !== medicine.id));
      setPendingDelete(null);
      if (cleanupError) {
        setError(`${medicine.name} was deleted, but its image could not be removed: ${cleanupError}`);
      } else {
        setNotice(`${medicine.name} deleted.`);
      }
    } catch (deleteError) {
      setDeleteError(`Unable to delete medicine: ${deleteError.message}`);
    } finally {
      setDeletingId("");
    }
  };

  const beginEditMedicine = async medicine => {
    setEditingMedicineImage(null);
    setRemoveEditingMedicineImage(false);
    setEditingMedicine({
      id: medicine.id,
      name: medicine.name,
      purpose: medicine.purpose,
      item_type: medicine.item_type ?? "medicine",
      image_path: medicine.image_path ?? "",
      image_preview: medicine.image_path
        ? getCatalogImageUrl(medicine.image_path)
        : medicineImages[medicine.name] ?? "",
      batches: []
    });
    setError("");
    setNotice("");
    setBatchLoadError("");
    setEditError("");
    setLoadingBatchId(medicine.id);
    try {
      const batches = await fetchMedicineBatches(medicine.id);
      setEditingMedicine(current => current?.id === medicine.id
        ? {
          ...current,
          batches: batches.map(batch => ({
            ...batch,
            batch_code: batch.batch_code ?? "",
            original_batch_code: batch.batch_code ?? "",
            expiry_date: batch.expiry_date ?? "",
            original_expiry_date: batch.expiry_date ?? ""
          }))
        }
        : current
      );
    } catch (loadError) {
      setBatchLoadError(`Unable to load stocked batch expiry dates: ${loadError.message}`);
    } finally {
      setLoadingBatchId(current => current === medicine.id ? "" : current);
    }
  };

  const cancelMedicineEdit = () => {
    if (savingEdit || loadingBatchId) return;
    setEditingMedicine(null);
    setEditingMedicineImage(null);
    setRemoveEditingMedicineImage(false);
    setBatchLoadError("");
    setEditError("");
  };

  const saveMedicineEdit = async event => {
    event.preventDefault();
    if (!editingMedicine) return;
    setSavingEdit(true);
    setError("");
    setNotice("");
    setEditError("");
    try {
      const changedBatches = editingMedicine.batches.filter(batch =>
        (batch.batch_code ?? "") !== (batch.original_batch_code ?? "")
        || (batch.expiry_date ?? "") !== (batch.original_expiry_date ?? "")
      );
      for (const batch of changedBatches) {
        const savedBatch = await updateMedicineBatch(
          editingMedicine.id,
          batch.id,
          { batchCode: batch.batch_code, expiryDate: batch.expiry_date }
        );
        setEditingMedicine(current => current?.id === editingMedicine.id
          ? {
            ...current,
            batches: current.batches.map(item => item.id === savedBatch.id
              ? {
                ...item,
                batch_code: savedBatch.batch_code ?? "",
                original_batch_code: savedBatch.batch_code ?? "",
                expiry_date: savedBatch.expiry_date ?? "",
                original_expiry_date: savedBatch.expiry_date ?? ""
              }
              : item
            )
          }
          : current
        );
      }
      const oldImagePath = editingMedicine.image_path;
      let nextImagePath = removeEditingMedicineImage ? "none" : oldImagePath;
      if (editingMedicineImage) {
        nextImagePath = await uploadCatalogImage(editingMedicineImage, "medicines");
      }
      let saved;
      try {
        saved = await updateMedicine(editingMedicine.id, {
          ...editingMedicine,
          image_path: nextImagePath
        });
      } catch (saveError) {
        if (nextImagePath !== oldImagePath) {
          await removeCatalogImage(nextImagePath).catch(() => {});
        }
        throw saveError;
      }
      if (oldImagePath && oldImagePath !== nextImagePath) {
        await removeCatalogImage(oldImagePath).catch(() => {});
      }
      setMedicines(current => current.map(item => item.id === saved.id
        ? {
          ...item,
          ...saved,
          next_expiry_date: getEarliestExpiryDate(editingMedicine.batches)
        }
        : item
      ));
      setEditingMedicine(null);
      setEditingMedicineImage(null);
      setRemoveEditingMedicineImage(false);
      setNotice(`${saved.name} updated.`);
    } catch (saveError) {
      setEditError(`Unable to update medicine: ${saveError.message}`);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <section ref={sectionRef} id="medicines" className="medicines-page mx-auto w-full max-w-6xl px-5 py-10" aria-busy={loading}>
      <div className="catalog-heading">
        <header className="medicines-heading">
          <p className="medicines-eyebrow text-xs font-black uppercase tracking-[.2em]">
            {isAdmin ? "Clinic inventory" : "For your pet's care"}
          </p>
          <h2 className="medicines-title mt-2 text-3xl font-black">Veterinary medicines</h2>
          <p className="medicines-intro mt-3 max-w-3xl text-sm leading-6">
            Browse common medicines used in veterinary care, their current stock, and the next recorded expiry date. Medicines are provided only as part of veterinary care; please consult a veterinarian for advice specific to your pet.
          </p>
        </header>
        {isAdmin && (
          <button
            className="catalog-add-button"
            type="button"
            aria-expanded={showAddForm}
            onClick={() => setShowAddForm(value => !value)}
          >
            {showAddForm ? "Cancel" : "Add medicine"}
          </button>
        )}
      </div>

      {isAdmin && showAddForm && (
        <form className="catalog-add-form mt-5" onSubmit={addMedicine}>
          <h2 className="catalog-form-title">Add a medicine</h2>
          <div className="catalog-form-grid">
            <label>
              Medicine name
              <input
                required
                maxLength={120}
                value={newMedicine.name}
                onChange={event => setNewMedicine(current => ({ ...current, name: event.target.value }))}
              />
            </label>
            <label>
              Item type
              <select
                value={newMedicine.item_type}
                onChange={event => setNewMedicine(current => ({ ...current, item_type: event.target.value }))}
              >
                <option value="medicine">Medicine</option>
                <option value="vaccine">Vaccine</option>
                <option value="supply">Supply</option>
              </select>
            </label>
            <label className="catalog-form-wide">
              Purpose
              <textarea
                required
                rows={3}
                maxLength={1000}
                value={newMedicine.purpose}
                onChange={event => setNewMedicine(current => ({ ...current, purpose: event.target.value }))}
              />
            </label>
            <CatalogImageInput
              id="new-medicine-image"
              label="Medicine image"
              file={newMedicineImage}
              onChange={setNewMedicineImage}
            />
          </div>
          <button className="catalog-submit-button" type="submit" disabled={savingNewMedicine}>
            {savingNewMedicine ? "Adding..." : "Add medicine"}
          </button>
        </form>
      )}

      {error && <p className="medicines-error mt-5 rounded-xl px-4 py-3 text-sm font-bold" role="alert">{error}</p>}
      {stockRefreshError && <p className="medicines-error mt-5 rounded-xl px-4 py-3 text-sm font-bold" role="alert">{stockRefreshError}</p>}
      {notice && <p className="medicines-notice mt-5 rounded-xl px-4 py-3 text-sm font-bold" role="status">{notice}</p>}

      {loading ? (
        <div className="medicines-grid mt-7" role="status" aria-label="Loading medicines">
          {Array.from({ length: 6 }, (_, index) => (
            <article className="medicine-card medicine-card-skeleton" aria-hidden="true" key={index}>
              <div className="medicine-skeleton-image skeleton-block" />
              <div className="medicine-skeleton-name skeleton-block" />
              <div className="medicine-skeleton-line skeleton-block" />
              <div className="medicine-skeleton-line medicine-skeleton-line-short skeleton-block" />
              <div className="medicine-skeleton-status skeleton-block" />
            </article>
          ))}
        </div>
      ) : (
        <div className="medicines-grid mt-7">
          {medicines.map(medicine => {
            const available = medicine.availability === "available";
            const stockQuantity = Number(medicine.client_stock_quantity ?? medicine.stock_quantity ?? 0);
            const displayedAvailable = available && stockQuantity > 0;
            const image = medicine.image_path === "none"
              ? ""
              : medicine.image_path
              ? getCatalogImageUrl(medicine.image_path)
              : medicineImages[medicine.name];
            return (
              <article className="medicine-card" key={medicine.id}>
                {image && (
                  <img
                    className="medicine-image"
                    src={image}
                    alt={`Packaging for ${medicine.name}`}
                    loading="lazy"
                  />
                )}
                <div className="medicine-card-heading">
                  <h2 className="medicine-name">{medicine.name}</h2>
                  <span className={`medicine-status ${displayedAvailable ? "medicine-status-available" : "medicine-status-unavailable"}`}>
                    {displayedAvailable ? "Available" : "Not available"}
                  </span>
                </div>
                <p className="medicine-purpose">{medicine.purpose}</p>
                <dl className="medicine-stock-details">
                  <div>
                    <dt>Available stock</dt>
                    <dd>{stockQuantity} {stockQuantity === 1 ? "pc" : "pcs"}</dd>
                  </div>
                  <div>
                    <dt>Expiry date</dt>
                    <dd>{medicine.next_expiry_date || "Not recorded"}</dd>
                  </div>
                </dl>
                {isAdmin && (
                  <div className="medicine-admin-control">
                    <span className="medicine-admin-label">Availability</span>
                    <div className="availability-buttons" role="group" aria-label={`${medicine.name} availability`}>
                      <button
                        className={`availability-button availability-button-available${available ? " is-selected" : ""}`}
                        type="button"
                        aria-pressed={available}
                        disabled={savingId === medicine.id}
                        onClick={() => changeAvailability(medicine, "available")}
                      >
                        Available
                      </button>
                      <button
                        className={`availability-button availability-button-unavailable${!available ? " is-selected" : ""}`}
                        type="button"
                        aria-pressed={!available}
                        disabled={savingId === medicine.id}
                        onClick={() => changeAvailability(medicine, "out_of_stock")}
                      >
                        Not available
                      </button>
                      {savingId === medicine.id && <span className="availability-saving" role="status">Saving...</span>}
                    </div>
                    <button
                      className="catalog-edit-button mt-3"
                      type="button"
                      onClick={() => beginEditMedicine(medicine)}
                    >
                      Edit medicine
                    </button>
                    <button
                      className="catalog-delete-button mt-3"
                      type="button"
                      disabled={deletingId === medicine.id || savingId === medicine.id}
                      onClick={() => removeMedicine(medicine)}
                    >
                      {deletingId === medicine.id ? "Deleting..." : "Delete medicine"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
          {medicines.length === 0 && !error && (
            <p className="medicines-empty" role="status">No medicines are listed right now.</p>
          )}
        </div>
      )}
      <dialog
        className="catalog-edit-dialog"
        ref={editDialogRef}
        aria-labelledby="medicine-edit-dialog-title"
        onCancel={event => {
          event.preventDefault();
          cancelMedicineEdit();
        }}
        onClick={event => {
          if (event.target === event.currentTarget) cancelMedicineEdit();
        }}
      >
        {editingMedicine && (
          <>
            <div className="catalog-edit-dialog-heading">
              <div>
                <p>Edit medicine</p>
                <h2 id="medicine-edit-dialog-title">{editingMedicine.name}</h2>
              </div>
              <button
                className="catalog-edit-dialog-close"
                type="button"
                aria-label="Close medicine editor"
                onClick={cancelMedicineEdit}
                disabled={savingEdit || loadingBatchId === editingMedicine.id}
              >
                ×
              </button>
            </div>
            <form className="catalog-edit-form" onSubmit={saveMedicineEdit}>
              {editError && <p className="medicines-error catalog-edit-wide rounded-xl px-3 py-2" role="alert">{editError}</p>}
              <label>
                Medicine name
                <input
                  required
                  maxLength={120}
                  value={editingMedicine.name}
                  onChange={event => setEditingMedicine(current => ({ ...current, name: event.target.value }))}
                />
              </label>
              <label>
                Item type
                <select
                  value={editingMedicine.item_type}
                  onChange={event => setEditingMedicine(current => ({ ...current, item_type: event.target.value }))}
                >
                  <option value="medicine">Medicine</option>
                  <option value="vaccine">Vaccine</option>
                  <option value="supply">Supply</option>
                </select>
              </label>
              <label className="catalog-edit-wide">
                Purpose
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={editingMedicine.purpose}
                  onChange={event => setEditingMedicine(current => ({ ...current, purpose: event.target.value }))}
                />
              </label>
              <div className="medicine-batch-expiries catalog-edit-wide">
                <strong>Expiry dates for stocked batches</strong>
                {loadingBatchId === editingMedicine.id ? (
                  <p role="status">Loading stocked batches...</p>
                ) : batchLoadError ? (
                  <p role="alert">{batchLoadError}</p>
                ) : editingMedicine.batches.length > 0 ? (
                  editingMedicine.batches.map((batch, index) => (
                    <div className="medicine-batch-row" key={batch.id}>
                      <p>{batch.batch_code ? `Batch ${batch.batch_code}` : `Batch ${index + 1}`} · {batch.quantity} {Number(batch.quantity) === 1 ? "pc" : "pcs"} in stock</p>
                      <div className="medicine-batch-fields">
                        <label>
                          Batch code
                          <input
                            type="text"
                            maxLength={80}
                            value={batch.batch_code}
                            aria-label={`Batch code for ${batch.batch_code || `batch ${index + 1}`}`}
                            disabled={savingEdit}
                            onChange={event => setEditingMedicine(current => ({
                              ...current,
                              batches: current.batches.map(item => item.id === batch.id
                                ? { ...item, batch_code: event.target.value }
                                : item
                              )
                            }))}
                          />
                        </label>
                        <label>
                          Expiry date
                          <input
                            type="date"
                            value={batch.expiry_date}
                            aria-label={`Expiry date for ${batch.batch_code || `batch ${index + 1}`}`}
                            disabled={savingEdit}
                            onChange={event => setEditingMedicine(current => ({
                              ...current,
                              batches: current.batches.map(item => item.id === batch.id
                                ? { ...item, expiry_date: event.target.value }
                                : item
                              )
                            }))}
                          />
                        </label>
                      </div>
                    </div>
                  ))
                ) : (
                  <p>No stocked batches. Add stock from Inventory &amp; dispensing to record an expiry date.</p>
                )}
              </div>
              <div className="catalog-edit-wide catalog-edit-image">
                {!editingMedicineImage && !removeEditingMedicineImage && (editingMedicine.image_preview || editingMedicine.image_path) && (
                  <div className="catalog-image-preview">
                    <img src={editingMedicine.image_preview || getCatalogImageUrl(editingMedicine.image_path)} alt={`Current image for ${editingMedicine.name}`} />
                    <button type="button" onClick={() => setRemoveEditingMedicineImage(true)}>Remove current image</button>
                  </div>
                )}
                {removeEditingMedicineImage && (
                  <p className="catalog-image-help">The current image will be removed when you save.</p>
                )}
                <CatalogImageInput
                  id={`edit-medicine-image-${editingMedicine.id}`}
                  label="Replace medicine image"
                  file={editingMedicineImage}
                  onChange={setEditingMedicineImage}
                />
              </div>
              <div className="catalog-edit-actions catalog-edit-wide">
                <button type="button" className="admin-secondary-button" onClick={cancelMedicineEdit} disabled={savingEdit || loadingBatchId === editingMedicine.id}>Cancel</button>
                <button type="submit" className="catalog-submit-button" disabled={savingEdit || loadingBatchId === editingMedicine.id}>{savingEdit ? "Saving..." : "Save changes"}</button>
              </div>
            </form>
          </>
        )}
      </dialog>
      <CatalogDeleteDialog
        open={Boolean(pendingDelete)}
        itemType="medicine"
        itemName={pendingDelete?.name ?? ""}
        deleting={Boolean(deletingId)}
        error={deleteError}
        onCancel={() => {
          if (deletingId) return;
          setPendingDelete(null);
          setDeleteError("");
        }}
        onConfirm={confirmDeleteMedicine}
      />
    </section>
  );
}

export default Medicines;
