# Document AI • Evidence and cost

**Dan Chugani · Northmind Labs** | Python 3.11+ · Synthetic procurement data · No API keys

A tender closes on January 12. An amendment moves the deadline to January 19. An AI assistant returns the original date with a perfectly accurate quotation. Should that date enter the bid calendar?

This standalone portfolio branch explores two decisions in document automation. **Which extracted fields need human review? How much input capacity does poor OCR consume?** Both experiments run locally, independently of the application on main.

## Run in under a minute

```bash
git clone --single-branch --branch ai-labs https://github.com/DanChugani/kredi-agent.git document-ai
cd document-ai
python3 evidence.py
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python budget.py --copies 10000 --rate 3
python -m unittest -v
```

The first demo uses the standard library. The second downloads a tokenizer vocabulary on first use. Neither sends text to a model.

## 01 · Check the evidence before accepting a deadline

[Review logic](evidence.py) · [Regression tests](test_labs.py)

```mermaid
flowchart TD
    A[Notice and amendments] --> B[Parse dated clauses]
    B --> C[Resolve revisions]
    C --> D{One controlling date?}
    D -->|No| E[Human review]
    D -->|Yes| F{Candidate and quote match?}
    F -->|No| E
    F -->|Yes| G[Supported draft]
```

| Proposed date | Verbatim evidence | Result |
|---|---|---|
| 2027-01-12 | Bids close 2027-01-12. | REVIEW_EVIDENCE |
| 2027-01-19 | Revised closing date 2027-01-19. | SUPPORTED |

The validator compares a simulated model response against the active clause. Reordering the document leaves the result unchanged. Two distinct revised dates trigger review even if one matches the proposed answer.

**Boundary.** The example recognizes two English clause formats, one per line, with ISO dates. Other wording can go undetected. A real pilot would require document version tracking, page anchors, coverage checks and a reviewer before calendar updates. No external writes occur here.

## 02 · Measure the cost of OCR noise

[Token benchmark](budget.py) · Try a second vocabulary with `python budget.py --encoding cl100k_base`.

The benchmark renders one notice three ways and counts the resulting tokens with o200k_base. The cost column assumes 10,000 separate copies at an illustrative $3 per million input tokens.

| Text representation | Tokens | Relative size | Example input cost |
|---|---:|---:|---:|
| Original | 19 | 1.00× | $0.57 |
| Spaces replaced with line breaks | 23 | 1.21× | $0.69 |
| Space between every character | 71 | 3.74× | $2.13 |

**Decision.** Profile representative scans before pricing a document workflow. Test any cleanup against identifiers, amounts and table boundaries. This single synthetic example excludes prompt overhead, output, OCR fees, retries and review time.

## How to evaluate a client pilot

Reserve unseen document families for evaluation. Have reviewers label the controlling date and supporting clause independently. Track wrong dates accepted, valid dates sent to review, and total cost per verified document. Investigate each stale date that passes validation before expanding the pilot.

The eight tests exercise the implementation against fixed examples. Model accuracy on client documents remains unmeasured.
