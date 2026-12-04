import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { fetchServices } from "../services";

function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const location = useLocation();

  useEffect(() => {
    fetchServices()
      .then(setServices)
      .catch(loadError => setError(loadError.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section id="services" className="services-page mx-auto max-w-6xl px-5 py-10">
      <div>
        <p className="services-eyebrow text-xs font-black uppercase tracking-[.2em]">What we do</p>
        <h1 className="services-title mt-2 text-3xl font-black">Clinic &amp; grooming services</h1>
      </div>

      <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {loading && <p className="service-page-empty text-sm md:col-span-2 lg:col-span-4" role="status">Loading services...</p>}
        {error && <p className="service-page-empty text-sm md:col-span-2 lg:col-span-4" role="alert">{`Unable to load services: ${error}`}</p>}
        {services.map(service => (
          <article
            className="service-page-card overflow-hidden rounded-2xl soft-shadow"
            key={service.id}
          >
            <img className="h-44 w-full object-cover" src={service.image} alt={service.title} />
            <div className="p-5">
              <span className="service-page-category text-xs font-bold">{service.category}</span>
              <h2 className="service-page-title mt-1 text-lg font-black">{service.title}</h2>
              <p className="service-page-description mt-2 text-sm leading-6">{service.description}</p>
              <Link
                className="service-page-link mt-4 inline-block rounded-lg px-4 py-2 text-sm font-bold"
                to={`/booking.html?service=${encodeURIComponent(service.title)}`}
                state={{ backgroundLocation: location, activeSection: "services" }}
              >
                Book this service
              </Link>
            </div>
          </article>
        ))}
        {!loading && !error && services.length === 0 && (
          <p className="service-page-empty text-sm md:col-span-2 lg:col-span-4" role="status">
            No services are available right now.
          </p>
        )}
      </div>
    </section>
  );
}

export default Services;
