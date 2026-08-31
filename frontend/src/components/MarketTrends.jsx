import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ScatterChart, Scatter, CartesianGrid } from 'recharts';
import { TrendingUp, DollarSign, Maximize } from 'lucide-react';

export default function MarketTrends() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('http://localhost:5000/api/market-data')
            .then(res => res.json())
            .then(data => {
                setData(data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to load market data", err);
                setLoading(false);
            });
    }, []);

    if (loading) return <div className="loader" style={{ margin: '3rem auto' }}></div>;
    if (!data) return null;

    return (
        <div style={{ marginTop: '4rem', padding: '2rem', background: 'var(--card-bg)', borderRadius: '20px', border: '1px solid var(--border-color)' }}>
            <h2 style={{ textAlign: 'center', marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
                <TrendingUp size={32} color="var(--primary)" />
                Market Trends
            </h2>

            <div className="grid">
                {/* Chart 1: Top Locations */}
                <div style={{ height: '300px', background: 'rgba(255,255,255,0.05)', borderRadius: '16px', padding: '1rem' }}>
                    <h3 style={{ fontSize: '1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <DollarSign size={18} /> Avg Price by Location
                    </h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.location_data}>
                            <XAxis dataKey="name" tick={{ fill: 'var(--text-main)', fontSize: 10 }} interval={0} />
                            <Tooltip
                                contentStyle={{ background: 'var(--bg)', border: '1px solid var(--primary)', borderRadius: '8px' }}
                                formatter={(value) => `${value.toLocaleString()} KM`}
                            />
                            <Bar dataKey="price" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Chart 2: Price vs Area */}
                <div style={{ height: '300px', background: 'rgba(255,255,255,0.05)', borderRadius: '16px', padding: '1rem' }}>
                    <h3 style={{ fontSize: '1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Maximize size={18} /> Price vs Area (Distribution)
                    </h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                            <XAxis type="number" dataKey="area" name="Area" unit="m²" tick={{ fill: 'var(--text-main)', fontSize: 10 }} />
                            <YAxis type="number" dataKey="price" name="Price" unit="KM" tick={{ fill: 'var(--text-main)', fontSize: 10 }} width={70} />
                            <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ background: 'var(--bg)', border: '1px solid var(--primary)', borderRadius: '8px' }} />
                            <Scatter name="Listings" data={data.scatter_data} fill="#EC4899" />
                        </ScatterChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Anomalies Section */}
            {data.anomalies && data.anomalies.length > 0 && (
                <div style={{ marginTop: '2rem' }}>
                    <h3 style={{ fontSize: '1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#EF4444' }}>
                        <TrendingUp size={18} style={{ transform: 'rotate(180deg)' }} /> Detected Market Anomalies
                    </h3>
                    <div className="similar-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
                        {data.anomalies.map((item, idx) => (
                            <a key={idx} href={item.URL || '#'} target="_blank" rel="noreferrer" className="similar-card" style={{ border: '1px solid #EF4444' }}>
                                <div className="similar-header" style={{ background: 'rgba(239, 68, 68, 0.1)' }}>
                                    <span>{item.Location_Clean || 'Unknown'}</span>
                                    <span style={{ fontSize: '0.7rem', color: '#EF4444', fontWeight: 'bold' }}>ANOMALY</span>
                                </div>
                                <div className="similar-body">
                                    <h4>{item.Title || 'Suspicious Listing'}</h4>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                                        <span>{item.Area_Clean} m²</span>
                                        <span className="similar-price">{item.Price_Clean.toLocaleString()} KM</span>
                                    </div>
                                    <p style={{ fontSize: '0.7rem', opacity: 0.6, marginTop: '0.5rem' }}>
                                        Score: {item.Anomaly_Score.toFixed(3)}
                                    </p>
                                </div>
                            </a>
                        ))}
                    </div>
                </div>
            )}

            <p style={{ textAlign: 'center', opacity: 0.6, fontSize: '0.8rem', marginTop: '1rem' }}>
                *Based on historical data from Sarajevo Canton
            </p>
        </div>
    );
}
