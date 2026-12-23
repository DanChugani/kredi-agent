# Tender deadline validation

**Dan Chugani · Northmind Labs** | Python 3.11+ · Synthetic data · No API keys

A tender closes on January 12. An amendment moves the deadline to January 19. An AI assistant returns the original date with a perfectly accurate quotation. Should that date enter the bid calendar? This standalone Python demo checks the proposed date and source quote before a reviewer acts.

## Run the demo and tests

```bash
git clone --single-branch --branch deadline-validation https://github.com/DanChugani/kredi-agent.git deadline-validation
cd deadline-validation
python3 evidence.py
python3 -m unittest -v
```

## Decision flow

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


[All document AI demos](https://github.com/DanChugani/kredi-agent/tree/ai-labs)
