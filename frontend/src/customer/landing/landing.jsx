
import Navbar from "../../components/Navbar/Navbar";
import "./landing.css";

const categories = [
    {
        number: "01",
        name: "Fashion",
        description: "Discover styles that define you.",
        image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=700"
    },
    {
        number: "02",
        name: "Electronics",
        description: "Upgrade your everyday technology.",
        image: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=700"
    },
    {
        number: "03",
        name: "Accessories",
        description: "The details make the difference.",
        image: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=700"
    }
];

const products = [
    {
        name: "Classic Everyday Watch",
        category: "Accessories",
        price: "₹2,499",
        oldPrice: "₹3,299",
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700",
        label: "BESTSELLER"
    },
    {
        name: "Premium Headphones",
        category: "Electronics",
        price: "₹3,999",
        oldPrice: "₹4,999",
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700",
        label: "POPULAR"
    },
    {
        name: "Modern Everyday Bag",
        category: "Fashion",
        price: "₹1,899",
        oldPrice: "₹2,499",
        image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=700",
        label: "NEW"
    },
    {
        name: "Minimal Sunglasses",
        category: "Accessories",
        price: "₹1,299",
        oldPrice: "₹1,799",
        image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=700",
        label: "TRENDING"
    }
];

function Landing() {
    return (
        <div className="landing-page">
            <Navbar />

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
                                <a href="/products" className="hero-primary-btn">
                                    Explore Collection <span>↗</span>
                                </a>

                                <a href="#categories" className="hero-secondary-btn">
                                    Discover Categories
                                </a>
                            </div>

                            <div className="hero-note">
                                <span className="hero-note-icon">✦</span>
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
                                <a href="/products">Shop the collection ↗</a>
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
                        <span className="benefit-icon">✧</span>
                        <div>
                            <h3>Carefully Selected</h3>
                            <p>Products worth discovering</p>
                        </div>
                    </div>

                    <div className="benefit-item">
                        <span className="benefit-icon">◇</span>
                        <div>
                            <h3>Secure Shopping</h3>
                            <p>A safe shopping experience</p>
                        </div>
                    </div>

                    <div className="benefit-item">
                        <span className="benefit-icon">↗</span>
                        <div>
                            <h3>Easy Experience</h3>
                            <p>Simple from start to finish</p>
                        </div>
                    </div>
                </section>

                {/* CATEGORIES */}
                <section className="categories-section" id="categories">
                    <div className="section-top">
                        <div>
                            <span className="section-eyebrow">EXPLORE OUR WORLD</span>
                            <h2>Shop by category<span>.</span></h2>
                            <p>Good finds for every part of your everyday life.</p>
                        </div>

                        <a href="/categories" className="section-link">
                            View all categories ↗
                        </a>
                    </div>

                    <div className="category-grid">
                        {categories.map((category) => (
                            <a
                                id={`category-${category.name.toLowerCase()}`}
                                href="#products"
                                className="category-card"
                                key={category.number}
                            >
                                <img src={category.image} alt={category.name} />

                                <div className="category-overlay"></div>

                                <div className="category-content">
                                    <span>{category.number} / CATEGORY</span>
                                    <h3>{category.name}</h3>
                                    <p>{category.description}</p>
                                </div>

                                <div className="category-arrow">↗</div>
                            </a>
                        ))}
                    </div>
                </section>

                {/* FEATURED PRODUCTS */}
                <section className="products-section" id="products">
                    <div className="section-top">
                        <div>
                            <span className="section-eyebrow">THE GOOD FINDS</span>
                            <h2>Featured products<span>.</span></h2>
                            <p>Some of our picks to make your day better.</p>
                        </div>

                        <a href="/products" className="section-link">
                            Explore all products ↗
                        </a>
                    </div>

                    <div className="products-grid">
                        {products.map((product) => (
                            <article className="product-card" key={product.name}>
                                <div className="product-image-wrap">
                                    <img src={product.image} alt={product.name} />

                                    <span className="product-label">
                                        {product.label}
                                    </span>

                                    <a href="/products" className="product-view-btn">
                                        View Product ↗
                                    </a>
                                </div>

                                <div className="product-info">
                                    <span className="product-category">
                                        {product.category}
                                    </span>

                                    <h3>{product.name}</h3>

                                    <div className="product-pricing">
                                        <strong>{product.price}</strong>
                                        <del>{product.oldPrice}</del>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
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

                        <a href="/products" className="brand-button">
                            Discover Nexora <span>↗</span>
                        </a>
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
                        <button type="button">Join Us ↗</button>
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
                        <a href="/products">Shop</a>
                        <a href="/categories">Categories</a>
                    </div>

                    <div className="footer-column">
                        <h4>Account</h4>
                        <a href="/logic">Login</a>
                        <a href="/register">Create Account</a>
                        <a href="/cart">Shopping Cart</a>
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
