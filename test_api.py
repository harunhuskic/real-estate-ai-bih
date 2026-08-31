import unittest
import json
from app import app

class TestRealEstateAPI(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True

    def test_1_health_check(self):
        """Test if the stats endpoint returns model health info."""
        print("\nTesting System Health (/api/stats)...")
        response = self.app.get('/api/stats')
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertIn('r2_score', data)
        self.assertIn('model_type', data)
        print(f"✅ System Health OK. Model: {data['model_type']}, R²: {data['r2_score']}")

    def test_2_options_check(self):
        """Test if the options endpoint returns dropdown data."""
        print("\nTesting Data Options (/api/options)...")
        response = self.app.get('/api/options')
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertIn('Location', data)
        self.assertIn('Heating', data)
        self.assertGreater(len(data['Location']), 0)
        print(f"✅ Options Loaded. Locations: {len(data['Location'])}, Heating Types: {len(data['Heating'])}")

    def test_3_prediction_normal(self):
        """Test a standard prediction request."""
        print("\nTesting Normal Prediction...")
        payload = {
            "area": 50,
            "rooms": 2,
            "floor": 1,
            "location": "Grbavica", 
            "heating": "Centralno (gradsko)",
            "state": "Renoviran"
        }
        response = self.app.post('/api/predict', 
                                 data=json.dumps(payload),
                                 content_type='application/json')
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertIn('estimated_price', data)
        self.assertIn('currency', data)
        self.assertFalse(data['anomaly']['is_anomaly'], "Normal listing should not be flagged as anomaly")
        print(f"✅ Prediction Successful. Price: {data['estimated_price']} {data['currency']}")

    def test_4_prediction_anomaly(self):
        """Test if the AI correctly flags suspicious inputs."""
        print("\nTesting Anomaly Detection (Suspicious Input)...")
        # Extreme case: 500m2 for 1 room? Suspicious.
        payload = {
            "area": 500, 
            "rooms": 1,
            "floor": 1,
            "location": "Grbavica",
            "heating": "Centralno (gradsko)",
            "state": "Renoviran"
        }
        response = self.app.post('/api/predict', 
                                 data=json.dumps(payload),
                                 content_type='application/json')
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertTrue(data['anomaly']['is_anomaly'], "Suspicious listing WAS NOT flagged!")
        print(f"✅ Anomaly Caught! Score: {data['anomaly']['score']}")

if __name__ == '__main__':
    unittest.main()
