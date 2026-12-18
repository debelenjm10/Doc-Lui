import { useEffect, useState } from "react";
import cat from "../../assets/cat.jpg";
import { getCatalogImageUrl, isUploadedCatalogImage } from "../catalogImages";
import { DEFAULT_SITE_CONTENT, fetchSiteContent } from "../siteContent";

function Contact() {
  const [openQuestion, setOpenQuestion] = useState(null);
  const [content, setContent] = useState(DEFAULT_SITE_CONTENT);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    fetchSiteContent()
      .then(siteContent => {
        if (active) setContent(siteContent);
      })
      .catch(error => {
        if (active) setLoadError(`Unable to load current clinic information: ${error.message}`);
      });
    return () => {
      active = false;
    };
  }, []);

  const { contact, faqs } = content;
  const contactImage = contact.image_path === "none"
    ? cat
    : isUploadedCatalogImage(contact.image_path)
      ? getCatalogImageUrl(contact.image_path)
      : cat;

  return (
    <section id="contact" className="mx-auto max-w-6xl px-5 py-10">
      {loadError && <p className="admin-error mb-5" role="alert">{loadError}</p>}
      <div className="grid gap-5 lg:grid-cols-[1fr_.8fr]">
        <section className="contact-card overflow-hidden rounded-[2rem] bg-green-800 text-white soft-shadow">
          <div className="grid sm:grid-cols-2">
            <img className="h-64 w-full object-cover sm:h-full" src={contactImage} alt="Clinic" />
            <div className="p-7">
              <p className="text-xs font-black uppercase tracking-[.2em] text-green-200">{contact.eyebrow}</p>
              <h1 className="mt-2 text-3xl font-black">{contact.heading}</h1>
              <div className="mt-6 space-y-4 text-sm">
                <div>
                  <p className="font-bold text-green-200">Address</p>
                  <p className="mt-1 whitespace-pre-line">{contact.naga_address}</p>
                </div>
                <div>
                  <p className="mt-1 whitespace-pre-line">{contact.sipocot_address}</p>
                </div>
                <div>
                  <p className="font-bold text-green-200">Contact</p>
                  <p className="mt-1 whitespace-pre-line">{[contact.phone, contact.clinic_name].filter(Boolean).join("\n")}</p>
                </div>
                <div>
                  <p className="font-bold text-green-200">Business hours</p>
                  <p className="mt-1 whitespace-pre-line">{contact.business_hours}</p>
                </div>
                {contact.veterinarian && <div>
                  <p className="font-bold text-green-200">Owner / Veterinarian</p>
                  <p className="mt-1">{contact.veterinarian}</p>
                </div>}
              </div>
            </div>
          </div>
        </section>

        <aside className="contact-faq rounded-[2rem] p-7 soft-shadow">
          <h2 className="contact-faq-title text-xl font-black">Frequently asked questions</h2>
          <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
            {faqs.map(({ id, question, answer }) => {
              const isOpen = openQuestion === id;
              return (
                <div key={id}>
                  <button
                    className="contact-faq-question flex w-full items-center justify-between py-4 text-left text-sm font-bold"
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenQuestion(isOpen ? null : id)}
                  >
                    {question}
                    <span className="contact-faq-icon" aria-hidden="true">{isOpen ? "▲" : "▼"}</span>
                  </button>
                  {isOpen && <p className="contact-faq-answer pb-4 text-sm leading-6">{answer}</p>}
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}

export default Contact;
