import { useState, useEffect } from 'react';
import { Home, MapPin, Maximize, Layers, Thermometer, Activity, Calculator, Moon, Sun, Globe, AlertTriangle } from 'lucide-react';
import InputCard from './components/InputCard';
import CurrencyConverter from './components/CurrencyConverter';
import MarketTrends from './components/MarketTrends';

function App() {
    // State
    const [theme, setTheme] = useState('light');
    const [lang, setLang] = useState('bs');

    // Form and Data State
    const [formData, setFormData] = useState({
        area: '',
        rooms: '',
        floor: '',
        location: '',
        heating: '',
        state: ''
    });
    const [options, setOptions] = useState(null);
    const [prediction, setPrediction] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [modelStats, setModelStats] = useState(null);

    // Option Translations
    const optionTranslations = {
        heating: {
            "Centralno (gradsko)": { en: "Central (City)", bs: "Centralno (gradsko)" },
            "Centralno (Plin)": { en: "Central (Gas)", bs: "Centralno (Plin)" },
            "Centralno (Kotlovnica)": { en: "Central (Boiler)", bs: "Centralno (Kotlovnica)" },
            "Plin": { en: "Gas", bs: "Plin" },
            "Struja": { en: "Electric", bs: "Struja" },
            "Ostalo": { en: "Other", bs: "Ostalo" },
            "Drva": { en: "Wood", bs: "Drva" }
        },
        state: {
            "Novogradnja": { en: "New Building", bs: "Novogradnja" },
            "Renoviran": { en: "Renovated", bs: "Renovirano" },
            "Parcijalno renoviran": { en: "Partially Renovated", bs: "Parcijalno renovirano" },
            "Namješteno": { en: "Furnished", bs: "Namješteno" },
            "U izgradnji": { en: "Under Construction", bs: "U izgradnji" },
            "Dobro stanje": { en: "Good Condition", bs: "Dobro stanje" },
            "Za renoviranje": { en: "For Renovation", bs: "Za renoviranje" }
        }
    };

    const translateOption = (type, value) => {
        if (!optionTranslations[type] || !optionTranslations[type][value]) return value;
        return optionTranslations[type][value][lang] || value;
    };

    // Translations
    const t = {
        bs: {
            title: "Real Estate AI",
            subtitle: "Sarajevo Canton",
            area: "Površina (m²)",
            rooms: "Broj soba",
            floor: "Sprat",
            loc: "Lokacija",
            heat: "Grijanje",
            state: "Stanje",
            calc: "Izračunaj Cijenu",
            est: "Procijenjena Vrijednost",
            sim: "Slične Nekretnine",
            expr: "Uticaj na cijenu",
            err: "Greška",
            apt: "Stan na prodaju",
            sel_loc: "Odaberi lokaciju",
            sel_heat: "Odaberi grijanje",
            sel_state: "Odaberi stanje",
            ph_area: "npr. 50",
            ph_rooms: "npr. 2",
            ph_floor: "npr. 1"
        },
        en: {
            title: "Real Estate AI",
            subtitle: "Sarajevo Canton",
            area: "Area (m²)",
            rooms: "Rooms",
            floor: "Floor",
            loc: "Location",
            heat: "Heating",
            state: "Condition",
            calc: "Calculate Price",
            est: "Estimated Value",
            sim: "Similar Listings",
            expr: "Price Drivers",
            err: "Error",
            apt: "Apartment for Sale",
            sel_loc: "Select Location",
            sel_heat: "Select Heating",
            sel_state: "Select Condition",
            ph_area: "e.g. 50",
            ph_rooms: "e.g. 2",
            ph_floor: "e.g. 1"
        }
    }[lang];

    // Effects
    useEffect(() => {
        // Theme Application
        document.documentElement.setAttribute('data-theme', theme);
        // Fetch Options
        fetch('http://localhost:5000/api/options')
            .then(res => res.json())
            .then(data => setOptions(data))
            .catch(err => console.error("Failed to fetch options", err));

        // Fetch Model Stats
        fetch('http://localhost:5000/api/stats')
            .then(res => res.json())
            .then(data => setModelStats(data))
            .catch(err => console.error("Failed to fetch stats", err));
    }, [theme]); // Re-run if theme changes (for attribute), though logic inside is mixed. 
    // Actually fetch only needs once, but theme attr needs update. Separating is better but this works.

    const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');
    const toggleLang = () => setLang(prev => prev === 'bs' ? 'en' : 'bs');

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setPrediction(null);
        setError(null);

        try {
            const response = await fetch('http://localhost:5000/api/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            const data = await response.json();
            if (response.ok) {
                setPrediction(data);
            } else {
                setError(data.error || 'Prediction failed');
            }
        } catch (err) {
            setError('Network error. Is backend running?');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container">
            {/* Header Controls */}
            <div className="header-controls">
                {modelStats && (
                    <div className="model-badge" style={{
                        marginRight: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        background: 'var(--card-bg)',
                        padding: '0.5rem 1rem',
                        borderRadius: '12px',
                        border: '1px solid var(--border-color)',
                        fontSize: '0.85rem'
                    }}>
                        <Activity size={16} color="var(--primary)" />
                        <span>
                            <b>{modelStats.model_type}</b> • R²: <b>{modelStats.r2_score}</b>
                        </span>
                    </div>
                )}
                <button onClick={toggleLang} className="btn-icon" title="Switch Language">
                    <Globe size={20} />
                    <span style={{ marginLeft: '5px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                        {lang.toUpperCase()}
                    </span>
                </button>
                <button onClick={toggleTheme} className="btn-icon" title="Toggle Theme">
                    {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
                </button>
            </div>

            <h1 style={{ textAlign: 'center', marginBottom: '3rem' }}>
                <Home style={{ verticalAlign: 'middle', marginRight: '1rem', strokeWidth: 3 }} size={64} />
                {t.title}
            </h1>

            <form onSubmit={handleSubmit} className="grid">
                <InputCard label={t.area} icon={Maximize} color="card-blue">
                    <input
                        type="number"
                        name="area"
                        placeholder={t.ph_area}
                        value={formData.area}
                        onChange={handleChange}
                        required
                    />
                </InputCard>

                <InputCard label={t.rooms} icon={Layers} color="card-green">
                    <input
                        type="number"
                        name="rooms"
                        placeholder={t.ph_rooms}
                        value={formData.rooms}
                        onChange={handleChange}
                        required
                    />
                </InputCard>

                <InputCard label={t.floor} icon={Layers} color="card-pink">
                    <input
                        type="number"
                        name="floor"
                        placeholder={t.ph_floor}
                        value={formData.floor}
                        onChange={handleChange}
                        required
                    />
                </InputCard>

                <InputCard label={t.loc} icon={MapPin} color="card-yellow">
                    <select name="location" value={formData.location} onChange={handleChange} required>
                        <option value="">{t.sel_loc}</option>
                        {options?.Location?.map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                        ))}
                    </select>
                </InputCard>

                <InputCard label={t.heat} icon={Thermometer} color="card-orange">
                    <select name="heating" value={formData.heating} onChange={handleChange} required>
                        <option value="">{t.sel_heat}</option>
                        {options?.Heating?.map(opt => (
                            <option key={opt} value={opt}>{translateOption('heating', opt)}</option>
                        ))}
                    </select>
                </InputCard>

                <InputCard label={t.state} icon={Activity} color="card-purple">
                    <select name="state" value={formData.state} onChange={handleChange} required>
                        <option value="">{t.sel_state}</option>
                        {options?.State?.map(opt => (
                            <option key={opt} value={opt}>{translateOption('state', opt)}</option>
                        ))}
                    </select>
                </InputCard>

                <div style={{ gridColumn: '1 / -1', textAlign: 'center' }}>
                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? <div className="loader"></div> : (
                            <>
                                <Calculator size={24} /> {t.calc}
                            </>
                        )}
                    </button>
                </div>
            </form>

            {error && (
                <div className="result-box error">
                    <h2>{t.err}</h2>
                    <p>{error}</p>
                </div>
            )}

            {prediction && (
                <div style={{ marginTop: '3rem' }}>
                    {prediction.anomaly && prediction.anomaly.is_anomaly && (
                        <div style={{
                            background: 'rgba(239, 68, 68, 0.15)',
                            border: '1px solid #EF4444',
                            color: '#EF4444',
                            padding: '1rem',
                            borderRadius: '16px',
                            marginBottom: '1.5rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1rem'
                        }}>
                            <AlertTriangle size={32} />
                            <div>
                                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Suspicious Listing Detected</h3>
                                <p style={{ margin: '0.2rem 0 0 0', opacity: 0.8, fontSize: '0.9rem' }}>This property's price or features are highly unusual compared to market standards.</p>
                            </div>
                        </div>
                    )}
                    <div className="result-box success">
                        <p className="label-text">{t.est}</p>
                        <h2 className="price-display">
                            {prediction.estimated_price.toLocaleString()} <span style={{ fontSize: '0.6em' }}>{prediction.currency}</span>
                        </h2>
                    </div>

                    {prediction.explainability && (
                        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                            <h4 style={{ opacity: 0.7, textTransform: 'uppercase', fontSize: '0.9rem', marginBottom: '1rem' }}>{t.expr}</h4>
                            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                                {prediction.explainability.map(item => (
                                    <div key={item.feature} style={{
                                        background: 'var(--card-bg)',
                                        border: '1px solid var(--border-color)',
                                        padding: '0.5rem 1rem',
                                        borderRadius: '20px',
                                        fontSize: '0.9rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem'
                                    }}>
                                        <span>{item.feature}:</span>
                                        <b style={{ color: 'var(--primary)' }}>{item.importance}%</b>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {prediction.similar_listings && prediction.similar_listings.length > 0 && (
                        <div style={{ marginTop: '3rem' }}>
                            <h3>{t.sim}</h3>
                            <div className="similar-grid">
                                {prediction.similar_listings.map((item, idx) => (
                                    <a key={idx} href={item.url} target="_blank" rel="noreferrer" className="similar-card">
                                        <div className="similar-header">
                                            <Home size={20} />
                                            <span>{item.location}</span>
                                        </div>
                                        <div className="similar-body">
                                            <h4>{item.title && item.title !== 'nan' && item.title !== 'N/A' ? item.title : t.apt}</h4>
                                            <p>{item.area} m²</p>
                                            <p className="similar-price">{item.price}</p>
                                        </div>
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}


            <CurrencyConverter />

            <MarketTrends />
        </div>
    );
}

export default App;
