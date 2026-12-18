import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { readAccess } from "../access";
import CatalogDeleteDialog from "../components/CatalogDeleteDialog";
import CatalogImageInput from "../components/CatalogImageInput";
import { getCatalogImageUrl, removeCatalogImage, uploadCatalogImage } from "../catalogImages";
import { createService, deleteService, fetchServices, updateServiceAvailability, updateService } from "../services";

function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingId, setSavingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [savingNewService, setSavingNewService] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newService, setNewService] = useState({ title: "", category: "", description: "" });
  const [newServiceImage, setNewServiceImage] = useState(null);
  const [editingService, setEditingService] = useState(null);
  const [editingServiceImage, setEditingServiceImage] = useState(null);
  const [removeEditingServiceImage, setRemoveEditingServiceImage] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");
  const [isAdmin, setIsAdmin] = useState(() => readAccess()?.role === "admin");
  const editDialogRef = useRef(null);
  const sectionRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const dialog = editDialogRef.current;
    if (!dialog) return;
    if (editingService && !dialog.open) dialog.showModal();
    if (!editingService && dialog.open) dialog.close();
  }, [editingService]);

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
    setLoading(true);
    setError("");

    const loadServices = () => {
      if (requestStarted) return;
      requestStarted = true;
      const skeletonMinimum = new Promise(resolve => window.setTimeout(resolve, 500));
      Promise.all([fetchServices({ includeInactive: true }), skeletonMinimum])
        .then(([items]) => {
          if (active) setServices(items);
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
      loadServices();
      return () => {
        active = false;
      };
    }

    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        loadServices();
      }
    });
    observer.observe(section);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [isAdmin]);

  const changeAvailability = async (service, isActive) => {
    setSavingId(service.id);
    setError("");
    setNotice("");
    try {
      const savedService = await updateServiceAvailability(service.id, isActive);
      setServices(current => current.map(item => item.id === savedService.id ? savedService : item));
      setNotice(`${savedService.title} marked ${isActive ? "available" : "not available"}.`);
    } catch (saveError) {
      setError(`Unable to update service availability: ${saveError.message}`);
    } finally {
      setSavingId("");
    }
  };

  const addService = async event => {
    event.preventDefault();
    setSavingNewService(true);
    setError("");
    setNotice("");
    try {
      const createdService = await createService({ ...newService, imageFile: newServiceImage });
      setServices(current => [...current, createdService].sort((a, b) =>
        a.display_order - b.display_order || a.title.localeCompare(b.title)
      ));
      setNewService({ title: "", category: "", description: "" });
      setNewServiceImage(null);
      setShowAddForm(false);
      setNotice(`${createdService.title} added.`);
    } catch (saveError) {
      setError(`Unable to add service: ${saveError.message}`);
    } finally {
      setSavingNewService(false);
    }
  };

  const removeService = service => {
    setPendingDelete(service);
    setDeleteError("");
  };

  const confirmDeleteService = async () => {
    if (!pendingDelete || deletingId) return;
    const service = pendingDelete;
    setDeletingId(service.id);
    setDeleteError("");
    setError("");
    setNotice("");
    try {
      const cleanupError = await deleteService(service.id);
      setServices(current => current.filter(item => item.id !== service.id));
      setPendingDelete(null);
      if (cleanupError) {
        setError(`${service.title} was deleted, but its image could not be removed: ${cleanupError}`);
      } else {
        setNotice(`${service.title} deleted.`);
      }
    } catch (deleteError) {
      setDeleteError(`Unable to delete service: ${deleteError.message}`);
    } finally {
      setDeletingId("");
    }
  };

  const beginEditService = service => {
    setEditingServiceImage(null);
    setRemoveEditingServiceImage(false);
    setEditingService({
      id: service.id,
      title: service.title,
      category: service.category,
      description: service.description,
      image_path: service.image_path ?? "",
      image_preview: service.image ?? ""
    });
    setError("");
    setNotice("");
    setEditError("");
  };

  const cancelServiceEdit = () => {
    if (savingEdit) return;
    setEditingService(null);
    setEditingServiceImage(null);
    setRemoveEditingServiceImage(false);
    setEditError("");
  };

  const saveServiceEdit = async event => {
    event.preventDefault();
    if (!editingService) return;
    setSavingEdit(true);
    setError("");
    setNotice("");
    setEditError("");
    try {
      const oldImagePath = editingService.image_path;
      let nextImagePath = removeEditingServiceImage ? "none" : oldImagePath;
      if (editingServiceImage) {
        nextImagePath = await uploadCatalogImage(editingServiceImage, "services");
      }
      let saved;
      try {
        saved = await updateService(editingService.id, {
          ...editingService,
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
      setServices(current => current.map(item => item.id === saved.id
        ? { ...item, ...saved }
        : item
      ));
      setEditingService(null);
      setEditingServiceImage(null);
      setRemoveEditingServiceImage(false);
      setNotice(`${saved.title} updated.`);
    } catch (saveError) {
      setEditError(`Unable to update service: ${saveError.message}`);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <section ref={sectionRef} id="services" className="services-page mx-auto max-w-6xl px-5 py-10" aria-busy={loading}>
      <div className="catalog-heading">
        <div>
          <p className="services-eyebrow text-xs font-black uppercase tracking-[.2em]">What we do</p>
          <h1 className="services-title mt-2 text-3xl font-black">Clinic &amp; grooming services</h1>
        </div>
        {isAdmin && (
          <button
            className="catalog-add-button"
            type="button"
            aria-expanded={showAddForm}
            onClick={() => setShowAddForm(value => !value)}
          >
            {showAddForm ? "Cancel" : "Add service"}
          </button>
        )}
      </div>

      {isAdmin && showAddForm && (
        <form className="catalog-add-form mt-5" onSubmit={addService}>
          <h2 className="catalog-form-title">Add a service</h2>
          <div className="catalog-form-grid">
            <label>
              Service name
              <input
                required
                maxLength={120}
                value={newService.title}
                onChange={event => setNewService(current => ({ ...current, title: event.target.value }))}
              />
            </label>
            <label>
              Category
              <input
                required
                maxLength={80}
                value={newService.category}
                onChange={event => setNewService(current => ({ ...current, category: event.target.value }))}
              />
            </label>
            <label className="catalog-form-wide">
              Description
              <textarea
                required
                rows={3}
                maxLength={1000}
                value={newService.description}
                onChange={event => setNewService(current => ({ ...current, description: event.target.value }))}
              />
            </label>
            <CatalogImageInput
              id="new-service-image"
              label="Service image"
              file={newServiceImage}
              onChange={setNewServiceImage}
            />
          </div>
          <button className="catalog-submit-button" type="submit" disabled={savingNewService}>
            {savingNewService ? "Adding..." : "Add service"}
          </button>
        </form>
      )}

      {error && <p className="service-page-empty mt-5 text-sm" role="alert">{`Unable to load services: ${error}`}</p>}
      {notice && <p className="service-page-notice mt-5 rounded-xl px-4 py-3 text-sm font-bold" role="status">{notice}</p>}

      <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {loading && (
          <div className="service-skeleton-grid md:col-span-2 lg:col-span-4" role="status" aria-label="Loading services">
            {Array.from({ length: 4 }, (_, index) => (
              <article className="service-page-skeleton" aria-hidden="true" key={index}>
                <div className="service-skeleton-image skeleton-block" />
                <div className="service-skeleton-content">
                  <div className="service-skeleton-category skeleton-block" />
                  <div className="service-skeleton-title skeleton-block" />
                  <div className="service-skeleton-line skeleton-block" />
                  <div className="service-skeleton-line service-skeleton-line-short skeleton-block" />
                  <div className="service-skeleton-button skeleton-block" />
                </div>
              </article>
            ))}
          </div>
        )}
        {!loading && services.map(service => (
          <article
            className="service-page-card overflow-hidden rounded-2xl soft-shadow"
            key={service.id}
          >
            <img className="h-44 w-full object-cover" src={service.image} alt={service.title} />
            <div className="service-page-card-content p-5">
              <span className="service-page-category text-xs font-bold">{service.category}</span>
              <div className="service-page-card-heading mt-1">
                <h2 className="service-page-title text-lg font-black">{service.title}</h2>
                {!service.is_active && !isAdmin && (
                  <span className="service-page-status">Not available</span>
                )}
              </div>
              <p className="service-page-description mt-2 text-sm leading-6">{service.description}</p>
              {isAdmin ? (
                <div className="service-admin-control mt-4">
                  <span className="service-admin-label">Availability</span>
                  <div className="availability-buttons" role="group" aria-label={`${service.title} availability`}>
                    <button
                      className={`availability-button availability-button-available${service.is_active ? " is-selected" : ""}`}
                      type="button"
                      aria-pressed={service.is_active}
                      disabled={savingId === service.id}
                      onClick={() => changeAvailability(service, true)}
                    >
                      Available
                    </button>
                    <button
                      className={`availability-button availability-button-unavailable${!service.is_active ? " is-selected" : ""}`}
                      type="button"
                      aria-pressed={!service.is_active}
                      disabled={savingId === service.id}
                      onClick={() => changeAvailability(service, false)}
                    >
                      Not available
                    </button>
                    {savingId === service.id && <span className="availability-saving" role="status">Saving...</span>}
                  </div>
                  <button
                    className="catalog-edit-button mt-3"
                    type="button"
                    onClick={() => beginEditService(service)}
                  >
                    Edit service
                  </button>
                  <button
                    className="catalog-delete-button mt-3"
                    type="button"
                    disabled={deletingId === service.id || savingId === service.id}
                    onClick={() => removeService(service)}
                  >
                    {deletingId === service.id ? "Deleting..." : "Delete service"}
                  </button>
                </div>
              ) : service.is_active ? (
                <Link
                  className="service-page-link mt-4 inline-block rounded-lg px-4 py-2 text-sm font-bold"
                  to={`/booking.html?service=${encodeURIComponent(service.title)}`}
                  state={{ backgroundLocation: location, activeSection: "services" }}
                >
                  Book this service
                </Link>
              ) : (
                <div className="service-unavailable mt-4">
                  <button
                    className="service-page-link service-page-link-disabled inline-block rounded-lg px-4 py-2 text-sm font-bold"
                    type="button"
                    disabled
                    aria-disabled="true"
                  >
                    Book this service
                  </button>
                </div>
              )}
            </div>
          </article>
        ))}
        {!loading && !error && services.length === 0 && (
          <p className="service-page-empty text-sm md:col-span-2 lg:col-span-4" role="status">
            No services are available right now.
          </p>
        )}
      </div>
      <dialog
        className="catalog-edit-dialog"
        ref={editDialogRef}
        aria-labelledby="service-edit-dialog-title"
        onCancel={event => {
          event.preventDefault();
          cancelServiceEdit();
        }}
        onClick={event => {
          if (event.target === event.currentTarget) cancelServiceEdit();
        }}
      >
        {editingService && (
          <>
            <div className="catalog-edit-dialog-heading">
              <div>
                <p>Edit service</p>
                <h2 id="service-edit-dialog-title">{editingService.title}</h2>
              </div>
              <button
                className="catalog-edit-dialog-close"
                type="button"
                aria-label="Close service editor"
                onClick={cancelServiceEdit}
                disabled={savingEdit}
              >
                ×
              </button>
            </div>
            <form className="catalog-edit-form" onSubmit={saveServiceEdit}>
              {editError && <p className="medicines-error catalog-edit-wide rounded-xl px-3 py-2" role="alert">{editError}</p>}
              <label>
                Service name
                <input
                  required
                  maxLength={120}
                  value={editingService.title}
                  onChange={event => setEditingService(current => ({ ...current, title: event.target.value }))}
                />
              </label>
              <label>
                Category
                <input
                  required
                  maxLength={80}
                  value={editingService.category}
                  onChange={event => setEditingService(current => ({ ...current, category: event.target.value }))}
                />
              </label>
              <label className="catalog-edit-wide">
                Description
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={editingService.description}
                  onChange={event => setEditingService(current => ({ ...current, description: event.target.value }))}
                />
              </label>
              <div className="catalog-edit-wide catalog-edit-image">
                {!editingServiceImage && !removeEditingServiceImage && (editingService.image_preview || editingService.image_path) && (
                  <div className="catalog-image-preview">
                    <img src={editingService.image_preview || getCatalogImageUrl(editingService.image_path)} alt={`Current image for ${editingService.title}`} />
                    <button type="button" onClick={() => setRemoveEditingServiceImage(true)}>Remove current image</button>
                  </div>
                )}
                {removeEditingServiceImage && (
                  <p className="catalog-image-help">The current image will be removed when you save.</p>
                )}
                <CatalogImageInput
                  id={`edit-service-image-${editingService.id}`}
                  label="Replace service image"
                  file={editingServiceImage}
                  onChange={setEditingServiceImage}
                />
              </div>
              <div className="catalog-edit-actions catalog-edit-wide">
                <button type="button" className="admin-secondary-button" onClick={cancelServiceEdit} disabled={savingEdit}>Cancel</button>
                <button type="submit" className="catalog-submit-button" disabled={savingEdit}>{savingEdit ? "Saving..." : "Save changes"}</button>
              </div>
            </form>
          </>
        )}
      </dialog>
      <CatalogDeleteDialog
        open={Boolean(pendingDelete)}
        itemType="service"
        itemName={pendingDelete?.title ?? ""}
        deleting={Boolean(deletingId)}
        error={deleteError}
        onCancel={() => {
          if (deletingId) return;
          setPendingDelete(null);
          setDeleteError("");
        }}
        onConfirm={confirmDeleteService}
      />
    </section>
  );
}

export default Services;
