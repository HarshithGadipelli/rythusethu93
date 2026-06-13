# IDE trigger: re-evaluating imports after pip install
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import joblib
import os
from pymongo import MongoClient

print("Rythu Sethu Advanced ML: Training Price Prediction Model...")

# 1. Fetch Dataset from MongoDB
try:
    client = MongoClient("mongodb://127.0.0.1:27017/")
    db = client["rythu_sethu"]
    cursor = db.ml_price_history.find({}, {"_id": 0, "timestamp": 0}) # Exclude unneeded fields
    data = list(cursor)
    
    if len(data) == 0:
        print("Error: No data found in ml_price_history collection!")
        exit(1)
        
    df = pd.DataFrame(data)
    print(f"Loaded {len(df)} historical agricultural records from MongoDB.")
    
except Exception as e:
    print(f"Database error: {e}")
    exit(1)

# 2. Preprocessing
print("Preprocessing data...")
# One-hot encode categorical variables
X = pd.get_dummies(df.drop(columns=["optimal_price"]), columns=["crop", "season"])
y = df["optimal_price"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# 3. Model Training
print("Training RandomForestRegressor...")
model = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42)
model.fit(X_train, y_train)

# 4. Evaluation
predictions = model.predict(X_test)
mse = mean_squared_error(y_test, predictions)
r2 = r2_score(y_test, predictions)

print(f"Model Training Complete!")
print(f"Mean Squared Error: {mse:.2f}")
print(f"R2 Score: {r2:.2f} ({(r2*100):.1f}% Accuracy)")

# 5. Save Model and Columns
model_path = os.path.join(os.path.dirname(__file__), "price_model.pkl")
columns_path = os.path.join(os.path.dirname(__file__), "model_columns.pkl")

joblib.dump(model, model_path)
joblib.dump(X.columns.tolist(), columns_path)

print(f"Model saved successfully to: {model_path}")
print(f"Model columns saved to: {columns_path}")
