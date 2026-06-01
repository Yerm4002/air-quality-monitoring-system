from flask import Flask, jsonify
from supabase import create_client
from dotenv import load_dotenv

import pandas as pd
import numpy as np
import tensorflow as tf
import joblib
import json
import os

# ==========================================
# CONFIG
# ==========================================

load_dotenv("../backend/.env")

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

supabase = create_client(
    SUPABASE_URL,
    SUPABASE_KEY
)

MODEL_DIR = "models"

model = tf.keras.models.load_model(
    f"{MODEL_DIR}/aqi_lstm_final.keras"
)

feature_scaler = joblib.load(
    f"{MODEL_DIR}/feature_scaler_final.pkl"
)

target_scaler = joblib.load(
    f"{MODEL_DIR}/target_scaler_final.pkl"
)

with open(f"{MODEL_DIR}/model_metadata.json") as f:
    meta = json.load(f)

SEQ_LEN = meta["seq_len"]
FORECAST_HORIZON = meta["forecast_horizon"]

feature_cols = meta["feature_cols"]
output_cols = meta["output_cols"]

app = Flask(__name__)

# ==========================================
# HELPERS
# ==========================================

station_map = {
    1: "Zenica1",
    2: "Zenica2",
    3: "Zenica3",
    4: "Zenica4",
    5: "Zenica5",
    6: "Visoko",
    7: "Maglaj",
    8: "Tesanj",
    9: "Kakanj1",
}

pollutant_map = {
    2: "PM10",
    3: "NO2",
    4: "SO2",
}


def add_cyclic(df):
    df["hour_sin"] = np.sin(2 * np.pi * df.index.hour / 24)
    df["hour_cos"] = np.cos(2 * np.pi * df.index.hour / 24)

    df["day_sin"] = np.sin(2 * np.pi * df.index.dayofyear / 365)
    df["day_cos"] = np.cos(2 * np.pi * df.index.dayofyear / 365)

    df["month_sin"] = np.sin(2 * np.pi * df.index.month / 12)
    df["month_cos"] = np.cos(2 * np.pi * df.index.month / 12)

    return df


def load_last_72h():

    res = (
        supabase
        .table("measurements")
        .select("*")
        .order("timestamp", desc=True)
        .limit(6000)
        .execute()
    )

    rows = res.data

    df = pd.DataFrame(rows)

    df["timestamp"] = pd.to_datetime(df["timestamp"])

    df["feature"] = df.apply(
        lambda r:
        f"{station_map.get(r['station_id'])}_{pollutant_map.get(r['pollutant_id'])}"
        if r["pollutant_id"] in pollutant_map else None,
        axis=1
    )

    df = df[df["feature"].notna()]

    wide = df.pivot_table(
        index="timestamp",
        columns="feature",
        values="value",
        aggfunc="last"
    )

    wide = wide.sort_index()

    # add missing columns
    for col in feature_cols:
        if col not in wide.columns:
            wide[col] = 0

    wide = add_cyclic(wide)

    wide = wide[feature_cols]

    # VERY IMPORTANT
    wide = (
        wide
        .ffill()
        .bfill()
        .fillna(0)
    )

    return wide.tail(SEQ_LEN)


# ==========================================
# ROUTE
# ==========================================

@app.route("/forecast")
def forecast():

    latest = load_last_72h()

    print("===== DEBUG INPUT =====")
    print("shape:", latest.shape)
    print("NaN total:", latest.isna().sum().sum())
    print("Columns with NaN:")
    print(
        latest.columns[
            latest.isna().any()
        ].tolist()
    )

    X = feature_scaler.transform(
        latest
    )

    print("===== AFTER SCALE =====")
    print(
        "X min/max:",
        np.nanmin(X),
        np.nanmax(X)
    )
    print(
        "NaN in X:",
        np.isnan(X).sum()
    )

    X = np.expand_dims(
        X,
        axis=0
    )

    preds_scaled = model.predict(X)

    print("===== PREDS =====")
    print(
        "preds min/max:",
        np.nanmin(preds_scaled),
        np.nanmax(preds_scaled)
    )
    print(
        "NaN preds:",
        np.isnan(preds_scaled).sum()
    )

    preds_scaled = np.clip(
        preds_scaled,
        0,
        1
    )

    flat = preds_scaled.reshape(
        -1,
        len(output_cols)
    )

    preds_real = target_scaler.inverse_transform(
        flat
    )

    preds_real = preds_real.reshape(
        FORECAST_HORIZON,
        len(output_cols)
    )

    result = []

    for h in range(FORECAST_HORIZON):

        row = {}

        for i, col in enumerate(output_cols):
            row[col] = round(
                float(preds_real[h][i]),
                2
            )

        result.append(row)

    return jsonify(result)


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )