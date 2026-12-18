import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { readAccess } from "../access";
import cat from "../../assets/cat.jpg";
import dog from "../../assets/dog.jpg";
import logo from "../../assets/logo.jpg";

const slides = [
  { image: cat, imageAlt: "Cat receiving veterinary care" },
  { image: dog, imageAlt: "Puppy receiving gentle care" },
  { image: logo, imageAlt: "Doc Lui veterinary clinic logo" }
];

function Hero() {
  const [current, setCurrent] = useState(0);
  const location = useLocation();
  const slide = slides[current];
  const isAdmin = readAccess()?.role === "admin";

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrent(value => (value + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  const move = step => {
    setCurrent(value => (value + step + slides.length) % slides.length);
  };

  return (
    <section className="hero-section" id="home">
      <div className="hero-copy">
        <h1>Healthy pets.<br /><span>Happy families.</span></h1>
        <p>Trusted veterinary care, surgery, diagnostics, and grooming for your beloved companions.</p>
        {!isAdmin && (
          <Link
            className="primary-button"
            to="/booking.html"
            state={{ backgroundLocation: location }}
          >
            Book a Visit
          </Link>
        )}

        <div className="carousel-controls">
          <button type="button" onClick={() => move(-1)} aria-label="Previous slide">←</button>
          <span>{String(current + 1).padStart(2, "0")} / 03</span>
          <button type="button" onClick={() => move(1)} aria-label="Next slide">→</button>
          <div className="carousel-dots">
            {slides.map((item, index) => (
              <button
                key={item.imageAlt}
                type="button"
                className={index === current ? "active" : ""}
                onClick={() => setCurrent(index)}
                aria-label={`Show slide ${index + 1}`}
                aria-current={index === current ? "true" : undefined}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="hero-visual">
        <img key={slide.image} src={slide.image} alt={slide.imageAlt} />
      </div>
    </section>
  );
}

export default Hero;
