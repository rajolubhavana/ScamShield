
import pandas as pd
from pathlib import Path

# Locate the dataset
BASE_DIR = Path(__file__).parent

DATASET_PATH = (
    BASE_DIR
    / "datasets"
    / "SMS PHISHING DATASET FOR MACHINE LEARNING AND PATTERN RECOGNITION"
    / "Dataset_5971.csv"
)

# Check whether the file exists
if not DATASET_PATH.exists():
    print("Dataset file not found!")
    print("Expected location:", DATASET_PATH)
    raise SystemExit

# Load dataset
df = pd.read_csv(DATASET_PATH, encoding="utf-8", encoding_errors="replace")

print("\n========== DATASET INFORMATION ==========")

# Dataset dimensions
print("\nTotal rows and columns:", df.shape)

# Column names
print("\nColumn names:")
print(df.columns.tolist())

# Missing values
print("\nMissing values:")
print(df.isnull().sum())

# Duplicate rows
print("\nDuplicate rows:", df.duplicated().sum())

# Label distribution
if "LABEL" in df.columns:
    print("\nLabel distribution:")
    print(df["LABEL"].value_counts(dropna=False))

# Display sample messages
if "TEXT" in df.columns:
    print("\nSample messages:")
    print(df["TEXT"].head(5).to_string(index=False))

print("\n========== INSPECTION COMPLETED ==========")
