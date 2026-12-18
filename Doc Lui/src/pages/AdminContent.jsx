import { useEffect, useState } from "react";
import cat from "../../assets/cat.jpg";
import CatalogImageInput from "../components/CatalogImageInput";
import {
  getCatalogImageUrl,
  isUploadedCatalogImage,
  removeCatalogImage,
  uploadCatalogImage
} from "../catalogImages";
import {
  createFaq,
  DEFAULT_SITE_CONTENT,
  deleteFaq,
  fetchSiteContent,
  saveContactContent,
  updateFaq
} from "../siteContent";

const emptyFaq = { question: "", answer: "" };

function AdminContent() {
  const [contact, setContact] = useState(DEFAULT_SITE_CONTENT.contact);
  const [faqs, setFaqs] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [faqForm, setFaqForm] = useState(emptyFaq);
  const [editingFaqId, setEditingFaqId] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingContact, setSavingContact] = useState(false);
  const [savingFaq, setSavingFaq] = useState(false);
  const [deletingFaqId, setDeletingFaqId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reload = async () => {
    const data = await fetchSiteContent();
    setContact(data.contact);
    setFaqs(data.faqs);
  };

  useEffect(() => {
    let active = true;
    fetchSiteContent()
      .then(data => {
        if (!active) return;
        setContact(data.contact);
        setFaqs(data.faqs);
      })
      .catch(loadError => {
        if (active) setError(`Unable to load website content: ${loadError.message}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveContact = async event => {
    event.preventDefault();
    setSavingContact(true);
    setError("");
    setNotice("");
    let uploadedPath = "";
    try {
      if (imageFile) uploadedPath = await uploadCatalogImage(imageFile, "contact");
      const saved = await saveContactContent({
        ...contact,
        image_path: uploadedPath || contact.image_path
      });
      setContact(saved);
      setImageFile(null);
      setNotice("Contact section updated.");
      if (contact.image_path !== saved.image_path) {
        try {
          await removeCatalogImage(contact.image_path);
        } catch (cleanupError) {
          setNotice(`Contact section saved, but the previous photo could not be removed: ${cleanupError.message}`);
        }
      }
    } catch (saveError) {
      if (uploadedPath) {
        try {
          await removeCatalogImage(uploadedPath);
        } catch (cleanupError) {
          setError(`Unable to save contact details: ${saveError.message} Uploaded photo cleanup failed: ${cleanupError.message}`);
          setSavingContact(false);
          return;
        }
      }
      setError(`Unable to save contact details: ${saveError.message}`);
    } finally {
      setSavingContact(false);
    }
  };

  const submitFaq = async event => {
    event.preventDefault();
    setSavingFaq(true);
    setError("");
    setNotice("");
    try {
      if (editingFaqId) await updateFaq(editingFaqId, faqForm);
      else await createFaq(faqForm);
      await reload();
      setFaqForm(emptyFaq);
      setEditingFaqId("");
      setNotice(editingFaqId ? "FAQ updated." : "FAQ added.");
    } catch (saveError) {
      setError(`Unable to save FAQ: ${saveError.message}`);
    } finally {
      setSavingFaq(false);
    }
  };

  const editFaq = faq => {
    setEditingFaqId(faq.id);
    setFaqForm({ question: faq.question, answer: faq.answer });
    setError("");
    setNotice("");
  };

  const removeFaq = async faq => {
    if (!window.confirm(`Delete the FAQ “${faq.question}”?`)) return;
    setDeletingFaqId(faq.id);
    setError("");
    setNotice("");
    try {
      await deleteFaq(faq.id);
      await reload();
      if (editingFaqId === faq.id) {
        setEditingFaqId("");
        setFaqForm(emptyFaq);
      }
      setNotice("FAQ deleted.");
    } catch (deleteError) {
      setError(`Unable to delete FAQ: ${deleteError.message}`);
    } finally {
      setDeletingFaqId("");
    }
  };

  const cancelFaqEdit = () => {
    setEditingFaqId("");
    setFaqForm(emptyFaq);
    setError("");
  };

  const currentImage = contact.image_path !== "none" && isUploadedCatalogImage(contact.image_path)
    ? getCatalogImageUrl(contact.image_path)
    : cat;

  return (
    <main className="admin-content-page px-5 py-8">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">PUBLIC WEBSITE</p>
          <h1>Website content</h1>
          <p>Update the contact card, photo, and frequently asked questions shown to visitors.</p>
        </div>
      </header>
      {error && <p className="admin-error mt-5" role="alert">{error}</p>}
      {notice && <p className="admin-notice mt-5" role="status">{notice}</p>}
      {loading ? (
        <p className="admin-empty mt-6">Loading website content…</p>
      ) : (
        <>
          <section className="pet-admin-panel mt-6">
            <h2>Contact section</h2>
            <div className="site-content-contact-layout mt-4">
              <form className="pet-form" onSubmit={saveContact}>
                <label>
                  Small heading
                  <input required maxLength={100} value={contact.eyebrow} onChange={event => setContact(current => ({ ...current, eyebrow: event.target.value }))} />
                </label>
                <label>
                  Main heading
                  <input required maxLength={160} value={contact.heading} onChange={event => setContact(current => ({ ...current, heading: event.target.value }))} />
                </label>
                <label className="pet-form-wide">
                  Naga branch address
                  <textarea rows={3} maxLength={500} value={contact.naga_address} onChange={event => setContact(current => ({ ...current, naga_address: event.target.value }))} />
                </label>
                <label className="pet-form-wide">
                  Sipocot branch address
                  <textarea rows={3} maxLength={500} value={contact.sipocot_address} onChange={event => setContact(current => ({ ...current, sipocot_address: event.target.value }))} />
                </label>
                <label>
                  Contact number
                  <input maxLength={100} value={contact.phone} onChange={event => setContact(current => ({ ...current, phone: event.target.value }))} />
                </label>
                <label>
                  Business hours
                  <input required maxLength={100} value={contact.business_hours} onChange={event => setContact(current => ({ ...current, business_hours: event.target.value }))} />
                </label>
                <label>
                  Clinic name
                  <input maxLength={160} value={contact.clinic_name} onChange={event => setContact(current => ({ ...current, clinic_name: event.target.value }))} />
                </label>
                <label className="pet-form-wide">
                  Owner / veterinarian
                  <input maxLength={200} value={contact.veterinarian} onChange={event => setContact(current => ({ ...current, veterinarian: event.target.value }))} />
                </label>
                <button className="admin-primary-button" type="submit" disabled={savingContact}>
                  {savingContact ? "Saving..." : "Save contact section"}
                </button>
              </form>

              <aside className="site-content-photo-panel">
                <h3>Contact photo</h3>
                {!imageFile && <img className="site-content-photo-preview" src={currentImage} alt="Current contact section" />}
                <CatalogImageInput
                  id="site-contact-photo"
                  label="Choose a replacement"
                  file={imageFile}
                  onChange={setImageFile}
                />
                {contact.image_path !== "none" && !imageFile && (
                  <button
                    className="admin-secondary-button"
                    type="button"
                    onClick={() => setContact(current => ({ ...current, image_path: "none" }))}
                  >
                    Use default photo
                  </button>
                )}
              </aside>
            </div>
          </section>

          <section className="pet-admin-panel mt-6">
            <div className="pet-panel-heading">
              <div>
                <h2>Frequently asked questions</h2>
                <p className="admin-empty mt-1">Add, edit, or remove questions displayed on the public contact page.</p>
              </div>
            </div>
            <div className="site-content-faq-layout mt-4">
              <div className="pet-history-list">
                {faqs.map(faq => (
                  <article className="pet-history-record" key={faq.id}>
                    <div className="pet-history-record-heading">
                      <strong>{faq.question}</strong>
                      <div className="pet-form-actions">
                        <button className="admin-secondary-button" type="button" onClick={() => editFaq(faq)}>Edit</button>
                        <button
                          className="admin-secondary-button"
                          type="button"
                          disabled={deletingFaqId === faq.id}
                          onClick={() => removeFaq(faq)}
                        >
                          {deletingFaqId === faq.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                    <p>{faq.answer}</p>
                  </article>
                ))}
                {faqs.length === 0 && <p className="admin-empty">No FAQs have been added yet.</p>}
              </div>
              <form className="pet-form site-content-faq-form" onSubmit={submitFaq}>
                <h3 className="pet-form-wide">{editingFaqId ? "Edit FAQ" : "Add FAQ"}</h3>
                <label className="pet-form-wide">
                  Question
                  <input required maxLength={500} value={faqForm.question} onChange={event => setFaqForm(current => ({ ...current, question: event.target.value }))} />
                </label>
                <label className="pet-form-wide">
                  Answer
                  <textarea required rows={5} maxLength={3000} value={faqForm.answer} onChange={event => setFaqForm(current => ({ ...current, answer: event.target.value }))} />
                </label>
                <div className="pet-form-actions pet-form-wide">
                  <button className="admin-primary-button" type="submit" disabled={savingFaq}>
                    {savingFaq ? "Saving..." : editingFaqId ? "Save FAQ" : "Add FAQ"}
                  </button>
                  {editingFaqId && <button className="admin-secondary-button" type="button" onClick={cancelFaqEdit} disabled={savingFaq}>Cancel</button>}
                </div>
              </form>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

export default AdminContent;
