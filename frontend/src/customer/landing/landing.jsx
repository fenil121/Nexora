
import { Link } from "react-router-dom";
import {
    ArrowUpRight,
    MoveRight,
    RefreshCw,
    ShieldCheck,
    Sparkles,
} from "lucide-react";
import Navbar from "../../components/Navbar/Navbar";
import AppIcon from "../../components/AppIcon";
import {
    formatPrice,
    getCategoryDestination,
    getCategoryImage,
    getCategoryLabel,
} from "../storefront/catalog_utils";
import { useCatalogData } from "../storefront/use_catalog_data";
import "./landing.css";

function Landing() {
    const { categories, error, isLoading, products, retry } = useCatalogData();
    const mainCategories = categories.filter((category) => category.parent_id === null);
    const featuredProducts = [
        ...products.filter((product) => product.is_featured),
        ...products.filter((product) => !product.is_featured),
    ].slice(0, 4);

    return (
        <div className="landing-page">
            <Navbar categories={categories} />

            <main>
                {/* HERO SECTION */}
                <section className="hero-section">
                    <div className="hero-container">
                        <div className="hero-content">
                            <span className="hero-eyebrow">
                                <span className="eyebrow-line"></span>
                                THE NEXORA EXPERIENCE
                            </span>

                            <h1>
                                Discover more.
                                <br />
                                <span>Live better.</span>
                            </h1>

                            <p className="hero-description">
                                A thoughtfully selected collection of fashion,
                                technology and everyday essentials.
                                Find what you love, all in one place.
                            </p>

                            <div className="hero-actions">
                                <Link to="/products" className="hero-primary-btn">
                                    Explore Collection <AppIcon icon={ArrowUpRight} size={17} className="icon-arrow" />
                                </Link>

                                <a href="#categories" className="hero-secondary-btn">
                                    Discover Categories
                                </a>
                            </div>

                            <div className="hero-note">
                                <AppIcon icon={Sparkles} size={17} className="hero-note-icon" />
                                <span>Curated products. Better everyday living.</span>
                            </div>
                        </div>

                        <div className="hero-image-area">
                            <div className="hero-image-backdrop"></div>

                            <img
                                className="hero-main-image"
                                src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200"
                                alt="Modern fashion and lifestyle shopping collection"
                            />

                            <div className="hero-image-label">
                                <span className="label-small">CURATED FOR YOU</span>
                                <strong>Find your next favourite.</strong>
                                <Link to="/products" className="icon-text">
                                    Shop the collection <AppIcon icon={ArrowUpRight} size={14} className="icon-arrow" />
                                </Link>
                            </div>

                            <div className="hero-floating-number">
                                <span>01</span>
                                <div></div>
                                <span>03</span>
                            </div>
                        </div>
                    </div>

                    <div className="hero-bottom-line">
                        <span>STYLE</span>
                        <span>QUALITY</span>
                        <span>EVERYDAY ESSENTIALS</span>
                    </div>
                </section>

                {/* BENEFITS */}
                <section className="benefits-section">
                    <div className="benefit-item">
                        <span className="benefit-icon"><AppIcon icon={Sparkles} size={19} /></span>
                        <div>
                            <h3>Carefully Selected</h3>
                            <p>Products worth discovering</p>
                        </div>
                    </div>

                    <div className="benefit-item">
                        <span className="benefit-icon"><AppIcon icon={ShieldCheck} size={19} /></span>
                        <div>
                            <h3>Secure Shopping</h3>
                            <p>A safe shopping experience</p>
                        </div>
                    </div>

                    <div className="benefit-item">
                        <span className="benefit-icon"><AppIcon icon={MoveRight} size={19} /></span>
                        <div>
                            <h3>Easy Experience</h3>
                            <p>Simple from start to finish</p>
                        </div>
                    </div>
                </section>

                {error && (
                    <div className="landing-catalog-error" role="alert">
                        <p>{error}</p>
                        <button type="button" className="icon-text" onClick={retry}>
                            <AppIcon icon={RefreshCw} size={14} /> Try again
                        </button>
                    </div>
                )}

                {/* CATEGORIES */}
                <section className="categories-section" id="categories">
                    <div className="section-top">
                        <div>
                            <span className="section-eyebrow">EXPLORE OUR WORLD</span>
                            <h2>Shop by category<span>.</span></h2>
                            <p>Good finds for every part of your everyday life.</p>
                        </div>

                        <Link to="/categories" className="section-link">
                            View all categories <AppIcon icon={ArrowUpRight} size={14} className="icon-arrow" />
                        </Link>
                    </div>

                    {isLoading ? (
                        <p className="landing-catalog-state" role="status">Loading categories...</p>
                    ) : mainCategories.length ? (
                        <div className="category-grid">
                            {mainCategories.map((category, index) => {
                                const subcategories = categories.filter(
                                    (item) => item.parent_id === category.id,
                                );
                                return (
                                    <div className="landing-category-group" key={category.id}>
                                        <Link
                                            id={`category-${category.slug}`}
                                            to={getCategoryDestination(category, categories)}
                                            className="category-card"
                                        >
                                            <img src={getCategoryImage(category)} alt="" loading="lazy" />
                                            <div className="category-overlay" />
                                            <div className="category-content">
                                                <span>{String(index + 1).padStart(2, "0")} / CATEGORY</span>
                                                <h3>{category.name}</h3>
                                                <p>
                                                    {subcategories.length
                                                        ? `${subcategories.length} subcategor${subcategories.length === 1 ? "y" : "ies"}`
                                                        : "Discover this collection."}
                                                </p>
                                            </div>
                                            <div className="category-arrow">
                                                <AppIcon icon={ArrowUpRight} size={17} className="icon-arrow" />
                                            </div>
                                        </Link>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="landing-catalog-state">No categories available yet.</p>
                    )}
                </section>

                {/* FEATURED PRODUCTS */}
                <section className="products-section" id="products">
                    <div className="section-top">
                        <div>
                            <span className="section-eyebrow">THE GOOD FINDS</span>
                            <h2>Featured products<span>.</span></h2>
                            <p>Some of our picks to make your day better.</p>
                        </div>

                        <Link to="/products" className="section-link">
                            Explore all products <AppIcon icon={ArrowUpRight} size={14} className="icon-arrow" />
                        </Link>
                    </div>

                    {isLoading ? (
                        <p className="landing-catalog-state" role="status">Loading products...</p>
                    ) : featuredProducts.length ? (
                        <div className="products-grid">
                            {featuredProducts.map((product) => {
                                const category = categories.find(
                                    (item) => item.id === product.category_id,
                                );
                                return (
                                    <article className="product-card" key={product.id}>
                                        <div className="product-image-wrap">
                                            {product.image_url ? (
                                                <img src={product.image_url} alt={product.name} loading="lazy" />
                                            ) : (
                                                <div className="landing-product-placeholder">NEXORA</div>
                                            )}
                                            <span className="product-label">
                                                {product.is_featured ? "FEATURED" : "IN STORE"}
                                            </span>
                                            <Link
                                                to={`/products?category=${product.category_id}`}
                                                className="product-view-btn icon-text"
                                            >
                                                Explore collection
                                                <AppIcon icon={ArrowUpRight} size={14} className="icon-arrow" />
                                            </Link>
                                        </div>
                                        <div className="product-info">
                                            <span className="product-category">
                                                {category
                                                    ? getCategoryLabel(category, categories)
                                                    : "Nexora"}
                                            </span>
                                            <h3>{product.name}</h3>
                                            <div className="product-pricing">
                                                <strong>{formatPrice(product.selling_price)}</strong>
                                                {Number(product.price) > Number(product.selling_price) && (
                                                    <del>{formatPrice(product.price)}</del>
                                                )}
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="landing-catalog-state">No products available yet.</p>
                    )}
                </section>

                {/* BRAND MESSAGE */}
                <section className="brand-section" id="about">
                    <div className="brand-image">
                        <img
                            src="https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=1000"
                            alt="Nexora shopping experience"
                        />
                    </div>

                    <div className="brand-content">
                        <span className="section-eyebrow">A LITTLE ABOUT NEXORA</span>

                        <h2>
                            Shopping should feel
                            <span> effortless.</span>
                        </h2>

                        <p>
                            We believe finding something you love should be
                            simple. Nexora brings together thoughtfully selected
                            products and a convenient shopping experience,
                            all in one place.
                        </p>

                        <Link to="/products" className="brand-button">
                            Discover Nexora <AppIcon icon={ArrowUpRight} size={17} className="icon-arrow" />
                        </Link>
                    </div>
                </section>

                {/* NEWSLETTER */}
                <section className="newsletter-section">
                    <div>
                        <span className="section-eyebrow">STAY IN THE LOOP</span>
                        <h2>Good things are worth sharing.</h2>
                        <p>Discover new arrivals, fresh finds and updates from Nexora.</p>
                    </div>

                    <form className="newsletter-form">
                        <input
                            type="email"
                            placeholder="Enter your email address"
                            aria-label="Email address"
                        />
                        <button type="button" className="icon-text">
                            Join Us <AppIcon icon={ArrowUpRight} size={15} className="icon-arrow" />
                        </button>
                    </form>
                </section>
            </main>

            {/* FOOTER */}
            <footer className="landing-footer">
                <div className="footer-main">
                    <div className="footer-brand">
                        <a href="/" className="footer-logo">
                            NEXORA<span>.</span>
                        </a>
                        <p>
                            Discover products you'll love.
                            Make everyday living better with Nexora.
                        </p>
                    </div>

                    <div className="footer-column">
                        <h4>Explore</h4>
                        <a href="/">Home</a>
                        <Link to="/products">Shop</Link>
                        <Link to="/categories">Categories</Link>
                    </div>

                    <div className="footer-column">
                        <h4>Account</h4>
                        <Link to="/customer/login">Login</Link>
                        <Link to="/customer/register">Create Account</Link>
                        <Link to="/cart">Shopping Cart</Link>
                    </div>

                    <div className="footer-column">
                        <h4>Information</h4>
                        <a href="#about">About Nexora</a>
                        <a href="#about">Contact</a>
                        <a href="#about">Privacy Policy</a>
                    </div>
                </div>

                <div className="footer-bottom">
                    <p>© 2026 Nexora. All rights reserved.</p>
                    <span>MADE FOR EVERYDAY DISCOVERY.</span>
                </div>
            </footer>
        </div>
    );
}

export default Landing;
