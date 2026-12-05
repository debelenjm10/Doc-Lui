import { useEffect, useState } from "react";
import ServiceCard from "./ServiceCard";
import { fetchServices } from "../services";

function PopularServices() {
  const [availableServices, setAvailableServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetchServices()
      .then(items => {
        const popular = items.filter(item =>
          item.title.toLowerCase().includes("consult")
          || item.title.toLowerCase().includes("groom")
        );
        setAvailableServices((popular.length >= 2 ? popular : items).slice(0, 2).map(item => ({
          ...item,
          summary: item.description
        })));
      })
      .catch(loadError => setError(loadError.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <section className="services-section">
        <div className="section-heading">
          <small>Our care</small>
          <h2>Popular services</h2>
        </div>
        <div className="services-grid">
          {loading && (
            <div className="popular-services-skeleton" role="status" aria-label="Loading popular services">
              {Array.from({ length: 2 }, (_, index) => (
                <article className="popular-service-skeleton" aria-hidden="true" key={index}>
                  <div className="popular-skeleton-image skeleton-block" />
                  <div className="popular-skeleton-content">
                    <div className="popular-skeleton-title skeleton-block" />
                    <div className="popular-skeleton-line skeleton-block" />
                    <div className="popular-skeleton-line popular-skeleton-line-short skeleton-block" />
                  </div>
                </article>
              ))}
            </div>
          )}
          {availableServices.map(service => (
            <ServiceCard
              key={service.id ?? service.title}
              {...service}
              onSelect={() => setSelected(service)}
            />
          ))}
          {error && <p role="alert">{`Unable to load services: ${error}`}</p>}
        </div>
      </section>

      {selected && (
        <div
          className="service-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-modal-title"
          onClick={() => setSelected(null)}
        >
          <div className="modal-card" onClick={event => event.stopPropagation()}>
            <button
              className="modal-close"
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close service preview"
            >
              ×
            </button>
            <img src={selected.image} alt={selected.title} />
            <div>
              <h3 id="service-modal-title">{selected.title}</h3>
              <p>{selected.summary}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default PopularServices;
