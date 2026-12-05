import { useEffect, useRef, useState } from "react";
import { readAccess } from "../access";
import CatalogDeleteDialog from "../components/CatalogDeleteDialog";
import CatalogImageInput from "../components/CatalogImageInput";
import { getCatalogImageUrl } from "../catalogImages";
import { createMedicine, deleteMedicine, fetchMedicines, updateMedicineAvailability } from "../medicines";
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

function Medicines() {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [savingNewMedicine, setSavingNewMedicine] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMedicine, setNewMedicine] = useState({ name: "", purpose: "" });
  const [newMedicineImage, setNewMedicineImage] = useState(null);
  const [isAdmin, setIsAdmin] = useState(() => readAccess()?.role === "admin");
  const sectionRef = useRef(null);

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
    const loadMedicines = () => {
      if (requestStarted) return;
      requestStarted = true;
      const skeletonMinimum = new Promise(resolve => window.setTimeout(resolve, 500));
      Promise.all([fetchMedicines(), skeletonMinimum])
        .then(([items]) => {
          if (active) setMedicines(items);
        })
        .catch(loadError => {
          if (active) setError(loadError.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) {
      loadMedicines();
      return () => {
        active = false;
      };
    }

    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        loadMedicines();
      }
    });
    observer.observe(section);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, []);

  const changeAvailability = async (medicine, availability) => {
    setSavingId(medicine.id);
    setError("");
    setNotice("");
    try {
      const savedMedicine = await updateMedicineAvailability(medicine.id, availability);
      setMedicines(current => current.map(item => item.id === savedMedicine.id
        ? { ...savedMedicine, image_path: item.image_path ?? "" }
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
      setNewMedicine({ name: "", purpose: "" });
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

  return (
    <section ref={sectionRef} id="medicines" className="medicines-page mx-auto w-full max-w-6xl px-5 py-10" aria-busy={loading}>
      <div className="catalog-heading">
        <header className="medicines-heading">
          <p className="medicines-eyebrow text-xs font-black uppercase tracking-[.2em]">
            {isAdmin ? "Clinic inventory" : "For your pet's care"}
          </p>
          <h2 className="medicines-title mt-2 text-3xl font-black">Veterinary medicines</h2>
          <p className="medicines-intro mt-3 max-w-3xl text-sm leading-6">
            Browse common medicines used in veterinary care and their general purposes. Medicines are provided only as part of veterinary care; please consult a veterinarian for advice specific to your pet.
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
            const image = medicine.image_path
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
                  <span className={`medicine-status ${available ? "medicine-status-available" : "medicine-status-unavailable"}`}>
                    {available ? "Available" : "Not available"}
                  </span>
                </div>
                <p className="medicine-purpose">{medicine.purpose}</p>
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
