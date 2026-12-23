# OCR token cost benchmark

**Dan Chugani · Northmind Labs** | Python 3.11+ · Synthetic data · No API keys

How much can OCR spacing change the cost of processing the same notice? Compare three text layouts and estimate input costs at your own volume and price. The tokenizer downloads its vocabulary on first use.

## Run the demo and tests

```bash
git clone --single-branch --branch ocr-token-budget https://github.com/DanChugani/kredi-agent.git ocr-token-budget
cd ocr-token-budget
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python budget.py --copies 10000 --rate 3
python -m unittest -v
```

## Measured results

[Token benchmark](budget.py) · Try a second vocabulary with `python budget.py --encoding cl100k_base`.

The benchmark renders one notice three ways and counts the resulting tokens with o200k_base. The cost column assumes 10,000 separate copies at an illustrative $3 per million input tokens.

| Text representation | Tokens | Relative size | Example input cost |
|---|---:|---:|---:|
| Original | 19 | 1.00× | $0.57 |
| Spaces replaced with line breaks | 23 | 1.21× | $0.69 |
| Space between every character | 71 | 3.74× | $2.13 |

**Decision.** Profile representative scans before pricing a document workflow. Test any cleanup against identifiers, amounts and table boundaries. This single synthetic example excludes prompt overhead, output, OCR fees, retries and review time.


[All document AI demos](https://github.com/DanChugani/kredi-agent/tree/ai-labs)
