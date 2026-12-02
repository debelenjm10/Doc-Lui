import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchServices } from "../services";

function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchServices()
      .then(setServices)
      .catch(loadError => setError(loadError.message))
      .finally(() => setLoading(false));
  }, []);

  const visibleServices = services.filter(service =>
    `${service.category} ${service.title} ${service.description}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main className="services-page mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="services-eyebrow text-xs font-black uppercase tracking-[.2em]">What we do</p>
          <h1 className="services-title mt-2 text-3xl font-black">Clinic &amp; grooming services</h1>
        </div>
        <label className="relative block w-full sm:w-72">
          <span className="absolute left-3 top-3 text-slate-400" aria-hidden="true">⌕</span>
          <input
            className="services-search w-full rounded-xl border py-2.5 pl-9 pr-3 text-sm outline-none focus:border-green-500"
            placeholder="Search services"
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </label>
      </div>

      <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {loading && <p className="service-page-empty text-sm md:col-span-2 lg:col-span-4" role="status">Loading services...</p>}
        {error && <p className="service-page-empty text-sm md:col-span-2 lg:col-span-4" role="alert">{`Unable to load services: ${error}`}</p>}
        {visibleServices.map(service => (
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
              >
                Book this service
              </Link>
            </div>
          </article>
        ))}
        {!loading && !error && visibleServices.length === 0 && (
          <p className="service-page-empty text-sm md:col-span-2 lg:col-span-4" role="status">
            No services match your search.
          </p>
        )}
      </div>
    </main>
  );
}

export default Services;
