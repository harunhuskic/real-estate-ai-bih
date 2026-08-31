import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.preprocessing import LabelEncoder
import joblib

INPUT_FILE = 'data/listings_processed.csv'
MODEL_FILE = 'real_estate_model.pkl'

def train():
    print("Loading valid data...")
    df = pd.read_csv(INPUT_FILE)
    
    # Feature Selection
    features = ['Area_Clean', 'Rooms_Clean', 'Floor_Clean']
    # Use granular Location_Clean instead of raw Address
    categorical_features = ['Location_Clean', 'Heating', 'State']
    target = 'Price_Clean'
    
    # Fill missing numeric features with median
    for f in features:
        df[f] = df[f].fillna(df[f].median())
        
    # Encode categorical
    encoders = {}
    for f in categorical_features:
        le = LabelEncoder()
        # Fill missing with 'Unknown'
        df[f] = df[f].fillna('Unknown')
        # Filter rare addresses to avoid huge cardinality? For MVP, just use all.
        df[f + '_Encoded'] = le.fit_transform(df[f].astype(str))
        encoders[f] = le
        features.append(f + '_Encoded')
        
    X = df[features]
    y = df[target]
    
    print(f"Training on {len(df)} samples with features: {features}")
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # --- Train Decision Tree ---
    print("\n--- Training Decision Tree ---")
    dt_model = DecisionTreeRegressor(random_state=42)
    dt_model.fit(X_train, y_train)
    
    y_pred_dt = dt_model.predict(X_test)
    mae_dt = mean_absolute_error(y_test, y_pred_dt)
    rmse_dt = np.sqrt(mean_squared_error(y_test, y_pred_dt))
    r2_dt = r2_score(y_test, y_pred_dt)
    
    print(f"Decision Tree - MAE: {mae_dt:,.2f} KM, RMSE: {rmse_dt:,.2f} KM, R2: {r2_dt:.4f}")

    # --- Train Random Forest ---
    from sklearn.ensemble import RandomForestRegressor
    print("\n--- Training Random Forest ---")
    rf_model = RandomForestRegressor(n_estimators=100, random_state=42)
    rf_model.fit(X_train, y_train)
    
    y_pred_rf = rf_model.predict(X_test)
    mae_rf = mean_absolute_error(y_test, y_pred_rf)
    rmse_rf = np.sqrt(mean_squared_error(y_test, y_pred_rf))
    r2_rf = r2_score(y_test, y_pred_rf)
    
    print(f"Random Forest - MAE: {mae_rf:,.2f} KM, RMSE: {rmse_rf:,.2f} KM, R2: {r2_rf:.4f}")

    # --- Train KNN (for Similar Listings) ---
    from sklearn.neighbors import NearestNeighbors
    from sklearn.preprocessing import StandardScaler
    print("\n--- Training KNN for Similarity ---")
    
    # Scale features for KNN (important because Area is ~100 while Rooms is ~3)
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X) # Use all data for the search database
    
    knn = NearestNeighbors(n_neighbors=5, algorithm='auto')
    knn.fit(X_scaled)
    
    # --- Isolation Forest (Anomaly Detection) ---
    from sklearn.ensemble import IsolationForest
    import matplotlib.pyplot as plt

    print("\n--- Training Isolation Forest ---")
    # contamination=0.05 means we expect ~5% of data to be anomalies (outliers)
    iso_forest = IsolationForest(contamination=0.05, random_state=42)
    iso_forest.fit(X_scaled)
    
    # Identify anomalies in the training set
    anomaly_labels = iso_forest.predict(X_scaled)
    df['Anomaly'] = anomaly_labels
    
    # Get top anomalies (lowest scores are most anomalous)
    anomaly_scores = iso_forest.score_samples(X_scaled)
    df['Anomaly_Score'] = anomaly_scores
    
    # Filter for anomalies (-1) and sort by score
    anomalies_df = df[df['Anomaly'] == -1].sort_values('Anomaly_Score')
    top_anomalies = anomalies_df.head(10).to_dict('records')
    
    print(f"Identified {len(anomalies_df)} anomalies.")

    # --- Generate Thesis Figure ---
    print("Generating anomaly detection figure...")
    plt.figure(figsize=(10, 6))
    
    # Normal points
    normal_df = df[df['Anomaly'] == 1]
    plt.scatter(normal_df['Area_Clean'], normal_df['Price_Clean'], c='blue', alpha=0.5, label='Normal Listings', s=20)
    
    # Anomalous points
    plt.scatter(anomalies_df['Area_Clean'], anomalies_df['Price_Clean'], c='red', alpha=0.7, label='Anomalies', s=40, marker='x')
    
    plt.title('Anomaly Detection: Real Estate Listings')
    plt.xlabel('Area (m²)')
    plt.ylabel('Price (KM)')
    plt.legend()
    plt.grid(True, alpha=0.3)
    plt.savefig('anomaly_detection.png', dpi=300)
    print("Figure saved to anomaly_detection.png")

    # --- Feature Importance ---
    # Get importance from Random Forest
    importances = rf_model.feature_importances_
    feature_importance_dict = dict(zip(features, importances))
    # Sort by importance
    feature_importance_dict = dict(sorted(feature_importance_dict.items(), key=lambda item: item[1], reverse=True))
    print("\nTop 3 Features:", list(feature_importance_dict.keys())[:3])
    
    # --- Comparison ---
    print("\nComparison:")
    if r2_rf > r2_dt:
        print("Random Forest performed better! Saving Random Forest as primary model.")
        best_model = rf_model
        metrics = {
            'mae': mae_rf,
            'rmse': rmse_rf,
            'r2': r2_rf,
            'type': 'Random Forest Regressor'
        }
    else:
        print("Decision Tree performed better! Saving Decision Tree as primary model.")
        best_model = dt_model
        metrics = {
            'mae': mae_dt,
            'rmse': rmse_dt,
            'r2': r2_dt,
            'type': 'Decision Tree Regressor'
        }
    
    # Save
    artifact = {
        'model': best_model,
        'metrics': metrics,
        'decision_tree': dt_model,
        'random_forest': rf_model,
        'knn_scaler': scaler,
        'knn_model': knn,
        'isolation_forest': iso_forest,
        'feature_importance': feature_importance_dict,
        'encoders': encoders, 
        'features': features,
        'training_data': df.reset_index(drop=True), # Save data to look up neighbors later
        'top_anomalies': top_anomalies
    }
    
    joblib.dump(artifact, MODEL_FILE)
    print(f"\nModels saved to {MODEL_FILE}")

if __name__ == '__main__':
    train()
