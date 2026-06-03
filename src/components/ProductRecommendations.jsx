import React from 'react';

const products = [
    {
        id: 1,
        name: "Gentle Hydrating Cleanser",
        description: "A non-foaming cleanser that removes dirt without stripping your skin's natural barrier.",
        price: "$12.99",
        tag: "Morning & Night",
        link: "https://www.amazon.com/s?k=gentle+hydrating+cleanser",
        image: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&q=80&w=200&h=200",
        targeting: "redness"
    },
    {
        id: 2,
        name: "Niacinamide 10% Serum",
        description: "Controls sebum, reduces redness, and minimizes the appearance of pores.",
        price: "$9.50",
        tag: "Morning",
        link: "https://www.amazon.com/s?k=niacinamide+serum",
        image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=200&h=200",
        targeting: "sebum properties"
    },
    {
        id: 3,
        name: "Lightweight Water Gel Moisturizer",
        description: "Cooling hydration that feels like a splash of water. Perfect for a spa-like finish.",
        price: "$15.00",
        tag: "Morning & Night",
        link: "https://www.amazon.com/s?k=water+gel+moisturizer",
        image: "https://images.unsplash.com/photo-1615397323136-24ba0da644c3?auto=format&fit=crop&q=80&w=200&h=200",
        targeting: "dryness"
    },
    {
        id: 4,
        name: "Salicylic Acid Liquid Exfoliant",
        description: "Unclogs pores and smooths texture. Use 2-3 times a week at night.",
        price: "$11.00",
        tag: "Night",
        link: "https://www.amazon.com/s?k=salicylic+acid+exfoliant",
        image: "https://images.unsplash.com/photo-1608248593842-8021c6479a61?auto=format&fit=crop&q=80&w=200&h=200",
        targeting: "uneven texture"
    }
];

const ProductRecommendations = ({ userPhoto, analysisResults, onRestart }) => {
    return (
        <div className="card">
            <h2 style={{ textAlign: 'center', marginBottom: '1rem' }}>Curated Regimen For You</h2>

            {userPhoto && (
                <div style={faceContainerStyle}>
                    <img src={userPhoto} alt="Your Face" style={userFaceMiniStyle} />
                    <div>
                        <p style={{ margin: 0, fontWeight: 'bold' }}>Based on your scan</p>
                        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--color-pale-blue)' }}>
                            {analysisResults && analysisResults[0]}
                        </p>
                    </div>
                </div>
            )}

            <p style={{ textAlign: 'center', marginBottom: '3rem', color: 'var(--color-text-light)' }}>
                We've adjusted these affordable, high-quality regimens depending specifically on your face snapshot.
            </p>

            <div style={sectionStyle}>
                <h3 style={sectionHeaderStyle}>1. Diet & Healthy Habits</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                    <div style={habitCardStyle}>
                        <h4 style={{ color: 'var(--color-pale-blue)', marginBottom: '1rem', fontSize: '1.2rem' }}>✨ Best Practices</h4>
                        <ul className="tip-list" style={{ margin: 0, paddingLeft: '1.5rem' }}>
                            <li style={{ marginBottom: '0.5rem' }}>Drink plenty of water infused with cucumber or lemon.</li>
                            <li style={{ marginBottom: '0.5rem' }}>Double cleanse every night to remove all impurities and SPF.</li>
                            <li style={{ marginBottom: '0.5rem' }}>Apply hydrating serums on damp skin to lock in moisture.</li>
                            <li>Never skip sunscreen in the morning, even indoors.</li>
                        </ul>
                    </div>

                    <div style={habitCardStyle}>
                        <h4 style={{ color: '#ff8a9a', marginBottom: '1rem', fontSize: '1.2rem' }}>🚫 Foods to Restrict</h4>
                        <ul className="tip-list avoid-list" style={{ listStyleType: 'none', padding: 0, margin: 0 }}>
                            <li style={{ marginBottom: '0.5rem' }}><strong>Refined Sugar:</strong> Can cause inflammation and breakouts.</li>
                            <li style={{ marginBottom: '0.5rem' }}><strong>Dairy Products:</strong> May trigger acne in sensitive individuals.</li>
                            <li style={{ marginBottom: '0.5rem' }}><strong>High-Glycemic Foods:</strong> White bread, pasta, and soda.</li>
                            <li><strong>Excessive Caffeine:</strong> Leads to dehydration and dullness.</li>
                        </ul>
                    </div>
                </div>
            </div>

            <div style={sectionStyle}>
                <h3 style={sectionHeaderStyle}>2. Recommended Products</h3>


            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '2rem' }}>
                {products.map(product => (
                    <div key={product.id} style={productCardStyle}>
                        <div style={badgeStyle}>{product.tag}</div>
                        <img src={product.image} alt={product.name} style={imgStyle} />
                        <h3 style={{ fontSize: '1.1rem', margin: '1rem 0 0.5rem', minHeight: '3rem' }}>{product.name}</h3>
                        
                        <div style={personalizedBadgeStyle}>
                            ✨ Tailored for {product.targeting}
                        </div>

                        <p style={{ fontSize: '0.9rem', color: 'var(--color-text-light)', marginBottom: '1rem', minHeight: '4.5rem' }}>
                            {product.description}
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                            <span style={{ fontWeight: 'bold', color: 'var(--color-pale-blue)', fontSize: '1.2rem' }}>{product.price}</span>
                            <a href={product.link} target="_blank" rel="noopener noreferrer" className="btn-outline" style={{ textDecoration: 'none', padding: '0.5rem 1rem' }}>
                                Shop
                            </a>
                        </div>
                    </div>
                ))}
            </div>

            </div>

            <div style={{ textAlign: 'center', marginTop: '4rem' }}>
                <button className="btn-primary" onClick={onRestart}>Start New Check-in</button>
            </div>
        </div>
    );
};

const faceContainerStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '1rem',
    marginBottom: '2rem',
    background: 'rgba(255,255,255,0.7)',
    padding: '1rem',
    borderRadius: '15px'
};

const userFaceMiniStyle = {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '2px solid var(--color-pale-blue)'
};

const sectionStyle = {
    marginBottom: '3rem'
};

const sectionHeaderStyle = {
    borderBottom: '2px solid var(--color-pale-blue)',
    paddingBottom: '0.5rem',
    marginBottom: '1.5rem',
    color: 'var(--color-pale-blue)',
    fontSize: '1.4rem'
};

const habitCardStyle = {
    background: 'rgba(255,255,255,0.7)',
    borderRadius: '15px',
    padding: '1.5rem',
};

const productCardStyle = {
    background: 'rgba(255,255,255,0.7)',
    borderRadius: '15px',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    transition: 'transform 0.3s'
};

const badgeStyle = {
    position: 'absolute',
    top: '-10px',
    right: '15px',
    background: 'var(--color-pale-yellow)',
    padding: '0.3rem 0.8rem',
    borderRadius: '20px',
    fontSize: '0.8rem',
    fontWeight: 'bold',
    boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
};

const personalizedBadgeStyle = {
    fontSize: '0.75rem',
    background: 'rgba(174, 198, 207, 0.2)',
    color: 'var(--color-pale-blue)',
    padding: '0.3rem 0.6rem',
    borderRadius: '8px',
    marginBottom: '0.8rem',
    fontWeight: 'bold',
    display: 'inline-block',
    alignSelf: 'flex-start'
};

const imgStyle = {
    width: '100%',
    height: '180px',
    objectFit: 'cover',
    borderRadius: '10px'
};

export default ProductRecommendations;
