"""
Water Quality Prediction — Flask backend
Loads the pre-trained RandomForest model (water_model.pkl) and exposes:
  GET  /          -> renders the console UI (templates/index.html)
  POST /predict   -> takes {ph, tds, temp} and returns the predicted quality
                      class plus the model's class probabilities
"""

from flask import Flask, render_template, request, jsonify
import joblib
import pandas as pd

app = Flask(__name__)

# ---------------------------------------------------------------------------
# Load the trained model once at startup
# ---------------------------------------------------------------------------
MODEL_PATH = "water_model.pkl"
model = joblib.load(MODEL_PATH)

# Feature order the model was trained on (see predict.py)
FEATURE_COLUMNS = ["PH_VALUE", "TDS in(ppm)", "TEMPERATURE"]

# Reasonable input bounds, used for both server-side validation and to
# drive the slider ranges shown in the UI (kept in sync in script.js)
BOUNDS = {
    "ph": (0, 14),
    "tds": (0, 2000),
    "temp": (0, 45),
}


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json(silent=True) or {}

    # ---- validate ---------------------------------------------------------
    try:
        ph = float(data.get("ph"))
        tds = float(data.get("tds"))
        temp = float(data.get("temp"))
    except (TypeError, ValueError):
        return jsonify({"error": "ph, tds and temp must all be numbers."}), 400

    errors = []
    if not (BOUNDS["ph"][0] <= ph <= BOUNDS["ph"][1]):
        errors.append(f"pH must be between {BOUNDS['ph'][0]} and {BOUNDS['ph'][1]}.")
    if not (BOUNDS["tds"][0] <= tds <= BOUNDS["tds"][1]):
        errors.append(f"TDS must be between {BOUNDS['tds'][0]} and {BOUNDS['tds'][1]} ppm.")
    if not (BOUNDS["temp"][0] <= temp <= BOUNDS["temp"][1]):
        errors.append(f"Temperature must be between {BOUNDS['temp'][0]} and {BOUNDS['temp'][1]} °C.")
    if errors:
        return jsonify({"error": " ".join(errors)}), 400

    # ---- predict ------------------------------------------------------------
    sample = pd.DataFrame([[ph, tds, temp]], columns=FEATURE_COLUMNS)
    prediction = model.predict(sample)[0]

    probabilities = {}
    if hasattr(model, "predict_proba"):
        proba = model.predict_proba(sample)[0]
        probabilities = {
            label: round(float(p), 4) for label, p in zip(model.classes_, proba)
        }

    return jsonify({
        "prediction": prediction,
        "probabilities": probabilities,
        "input": {"ph": ph, "tds": tds, "temp": temp},
    })


if __name__ == "__main__":
    app.run(debug=True)
