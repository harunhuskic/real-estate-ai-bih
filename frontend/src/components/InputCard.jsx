import React from 'react';

const InputCard = ({ label, icon: Icon, children, color = '' }) => {
    return (
        <div className={`card ${color}`}>
            <label className="label">
                {Icon && <Icon size={24} strokeWidth={2.5} />}
                {label}
            </label>
            {children}
        </div>
    );
};

export default InputCard;
