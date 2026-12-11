
import {
  ShoppingBag,
  Target,
  Eye,
  Heart,
  ShieldCheck,
  Truck,
  Headphones,
  Sparkles,
  ArrowRight,
} from "lucide-react";

import Navbar from "../../components/Navbar/Navbar";
import "./about.css";

const About = () => {
  const values = [
    {
      icon: <ShieldCheck />,
      title: "Quality First",
      description:
        "We focus on offering quality products that bring value and satisfaction to every customer.",
    },
    {
      icon: <Heart />,
      title: "Customer Happiness",
      description:
        "Customer satisfaction is at the heart of everything we do. Your trust matters to us.",
    },
    {
      icon: <Truck />,
      title: "Reliable Delivery",
      description:
        "We aim to make your shopping experience smooth with a reliable and convenient delivery process.",
    },
    {
      icon: <Headphones />,
      title: "Customer Support",
      description:
        "We believe in providing helpful support and making every shopping journey easier.",
    },
  ];

  return (
    <div className="about-page">
      <Navbar />

      <main className="about-main">
        {/* Hero Section */}
        <section className="about-hero">
          <div className="about-hero-content">
            <span className="about-tag">
              <Sparkles size={15} />
              GET TO KNOW US
            </span>

            <h1>
              Discover the Story
              <br />
              Behind <span>Nexora.</span>
            </h1>

            <p>
              More than just an online store, Nexora is about making
              shopping simple, convenient, and enjoyable. We bring
              products and people together through a better shopping
              experience.
            </p>

            <a href="#our-story" className="about-hero-link">
              Explore Our Story <ArrowRight size={18} />
            </a>
          </div>

          <div className="about-hero-visual">
            <div className="about-visual-circle">
              <div className="about-shopping-icon">
                <ShoppingBag size={76} strokeWidth={1.3} />
              </div>
              <span className="about-orbit orbit-one"></span>
              <span className="about-orbit orbit-two"></span>
            </div>

            <div className="about-floating-card">
              <Sparkles size={19} />
              <div>
                <strong>Shop Smarter</strong>
                <small>Experience Nexora</small>
              </div>
            </div>
          </div>
        </section>

        {/* Story Section */}
        <section className="about-story" id="our-story">
          <div className="about-section-label">OUR STORY</div>

          <div className="about-story-grid">
            <div>
              <h2>
                A Better Way
                <br />
                <span>To Shop.</span>
              </h2>
            </div>

            <div className="about-story-text">
              <p>
                Nexora is an e-commerce platform created with a simple
                idea: shopping should be easy, accessible, and
                convenient for everyone.
              </p>

              <p>
                We aim to bring a variety of products together in one
                place, helping customers explore their choices and
                enjoy a seamless online shopping experience.
              </p>

              <p>
                Our journey is driven by innovation, customer trust,
                and the desire to make online shopping better every
                day.
              </p>
            </div>
          </div>
        </section>

        {/* Mission and Vision */}
        <section className="about-mission">
          <div className="about-mission-card">
            <div className="about-card-icon">
              <Target size={28} />
            </div>

            <span>OUR MISSION</span>

            <h3>Making Shopping Simple.</h3>

            <p>
              Our mission is to provide a convenient and enjoyable
              online shopping experience with quality products,
              customer-focused service, and a platform people can
              trust.
            </p>
          </div>

          <div className="about-vision-card">
            <div className="about-card-icon">
              <Eye size={28} />
            </div>

            <span>OUR VISION</span>

            <h3>Creating Better Experiences.</h3>

            <p>
              Our vision is to grow into a trusted shopping destination
              where customers can discover products easily and shop
              with confidence.
            </p>
          </div>
        </section>

        {/* Values Section */}
        <section className="about-values">
          <div className="about-values-heading">
            <div className="about-section-label">WHAT WE BELIEVE IN</div>
            <h2>
              The Values That
              <br />
              <span>Drive Us.</span>
            </h2>
            <p>
              Everything we do is guided by the principles that make
              shopping better for our customers.
            </p>
          </div>

          <div className="about-values-grid">
            {values.map((item, index) => (
              <div className="about-value-card" key={index}>
                <div className="about-value-icon">{item.icon}</div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Closing Section */}
        <section className="about-closing">
          <div className="about-closing-icon">
            <ShoppingBag size={30} />
          </div>

          <h2>
            Shopping Made Better.
            <br />
            <span>That's Nexora.</span>
          </h2>

          <p>
            Thank you for being a part of our journey. We look forward
            to making every shopping experience a great one.
          </p>
        </section>

        {/* Footer */}
        <footer className="about-footer">
          <span>© {new Date().getFullYear()} Nexora. All rights reserved.</span>
          <span>Designed for a better shopping experience.</span>
        </footer>
      </main>
    </div>
  );
};

export default About;
