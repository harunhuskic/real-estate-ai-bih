from flask import Flask, request, jsonify
from flask_cors import CORS
from flasgger import Swagger
import joblib
import pandas as pd
import numpy as np

app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend
swagger = Swagger(app)

MODEL_FILE = 'real_estate_model.pkl'

print("Loading model...")
try:
    artifact = joblib.load(MODEL_FILE)
    model = artifact['model']
    encoders = artifact['encoders']
    feature_names = artifact['features']
    print("Model loaded successfully.")
except Exception as e:
    print(f"Error loading model: {e}")
    model = None

@app.route('/api/predict', methods=['POST'])
def predict():
    """
    Predict Real Estate Price
    ---
    tags:
      - Real Estate
    parameters:
      - name: body
        in: body
        required: true
        schema:
          type: object
          properties:
            area:
              type: number
              example: 75
            rooms:
              type: number
              example: 3
            floor:
              type: number
              example: 2
            location:
              type: string
              example: "Grbavica"
            heating:
              type: string
              example: "Centralno"
            state:
              type: string
              example: "Renoviran"
    responses:
      200:
        description: Prediction with price, similar listings, and explainability
    """
    if not model:
        return jsonify({'error': 'Model not loaded'}), 500

    data = request.json
    print(f"Received data: {data}")
    
    try:
        # Prepare input vector (Raw)
        raw_input = {
            'Area_Clean': [float(data.get('area', 0))],
            'Rooms_Clean': [float(data.get('rooms', 0))],
            'Floor_Clean': [float(data.get('floor', 0))]
        }
        
        def safe_encode(col, val):
            le = encoders.get(col)
            if not le: return 0
            try:
                return le.transform([val])[0]
            except:
                # print(f"Warning: Unseen label '{val}' for {col}")
                return le.transform(['Unknown'])[0] if 'Unknown' in le.classes_ else 0

        # Encode categorical
        raw_input['Location_Clean_Encoded'] = safe_encode('Location_Clean', data.get('location', 'Unknown'))
        raw_input['Heating_Encoded'] = safe_encode('Heating', data.get('heating', 'Unknown'))
        raw_input['State_Encoded'] = safe_encode('State', data.get('state', 'Unknown'))
        
        df_input = pd.DataFrame(raw_input)
        
        # 1. Predict Price (Random Forest)
        prediction = model.predict(df_input[feature_names])[0]
        predicted_price = round(prediction, 2)
        
        # 2. Find Similar Listings (KNN)
        similar_listings = []
        try:
            if 'knn_model' in artifact and 'knn_scaler' in artifact and 'training_data' in artifact:
                knn = artifact['knn_model']
                scaler = artifact['knn_scaler']
                df_data = artifact['training_data']
                
                # Scale input for KNN
                X_scaled_input = scaler.transform(df_input[feature_names])
                
                # Find 5 nearest neighbors
                distances, indices = knn.kneighbors(X_scaled_input)
                
                # Get details
                for idx in indices[0]:
                    row = df_data.iloc[idx]
                    similar_listings.append({
                        'title': row['Title'] if pd.notna(row['Title']) else 'N/A', 
                        'price': row['Price'],
                        'area': row['Area_m2'],
                        'location': row['Location_Clean'], 
                        'url': row.get('URL', '#')
                    })
            else:
                # Fallback to naive price difference
                df_source = pd.read_csv('data/listings_processed.csv')
                df_source['PriceDiff'] = abs(df_source['Price_Clean'] - predicted_price)
                similar_df = df_source.sort_values('PriceDiff').head(6)
                for _, row in similar_df.iterrows():
                    similar_listings.append({
                        'title': row['Title'], 'price': row['Price'],
                        'area': row['Area_m2'], 'location': row['Location_Clean'], 'url': row.get('URL', '#')
                    })
        except Exception as e:
            print(f"Error finding similar listings: {e}")

        # 3. Explainability (Feature Importance)
        explainability = []
        if 'feature_importance' in artifact:
            # Return top 3 global features
            top_features = list(artifact['feature_importance'].items())[:3]
            for feat, imp in top_features:
                name = feat.replace('_Clean', '').replace('_Encoded', '')
                explainability.append({
                    'feature': name,
                    'importance': round(imp * 100, 1) # Percentage
                })
        
        return jsonify({
            'estimated_price': predicted_price,
            'currency': 'KM',
            'similar_listings': similar_listings,
            'explainability': explainability,
            'anomaly': {
                'is_anomaly': bool(artifact.get('isolation_forest').predict(artifact['knn_scaler'].transform(df_input[feature_names]))[0] == -1) if 'isolation_forest' in artifact else False,
                'score': float(artifact.get('isolation_forest').score_samples(artifact['knn_scaler'].transform(df_input[feature_names]))[0]) if 'isolation_forest' in artifact else 0.0
            }
        })

    except Exception as e:
        print(f"Prediction error: {e}")
        return jsonify({'error': str(e)}), 400

@app.route('/api/options', methods=['GET'])
def get_options():
    """
    Get Form Options
    ---
    tags:
      - Real Estate
    responses:
      200:
        description: Available options for location, heating, etc.
    """
    if not model: return jsonify({'error': 'Model not loaded'}), 500
    
    options = {}
    for col, le in encoders.items():
        # Map Location_Clean back to 'Location' for frontend
        key = 'Location' if col == 'Location_Clean' else col
        opts = [str(c) for c in le.classes_ if str(c) != 'nan']
        options[key] = sorted(opts)
        
    return jsonify(options)

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """
    Get Model Analytics
    ---
    tags:
      - Real Estate
    responses:
      200:
        description: Returns model performance metrics (R2, MAE)
    """
    if not model: return jsonify({'error': 'Model not loaded'}), 500
    
    metrics = artifact.get('metrics', {})
    training_data = artifact.get('training_data')
    
    stats = {
        'model_type': metrics.get('type', 'Unknown'),
        'r2_score': round(metrics.get('r2', 0), 3),
        'mae': round(metrics.get('mae', 0), 2),
        'rmse': round(metrics.get('rmse', 0), 2),
        'total_listings': len(training_data) if training_data is not None else 0
    }
    
    return jsonify(stats)

@app.route('/api/market-data', methods=['GET'])
def get_market_data():
    """
    Get Market Trends Data
    ---
    tags:
      - Real Estate
    responses:
      200:
        description: Aggregated market data for charts
    """
    if not model: return jsonify({'error': 'Model not loaded'}), 500
    
    df = artifact.get('training_data')
    if df is None: return jsonify({'error': 'No data available'}), 500
    
    # 1. Top 5 Locations by Average Price
    top_locs = df.groupby('Location_Clean')['Price_Clean'].mean().sort_values(ascending=False).head(5)
    location_data = [{'name': loc, 'price': int(price)} for loc, price in top_locs.items()]
    
    # 2. Scatter Data (Area vs Price) - Sampled
    # Take a random sample of 100 points to keep payload light
    sample = df.sample(min(100, len(df)), random_state=42)
    scatter_data = [{'area': row['Area_Clean'], 'price': row['Price_Clean']} for _, row in sample.iterrows()]
    
    return jsonify({
        'location_data': location_data,
        'scatter_data': scatter_data,
        'anomalies': artifact.get('top_anomalies', [])
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
