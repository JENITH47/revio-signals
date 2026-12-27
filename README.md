# Revio Signals

**Which complaint should a branch manager investigate this week?**

An independent AI/ML Engineer Intern assessment for Cynbit by Jenith. [Cynbit describes Revio](https://www.cynbit.in/products) as a product for review sync, sentiment, responses and multi-location oversight. This prototype tests a proposed extension. It finds a rising complaint category at one branch, shows the reviews behind it and suggests who could verify the issue.

[AI Opportunity Report](reports/AI-Opportunity.pdf) · [Technical Approach Report](reports/Technical-Approach.pdf) · [Download the demo and source](https://github.com/JENITH47/revio-signals/archive/refs/heads/main.zip)

## Run the demo in under a minute

1. Download the ZIP above and extract it. Open **index.html** in a modern browser. No server, installation, API key or internet connection is needed after download.
2. At **Malviya Nagar**, wait complaints rose from 1 of 12 to 5 of 12. Inspect the five comments. Move the minimum increase from 20 to 35 percentage points to suppress the alert.
3. Select **Reset demo**, then **Civil Lines**. Billing complaints rose from 1 of 12 to 3 of 12, below the default threshold.
4. Click **Add review** with the prefilled one-star example. The count reaches 4 of 13 and the increase reaches 22.4 points. Adding it again leaves the counts unchanged.
5. Select **Needs a check** to inspect uncertain cases. Use fictional text only. Reset or reload to discard changes.

![Offline dashboard showing five current wait complaints, the previous week's comparison and recommended verification step](reports/preview.png)

## How the decision works

- Python learns character TF-IDF features and multinomial logistic regression from [100 synthetic complaints](data/train.tsv). The browser uses the exported IDF values, coefficients and intercepts in [model.js](model.js).
- Only 1–3 star reviews enter the classifier. The five labels are Wait, Billing, Cleanliness, Staff and Other. The model abstains if it has no matching features, the top score is below 0.35 or the margin is below 0.08.
- Each issue's weekly rate uses **all unique branch reviews** as the denominator, including high ratings and uncertain cases. Duplicate text within one branch-week is counted once after case and whitespace normalization.
- The default rule requires at least 10 reviews in both weeks, 3 current mentions and a rise of 20 percentage points. It is a triage heuristic. It cannot identify a cause or prove a trend.
- Each suggestion is fixed text. No external action is taken. The [48 sample reviews](sample.js) are fictional and separate from the classifier evaluation.

## Reproduce the evaluation

Tested with Python 3.10 and Node.js 24. From the repository root in PowerShell, run the following commands. Node tests can also run independently on the committed model.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe train.py
node --test test.cjs
```

On macOS or Linux use `python3` and `.venv/bin/python` for the corresponding Python commands. Training regenerates [model.js](model.js) and [evaluation.json](evaluation.json). The latter includes confusion matrices in the listed label order, with true labels in rows, predictions in columns and individual test results. [The tests](test.cjs) compare all 50 browser predictions with Python and check alert boundaries, isolation, deduplication and low-volume handling.

| Method | Correct | Macro F1 | Coverage |
| --- | ---: | ---: | ---: |
| Exact keyword matching | 32/50 | 0.672 | 100% |
| Logistic regression | 40/50 | 0.800 | 100% |
| Logistic regression with abstention | 33/34 accepted | — | 68% |

The filter sends 16 of 50 reviews to a person. One accepted error is “Room was freezing”, classified as Cleanliness. The [fixed test set](data/test.tsv) shares the training data's synthetic origin. These scores do not estimate real-world accuracy or alert usefulness.

## Before a pilot

The English-only model can miss sarcasm, mixed topics and complaints in high-rated reviews. Its scores are uncalibrated. Duplicate text may come from different people. The small weekly samples are sensitive to one extra review. See the [data card](data/README.md) and technical report for limitations, privacy controls and a validation plan. This demo has no connection to Cynbit accounts or customer data.
