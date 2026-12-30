
import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).parent

DATASET_PATH = (
    BASE_DIR / "datasets"
    / "SMS PHISHING DATASET FOR MACHINE LEARNING AND PATTERN RECOGNITION"
    / "Dataset_5971.csv"
)

OUTPUT_DIR = BASE_DIR / "datasets" / "processed"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Load original dataset
df = pd.read_csv(DATASET_PATH, encoding="utf-8", encoding_errors="replace")

print("Original dataset:", df.shape)

# Standardize label capitalization and spaces
df["LABEL"] = df["LABEL"].astype(str).str.strip().str.lower()

# Map original labels to ScamShield labels
label_mapping = {
    "ham": "normal",
    "spam": "spam",
    "smishing": "scam"
}

df["LABEL"] = df["LABEL"].map(label_mapping)

# Check for unexpected labels
if df["LABEL"].isna().any():
    print("Unexpected labels found!")
    print(df[df["LABEL"].isna()])
    raise ValueError("Please inspect unexpected labels.")

# Remove exact duplicate rows
df = df.drop_duplicates().reset_index(drop=True)

# Keep message text and classification
clean_df = df[["TEXT", "LABEL"]].copy()

# Save cleaned dataset
output_path = OUTPUT_DIR / "clean_messages.csv"
clean_df.to_csv(output_path, index=False)

print("\nPreprocessing completed!")
print("Clean dataset shape:", clean_df.shape)
print("\nClass distribution:")
print(clean_df["LABEL"].value_counts())

print("\nSaved to:", output_path)
