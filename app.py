from flask import Flask, render_template, request, jsonify
from nltk.sentiment import SentimentIntensityAnalyzer
import nltk

# Create Flask app FIRST
app = Flask(__name__)

# Download lexicon
nltk.download("vader_lexicon", quiet=True)
sia = SentimentIntensityAnalyzer()

# Home route
@app.route("/")
def home():
    return render_template("index.html")
@app.route("/api/sentiment", methods=["POST"])
def sentiment_api():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()

    if not text:
        return jsonify({"error": "Text is required"}), 400

    scores = sia.polarity_scores(text)
    compound = scores["compound"]

    if compound >= 0.05:
        label = "Positive"
    elif compound <= -0.05:
        label = "Negative"
    else:
        label = "Neutral"

    # ✅ Better confidence: based on compound magnitude
    # 0.0 -> 50%, 1.0 -> 100% (and same for -1.0)
    confidence = int(round(50 + (abs(compound) * 50)))

    return jsonify({
        "label": label,
        "confidence": confidence,
        "pos": scores["pos"],
        "neu": scores["neu"],
        "neg": scores["neg"],
        "compound": compound
    })
if __name__ == "__main__":
    app.run(debug=True)
