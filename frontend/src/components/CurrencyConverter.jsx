import React, { useState, useEffect } from 'react';
import { ArrowLeftRight, Coins, RefreshCw } from 'lucide-react';

const CurrencyConverter = () => {
    const [amount, setAmount] = useState(1);
    const [fromCurrency, setFromCurrency] = useState('EUR');
    const [toCurrency, setToCurrency] = useState('BAM');
    const [rates, setRates] = useState({});
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState(null);

    useEffect(() => {
        fetchRates();
    }, []);

    const fetchRates = async () => {
        setLoading(true);
        try {
            const res = await fetch('https://open.er-api.com/v6/latest/EUR');
            const data = await res.json();
            if (data.result === 'success') {
                setRates(data.rates);
                setLastUpdated(new Date(data.time_last_update_utc).toLocaleDateString());
            }
        } catch (error) {
            console.error("Failed to fetch rates:", error);
            setRates({
                EUR: 1,
                BAM: 1.95583,
                USD: 1.05
            });
        } finally {
            setLoading(false);
        }
    };

    const convert = () => {
        if (!rates[fromCurrency] || !rates[toCurrency]) return 0;
        const baseAmount = amount / rates[fromCurrency];
        const result = baseAmount * rates[toCurrency];
        return result.toFixed(2);
    };

    const handleSwap = () => {
        setFromCurrency(toCurrency);
        setToCurrency(fromCurrency);
    };

    const currencies = ['BAM', 'EUR', 'USD'];

    return (
        <div className="card card-cyan" style={{ marginTop: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h3 className="label" style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-main)' }}>
                    <Coins size={24} className="text-primary" style={{ marginRight: '0.5rem' }} />
                    Currency Converter
                </h3>
                {loading && <RefreshCw size={16} className="loader" />}
            </div>

            <div className="grid" style={{ gridTemplateColumns: '1fr auto 1fr', alignItems: 'end', gap: '1rem' }}>

                {/* Amount Input */}
                <div>
                    <label className="label" style={{ fontSize: '0.8rem', marginBottom: '0.5rem' }}>Amount</label>
                    <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                    />
                </div>

                {/* Swap Button */}
                <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: '5px' }}>
                    <button
                        onClick={handleSwap}
                        className="btn-icon"
                        title="Swap Currencies"
                        style={{ width: '50px', height: '50px' }}
                    >
                        <ArrowLeftRight size={20} />
                    </button>
                </div>

                {/* Result Display */}
                <div>
                    <label className="label" style={{ fontSize: '0.8rem', marginBottom: '0.5rem' }}>Converted</label>
                    <div style={{
                        padding: '1rem',
                        borderRadius: '12px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid var(--border-color)',
                        fontWeight: 'bold',
                        color: 'var(--primary)',
                        textAlign: 'right',
                        fontSize: '1.1rem',
                        height: '52px', /* Match input height roughly */
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end'
                    }}>
                        {convert()}
                    </div>
                </div>
            </div>

            <div className="grid" style={{ marginTop: '1.5rem' }}>
                {/* From Currency */}
                <div>
                    <select
                        value={fromCurrency}
                        onChange={(e) => setFromCurrency(e.target.value)}
                    >
                        {currencies.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>

                {/* To Currency */}
                <div>
                    <select
                        value={toCurrency}
                        onChange={(e) => setToCurrency(e.target.value)}
                    >
                        {currencies.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            </div>

            {lastUpdated && (
                <div style={{ textAlign: 'right', fontSize: '0.75rem', opacity: 0.6, marginTop: '1.5rem' }}>
                    Rates updated: {lastUpdated}
                </div>
            )}
        </div>
    );
};

export default CurrencyConverter;
