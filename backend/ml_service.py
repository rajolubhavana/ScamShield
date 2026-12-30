
import joblib
from pathlib import Path
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS

# Locate the trained ML model
BASE_DIR = Path(__file__).resolve().parents[1]

MODEL_PATH = (
    BASE_DIR
    / "machine_learning"
    / "artifacts"
    / "message_classifier.joblib"
)

# Load the trained model once
if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Trained ML model not found at: {MODEL_PATH}"
    )

model = joblib.load(MODEL_PATH)

# Common words that provide little value as displayed features
STOP_WORDS = set(ENGLISH_STOP_WORDS) | {
    "hello",
    "hi",
    "dear",
    "thanks",
    "thank",
    "regards",
    "please",
}


def analyze_message(message: str) -> dict:
    """
    Predict message category and identify influential
    TF-IDF features for the predicted class.
    """

    # Get prediction from the trained ML model
    prediction = str(model.predict([message])[0])

    # Access pipeline components
    vectorizer = model.named_steps["tfidf"]
    classifier = model.named_steps["classifier"]

    # Convert message into TF-IDF features
    tfidf_values = vectorizer.transform([message])

    # Get feature names
    feature_names = vectorizer.get_feature_names_out()

    # Find predicted class index
    class_index = list(classifier.classes_).index(prediction)

    # Calculate feature contributions
    contributions = (
        tfidf_values.multiply(
            classifier.coef_[class_index]
        )
    ).toarray()[0]

    # Sort features by contribution, highest first
    top_indices = contributions.argsort()[::-1]

    influential_features = []

    for index in top_indices:

        contribution = float(contributions[index])

        # Ignore non-positive contributions
        if contribution <= 0:
            continue

        feature = str(feature_names[index]).lower()

        # Ignore features made entirely of common stop words
        words = feature.split()

        if all(word in STOP_WORDS for word in words):
            continue

        influential_features.append({
            "feature": feature,
            "contribution": round(contribution, 4)
        })

        # Keep the top five meaningful features
        if len(influential_features) == 5:
            break

    return {
        "prediction": prediction,
        "influential_features": influential_features
    }


def predict_message(message: str) -> str:
    """
    Maintain compatibility with existing code.
    """
    return analyze_message(message)["prediction"]
