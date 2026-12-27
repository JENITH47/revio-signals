"""Fit a linear review classifier, export browser weights and audit errors."""
import csv
import json
import re
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix

ROOT = Path(__file__).resolve().parent
KEYWORDS = {
    "Wait": "queue slow late wait delay minutes hour line",
    "Billing": "bill charge refund payment receipt card invoice fee",
    "Cleanliness": "dirty sticky smell filthy hygiene clean hair",
    "Staff": "rude unfriendly unhelpful ignored impolite attitude",
}


def normalize(text):
    return re.sub("[^a-z0-9]+", " ", text.lower()).strip()


def baseline(text):
    words = set(normalize(text).split())
    for label, terms in KEYWORDS.items():
        if words.intersection(terms.split()):
            return label
    return "Other"


def load(split):
    with (ROOT / "data" / f"{split}.tsv").open(encoding="utf-8") as file:
        rows = list(csv.DictReader(file, delimiter="\t"))
    return [normalize(row["text"]) for row in rows], [row["label"] for row in rows]


def train():
    texts, labels = load("train")
    test, truth = load("test")
    assert len(set(texts + test)) == len(texts + test), "Duplicate text"
    vectorizer = TfidfVectorizer(analyzer="char", ngram_range=(3, 5), lowercase=False)
    model = LogisticRegression(C=5, max_iter=1000, random_state=42)
    model.fit(vectorizer.fit_transform(texts), labels)
    matrix = vectorizer.transform(test)
    predicted = model.predict(matrix)
    probs = model.predict_proba(matrix)
    classes = model.classes_.tolist()
    # Keep full precision so JS can reproduce the Python decisions.
    weights = np.column_stack([vectorizer.idf_, model.coef_.T])
    payload = {
        "labels": classes,
        "bias": model.intercept_.tolist(),
        "features": dict(zip(vectorizer.get_feature_names_out(), weights.tolist())),
        "minScore": 0.35,
        "minGap": 0.08,
    }
    export = json.dumps(payload, separators=(",", ":"), allow_nan=False)
    (ROOT / "model.js").write_text(f"const model = {export};\n", encoding="utf-8")

    report = {"labels": classes}
    for name, guesses in [("keywords", list(map(baseline, test))), ("model", predicted)]:
        scores = classification_report(truth, guesses, output_dict=True, zero_division=0)
        report[name] = {
            "accuracy": scores["accuracy"],
            "macroF1": scores["macro avg"]["f1-score"],
            "confusion": confusion_matrix(truth, guesses, labels=classes).tolist(),
        }
        print(name, report[name])
    cases = []
    for text, expected, guess, distribution in zip(test, truth, predicted, probs):
        second, first = sorted(distribution)[-2:]
        uncertain = first < payload["minScore"] or first - second < payload["minGap"]
        cases.append(dict(text=text, expected=expected, predicted=guess,
                          score=float(first), route="Check" if uncertain else guess))
    report["cases"] = cases
    accepted = [c for c in cases if c["route"] != "Check"]
    print("Accepted", len(accepted), "correct", sum(c["route"] == c["expected"] for c in accepted))
    for case in cases:
        if case["expected"] != case["predicted"]:
            print(case)
    (ROOT / "evaluation.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    train()
