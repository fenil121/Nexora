
import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    ArrowUpRight,
    BadgeCheck,
    Heart,
    Leaf,
    PackageCheck,
    ShieldCheck,
    Sparkles,
    Truck,
} from "lucide-react";

import Navbar from "../../components/Navbar/Navbar";
import {
    formatPrice,
    getCategoryDestination,
    getCategoryImage,
    getCategoryLabel,
} from "../storefront/catalog_utils";
import { useCatalogData } from "../storefront/use_catalog_data";

import "./landing.css";

const benefits = [
    { icon: Truck, title: "Reliable Delivery", text: "Delivered with care" },
    { icon: ShieldCheck, title: "Secure Shopping", text: "Safe and easy checkout" },
    { icon: BadgeCheck, title: "Quality First", text: "Selected with purpose" },
    { icon: Heart, title: "Made for You", text: "A thoughtful experience" },
];

const occasions = [
    { icon: "✦", title: "Everyday" },
    { icon: "♡", title: "For Someone" },
    { icon: "✧", title: "Celebrations" },
    { icon: "❀", title: "Something Special" },
    { icon: "⌂", title: "For Your Space" },
    { icon: "◇", title: "Just Because" },
];

export default function NewLanding() {
    const {
        categories = [],
        products = [],
        error,
        isLoading,
        retry,
    } = useCatalogData();

    const parentCategories = useMemo(
        () => categories.filter((item) => !item.parent_id).slice(0, 4),
        [categories]
    );

    const featuredProducts = useMemo(() => {
        const featured = products.filter((item) => item.is_featured);
        return (featured.length ? featured : products).slice(0, 4);
    }, [products]);

    const heroCategory = parentCategories[0];

    return (
        <div className="nexora-new-home">

            {/* EXISTING NEXORA NAVBAR */}
            <Navbar />

            <main>

                {/* HERO SECTION */}
                <section className="nh-hero-wrap">
                    <div className="nh-hero">

                        <div className="nh-hero-copy">
                            <span className="nh-eyebrow">
                                <Sparkles size={14} />
                                THE NEXORA EDIT
                            </span>

                            <h1>
                                Find your
                                <span> everyday</span>
                                <br />
                                kind of beautiful.
                            </h1>

                            <p>
                                Discover thoughtful finds, timeless essentials
                                and little details that make every day special.
                            </p>

                            <div className="nh-hero-actions">
                                <Link to="/products" className="nh-primary-btn">
                                    Explore Collection
                                    <ArrowUpRight size={17} />
                                </Link>

                                <Link to="/categories" className="nh-text-link">
                                    Browse Categories
                                    <ArrowRight size={16} />
                                </Link>
                            </div>

                            <div className="nh-hero-note">
                                <span />
                                Curated with care. Chosen for you.
                            </div>
                        </div>

                        <div className="nh-hero-art">
                            <div className="nh-hero-orbit" />

                            <div className="nh-hero-image-frame">
                                {heroCategory && getCategoryImage(heroCategory) ? (
                                    <img
                                        src={getCategoryImage(heroCategory)}
                                        alt={getCategoryLabel(heroCategory)}
                                    />
                                ) : (
                                    <div className="nh-image-placeholder">
                                        <Sparkles size={45} />
                                        NEXORA
                                    </div>
                                )}
                            </div>

                            <div className="nh-floating-card nh-floating-top">
                                <span className="nh-floating-icon">
                                    <Leaf size={18} />
                                </span>
                                <span>
                                    <strong>Curated Finds</strong>
                                    <small>Made to inspire</small>
                                </span>
                            </div>

                            <div className="nh-floating-card nh-floating-bottom">
                                <span className="nh-floating-number">01</span>
                                <span>
                                    <strong>The New Edit</strong>
                                    <small>Explore what you love</small>
                                </span>
                                <ArrowUpRight size={18} />
                            </div>

                            <span className="nh-hero-spark">✳</span>
                        </div>
                    </div>
                </section>

                {/* BENEFITS */}
                <section className="nh-benefits">
                    {benefits.map(({ icon: Icon, title, text }) => (
                        <div className="nh-benefit" key={title}>
                            <span className="nh-benefit-icon">
                                <Icon size={21} />
                            </span>
                            <span>
                                <strong>{title}</strong>
                                <small>{text}</small>
                            </span>
                        </div>
                    ))}
                </section>

                {/* COLLECTIONS */}
                <section className="nh-section">
                    <div className="nh-section-heading">
                        <div>
                            <span className="nh-eyebrow">A WORLD OF DISCOVERY</span>
                            <h2>
                                Shop our <em>collections.</em>
                            </h2>
                        </div>

                        <Link to="/categories" className="nh-outline-btn">
                            View All <ArrowUpRight size={16} />
                        </Link>
                    </div>

                    {error ? (
                        <div className="nh-state-message">
                            Unable to load collections.
                            <button onClick={retry}>Try Again</button>
                        </div>
                    ) : isLoading ? (
                        <div className="nh-collection-grid">
                            {[1, 2, 3, 4].map((item) => (
                                <div className="nh-skeleton" key={item} />
                            ))}
                        </div>
                    ) : (
                        <div className="nh-collection-grid">
                            {parentCategories.map((category, index) => (
                                <Link
                                    to={getCategoryDestination(category)}
                                    className="nh-collection-card"
                                    key={category.id}
                                >
                                    <div className="nh-collection-image">
                                        {getCategoryImage(category) ? (
                                            <img
                                                src={getCategoryImage(category)}
                                                alt={getCategoryLabel(category)}
                                            />
                                        ) : (
                                            <div className="nh-image-placeholder">
                                                <Sparkles size={32} />
                                            </div>
                                        )}

                                        <span className="nh-collection-index">
                                            0{index + 1}
                                        </span>

                                        <span className="nh-collection-arrow">
                                            <ArrowUpRight size={19} />
                                        </span>
                                    </div>

                                    <div className="nh-collection-info">
                                        <h3>{getCategoryLabel(category)}</h3>
                                        <p>Discover something beautiful</p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                {/* BRAND STORY */}
                <section className="nh-story">
                    <div className="nh-story-copy">
                        <span className="nh-eyebrow">THE NEXORA WAY</span>

                        <h2>
                            Good things.
                            <br />
                            <em>Good feeling.</em>
                        </h2>

                        <p>
                            We believe the things you choose should feel as
                            good as they look. Explore a considered mix of
                            style, function and everyday inspiration.
                        </p>

                        <Link to="/products" className="nh-story-link">
                            Discover Our World
                            <ArrowRight size={17} />
                        </Link>

                        <span className="nh-story-decoration">✳</span>
                    </div>

                    <div className="nh-story-visual">
                        <div className="nh-story-visual-inner">
                            <span>LESS ORDINARY</span>
                            <strong>
                                Live
                                <br />
                                beautifully.
                            </strong>
                            <small>THE NEXORA COLLECTION</small>
                        </div>
                    </div>
                </section>

                {/* OCCASIONS */}
                <section className="nh-section nh-occasions">
                    <div className="nh-section-heading">
                        <div>
                            <span className="nh-eyebrow">
                                A LITTLE SOMETHING FOR EVERY MOMENT
                            </span>
                            <h2>
                                Shop by <em>feeling.</em>
                            </h2>
                        </div>
                    </div>

                    <div className="nh-occasion-list">
                        {occasions.map((item, index) => (
                            <Link
                                to="/products"
                                className="nh-occasion-item"
                                key={item.title}
                            >
                                <span className={`nh-occasion-icon nh-occasion-icon-${index + 1}`}>
                                    {item.icon}
                                </span>
                                <strong>{item.title}</strong>
                            </Link>
                        ))}
                    </div>
                </section>

                {/* FEATURED PRODUCTS */}
                <section className="nh-section nh-best-sellers">
                    <div className="nh-section-heading">
                        <div>
                            <span className="nh-eyebrow">THE ONES TO KNOW</span>
                            <h2>
                                Our <em>favourites.</em>
                            </h2>
                        </div>

                        <Link to="/products" className="nh-outline-btn">
                            View All Products
                            <ArrowUpRight size={16} />
                        </Link>
                    </div>

                    {error ? (
                        <div className="nh-state-message">
                            Unable to load products.
                            <button onClick={retry}>Try Again</button>
                        </div>
                    ) : isLoading ? (
                        <div className="nh-product-grid">
                            {[1, 2, 3, 4].map((item) => (
                                <div className="nh-skeleton" key={item} />
                            ))}
                        </div>
                    ) : (
                        <div className="nh-product-grid">
                            {featuredProducts.map((product) => {
                                const category = categories.find(
                                    (item) => item.id === product.category_id
                                );

                                const price =
                                    product.selling_price ?? product.price;

                                const hasDiscount =
                                    product.selling_price != null &&
                                    product.price != null &&
                                    Number(product.selling_price) <
                                    Number(product.price);

                                return (
                                    <Link
                                        to={`/products?product=${product.id}`}
                                        className="nh-product-card"
                                        key={product.id}
                                    >
                                        <div className="nh-product-image">
                                            {product.image_url ? (
                                                <img
                                                    src={product.image_url}
                                                    alt={product.name}
                                                />
                                            ) : (
                                                <div className="nh-image-placeholder">
                                                    <PackageCheck size={35} />
                                                </div>
                                            )}

                                            {product.is_featured && (
                                                <span className="nh-product-tag">
                                                    FEATURED
                                                </span>
                                            )}

                                            <span className="nh-product-quick">
                                                <ArrowUpRight size={18} />
                                            </span>
                                        </div>

                                        <div className="nh-product-info">
                                            <span className="nh-product-category">
                                                {category
                                                    ? getCategoryLabel(category)
                                                    : "NEXORA"}
                                            </span>

                                            <h3>{product.name}</h3>

                                            <div className="nh-product-price">
                                                <strong>
                                                    {formatPrice(price)}
                                                </strong>

                                                {hasDiscount && (
                                                    <del>
                                                        {formatPrice(product.price)}
                                                    </del>
                                                )}
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* NEWSLETTER */}
                <section className="nh-newsletter">
                    <div className="nh-newsletter-copy">
                        <span className="nh-eyebrow">A NOTE FROM NEXORA</span>

                        <h2>
                            A little more <em>lovely</em> in your inbox.
                        </h2>

                        <p>
                            Get first looks, fresh finds and a little inspiration.
                        </p>
                    </div>

                    <form
                        className="nh-newsletter-form"
                        onSubmit={(event) => event.preventDefault()}
                    >
                        <input
                            type="email"
                            placeholder="Enter your email address"
                            aria-label="Email address"
                        />

                        <button type="submit">
                            Stay in the Loop
                            <ArrowRight size={16} />
                        </button>
                    </form>

                    <span className="nh-newsletter-flower">✳</span>
                </section>
            </main>

            {/* FOOTER */}
            <footer className="nh-footer">
                <div className="nh-footer-main">
                    <div className="nh-footer-brand">
                        <Link to="/" className="nh-wordmark">
                            nexora<span>.</span>
                        </Link>
                        <p>Discover more. Live beautifully.</p>
                    </div>

                    <div className="nh-footer-links">
                        <div>
                            <strong>Explore</strong>
                            <Link to="/products">Shop All</Link>
                            <Link to="/categories">Categories</Link>
                        </div>

                        <div>
                            <strong>Help</strong>
                            <Link to="/customer/login">My Account</Link>
                            <Link to="/cart">Shopping Bag</Link>
                        </div>
                    </div>
                </div>

                <div className="nh-footer-bottom">
                    <span>
                        © {new Date().getFullYear()} Nexora. All rights reserved.
                    </span>
                    <span>Thoughtfully selected. Made for everyday.</span>
                </div>
            </footer>
        </div>
    );
}

