import joblib
import pandas as pd

MODEL_FILE = 'real_estate_model.pkl'

try:
    artifact = joblib.load(MODEL_FILE)
    metrics = artifact.get('metrics', {})
    print("\n--- EXACT MODEL METRICS ---")
    print(f"Algorithm: {metrics.get('type')}")
    print(f"R2 Score: {metrics.get('r2')}")
    print(f"MAE: {metrics.get('mae')}")
    print(f"RMSE: {metrics.get('rmse')}")
    print("---------------------------")
except Exception as e:
    print(f"Error: {e}")
