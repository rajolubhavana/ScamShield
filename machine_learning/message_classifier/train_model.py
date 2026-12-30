
import pandas as pd
import joblib
import json

from pathlib import Path

from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer

from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC

from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    classification_report,
    confusion_matrix
)

# --------------------------------------------------
# 1. Project paths
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parents[1]

DATASET_PATH = (
    BASE_DIR / "datasets" / "processed" / "clean_messages.csv"
)

ARTIFACT_DIR = BASE_DIR / "artifacts"
EVALUATION_DIR = BASE_DIR / "evaluation"

ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
EVALUATION_DIR.mkdir(parents=True, exist_ok=True)

# --------------------------------------------------
# 2. Load dataset
# --------------------------------------------------

if not DATASET_PATH.exists():
    raise FileNotFoundError(
        f"Processed dataset not found: {DATASET_PATH}"
    )

df = pd.read_csv(DATASET_PATH)

df = df.dropna(subset=["TEXT", "LABEL"])

X = df["TEXT"].astype(str)
y = df["LABEL"].astype(str)

print("=" * 60)
print("SCAMSHIELD MESSAGE CLASSIFIER TRAINING")
print("=" * 60)

print("\nDataset loaded:", df.shape)

print("\nClass distribution:")
print(y.value_counts())

# --------------------------------------------------
# 3. Split dataset
# --------------------------------------------------

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

print("\nTraining samples:", len(X_train))
print("Testing samples:", len(X_test))

# --------------------------------------------------
# 4. Define ML algorithms
# --------------------------------------------------

models = {
    "Naive Bayes": MultinomialNB(),

    "Logistic Regression": LogisticRegression(
        max_iter=2000,
        class_weight="balanced"
    ),

    "Linear SVM": LinearSVC(
        class_weight="balanced",
        random_state=42
    )
}

results = {}
trained_models = {}
classification_reports = {}

# --------------------------------------------------
# 5. Train and evaluate models
# --------------------------------------------------

for model_name, classifier in models.items():

    print("\n" + "=" * 60)
    print("Training:", model_name)
    print("=" * 60)

    pipeline = Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                lowercase=True,
                ngram_range=(1, 2),
                min_df=2,
                max_df=0.95,
                sublinear_tf=True
            )
        ),
        ("classifier", classifier)
    ])

    # Train model
    pipeline.fit(X_train, y_train)

    # Predict test data
    predictions = pipeline.predict(X_test)

    # Calculate evaluation metrics
    accuracy = accuracy_score(y_test, predictions)

    precision, recall, f1, _ = (
        precision_recall_fscore_support(
            y_test,
            predictions,
            average="macro",
            zero_division=0
        )
    )

    results[model_name] = {
        "accuracy": float(accuracy),
        "macro_precision": float(precision),
        "macro_recall": float(recall),
        "macro_f1": float(f1)
    }

    trained_models[model_name] = pipeline

    # Generate detailed classification report
    report = classification_report(
        y_test,
        predictions,
        zero_division=0,
        output_dict=True
    )

    classification_reports[model_name] = report

    print("\nAccuracy:", round(accuracy, 4))
    print("Macro Precision:", round(precision, 4))
    print("Macro Recall:", round(recall, 4))
    print("Macro F1:", round(f1, 4))

    print("\nClassification Report:")

    print(
        classification_report(
            y_test,
            predictions,
            zero_division=0
        )
    )

    # Generate confusion matrix
    labels = ["normal", "spam", "scam"]

    cm = confusion_matrix(
        y_test,
        predictions,
        labels=labels
    )

    cm_df = pd.DataFrame(
        cm,
        index=labels,
        columns=labels
    )

    # Save confusion matrix
    confusion_path = (
        EVALUATION_DIR /
        f"{model_name.lower().replace(' ', '_')}_confusion_matrix.csv"
    )

    cm_df.to_csv(confusion_path)

    print("Confusion matrix saved:", confusion_path)

# --------------------------------------------------
# 6. Select best model using macro F1
# --------------------------------------------------

best_model_name = max(
    results,
    key=lambda name: results[name]["macro_f1"]
)

best_model = trained_models[best_model_name]

# --------------------------------------------------
# 7. Save best trained model
# --------------------------------------------------

MODEL_PATH = ARTIFACT_DIR / "message_classifier.joblib"

joblib.dump(
    best_model,
    MODEL_PATH
)

# --------------------------------------------------
# 8. Save model comparison
# --------------------------------------------------

with open(
    EVALUATION_DIR / "model_comparison.json",
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        results,
        file,
        indent=4
    )

# --------------------------------------------------
# 9. Save classification reports
# --------------------------------------------------

with open(
    EVALUATION_DIR / "classification_reports.json",
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        classification_reports,
        file,
        indent=4
    )

# --------------------------------------------------
# 10. Display final results
# --------------------------------------------------

print("\n" + "=" * 60)
print("FINAL MODEL COMPARISON")
print("=" * 60)

for name, metrics in results.items():

    print(f"\n{name}:")

    for metric, value in metrics.items():

        print(f"{metric}: {value:.4f}")

print("\n" + "=" * 60)
print("BEST MODEL:", best_model_name)
print("=" * 60)

print("\nSaved model:", MODEL_PATH)

print("\nEvaluation files saved in:", EVALUATION_DIR)

print("\nTraining and evaluation completed successfully!")
