
import joblib
from pathlib import Path

# Locate saved model
BASE_DIR = Path(__file__).resolve().parents[1]

MODEL_PATH = BASE_DIR / "artifacts" / "message_classifier.joblib"

# Load trained model
model = joblib.load(MODEL_PATH)

print("\n===== SCAMSHIELD MESSAGE TESTER =====")

while True:
    message = input("\nEnter a message (or type exit): ")

    if message.strip().lower() == "exit":
        print("ScamShield testing completed!")
        break

    if len(message.strip()) < 3:
        print("Please enter a longer message.")
        continue

    prediction = model.predict([message])[0]

    print("\nClassification:", prediction.upper())

    if prediction == "normal":
        print("Risk category: Normal")
        print("Recommendation: No scam indicators identified by this model.")

    elif prediction == "spam":
        print("Risk category: Spam")
        print("Recommendation: Be cautious of unwanted promotional messages.")

    elif prediction == "scam":
        print("Risk category: Scam")
        print("Recommendation: Do not share sensitive information or follow suspicious links.")

