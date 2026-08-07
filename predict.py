"""
Trains the RandomForest water-quality classifier from the synthetic dataset
and saves it to water_model.pkl. Run this once (or whenever the training
data changes) before starting app.py.
"""

import os
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
import joblib

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "Synthetic_Water_Quality_Training_Dataset11.xlsx")
MODEL_PATH = os.path.join(BASE_DIR, "water_model.pkl")

# Load synthetic training data
train = pd.read_excel(DATA_PATH)

# Features
X_train = train[[
    "PH_VALUE",
    "TDS in(ppm)",
    "TEMPERATURE"
]]

# Target
y_train = train["Quality"]

# Create Random Forest model
model = RandomForestClassifier(
    n_estimators=100,
    random_state=42
)

# Train the model
model.fit(X_train, y_train)
print("Model trained successfully!")

joblib.dump(model, MODEL_PATH)
print(f"Model saved to {MODEL_PATH}")
