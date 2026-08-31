import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
import joblib
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score

def generate():
    MODEL_FILE = 'real_estate_model.pkl'
    OUTPUT_IMAGE = 'actual_vs_predicted.png'
    
    print(f"Loading model from {MODEL_FILE}...")
    try:
        artifact = joblib.load(MODEL_FILE)
    except Exception as e:
        print(f"Error loading model: {e}")
        return

    # Extract data and configuration from the artifact
    # This ensures we use the exact same data and features as training
    if 'training_data' not in artifact:
        print("Error: 'training_data' not found in artifact. Cannot reproduce split.")
        return
        
    df = artifact['training_data']
    features = artifact['features']
    model = artifact['model']
    
    # Verify columns exist
    if 'Price_Clean' not in df.columns:
        print("Error: Target 'Price_Clean' not found in training data.")
        return
        
    # Recreate X and y
    print("Preparing data...")
    X = df[features]
    y = df['Price_Clean']
    
    # Replicate the split used in training
    # Must use same random_state=42 and test_size=0.2
    print("Splitting data (random_state=42)...")
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Predict
    print("Generating predictions...")
    y_pred = model.predict(X_test)
    
    # Calculate R2 for the plot title
    r2 = r2_score(y_test, y_pred)
    print(f"R2 Score on Test Set: {r2:.4f}")
    
    # Plotting
    print("Creating plot...")
    plt.figure(figsize=(10, 8))
    sns.set_style("whitegrid")
    
    # Scatter plot
    # Alpha controls transparency, helps visualize density in the "cloud"
    plt.scatter(y_test, y_pred, alpha=0.6, color='#2c3e50', edgecolor='w', s=70, label='Data Points')
    
    # Perfect Prediction Line (Diagonal)
    # Using min/max of both actual and predicted to frame the line correctly
    min_val = min(y_test.min(), y_pred.min())
    max_val = max(y_test.max(), y_pred.max())
    plt.plot([min_val, max_val], [min_val, max_val], color='#e74c3c', linestyle='--', linewidth=2.5, label='Perfect Prediction')
    
    plt.xlabel('Actual Price (KM)', fontsize=12)
    plt.ylabel('Predicted Price (KM)', fontsize=12)
    plt.title(f'Actual Price vs. Predicted Price\nR² = {r2:.4f}', fontsize=16)
    plt.legend()
    
    # Save
    plt.tight_layout()
    plt.savefig(OUTPUT_IMAGE, dpi=300)
    print(f"Graph saved to {OUTPUT_IMAGE}")

if __name__ == '__main__':
    generate()
