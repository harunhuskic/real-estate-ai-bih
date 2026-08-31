# Real Estate AI - Bosnia and Herzegovina

A full-stack graduation project for exploring Sarajevo real-estate listings, estimating property prices, finding comparable listings, and visualizing market patterns.

## What it demonstrates

- A Flask REST API with Swagger documentation and CORS support
- A React 19 and Vite interface with English/Bosnian localization
- Random Forest and Decision Tree regression experiments
- K-nearest-neighbor comparable-property search
- Isolation Forest anomaly detection for unusual property inputs
- Feature-importance explanations and Recharts market dashboards
- A Puppeteer data-collection and Python preprocessing pipeline
- API-level tests covering health, options, prediction, and anomaly flows

## Architecture

```text
Puppeteer scraper -> CSV preprocessing -> model training
                                      -> Flask API -> React dashboard
```

## Historical evaluation

The saved project run used 1,129 listings and reported:

- R2 score: 0.565
- Mean absolute error: 90,931.83 KM
- Root mean squared error: 133,579.33 KM

These are historical experiment results, not a production accuracy guarantee. Dataset composition, listing quality, and market changes can materially affect performance.

## Local setup

### Model and API

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
npm install
node scraper/scrape.js
python process_data.py
python train_model.py
python app.py
```

The repository intentionally excludes scraped datasets and the generated model artifact. Review the source website's terms and robots policy before collecting data.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend expects the Flask API on `http://localhost:5000`.

## Selected outputs

![Actual vs predicted prices](actual_vs_predicted.png)

![Feature importance](feature_importance.png)

## Notes

This repository is intended as an educational portfolio project. Predictions should not be used for financial, valuation, lending, or investment decisions.

