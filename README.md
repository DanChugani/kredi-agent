# Document AI engineering

**Dan Chugani · Northmind Labs**

Two independent Python projects explore the reliability and cost of processing procurement documents. Each branch includes a runnable example, synthetic data and regression tests. Neither requires an API key.

| Project | Engineering question | What to try |
|---|---|---|
| [Tender deadline validation](https://github.com/DanChugani/kredi-agent/tree/deadline-validation) | Can a genuine quotation support an obsolete deadline? | Reverse the order of a notice and its amendment. The revised date still wins. |
| [OCR token cost benchmark](https://github.com/DanChugani/kredi-agent/tree/ocr-token-budget) | How much does text layout affect input costs? | Change the tokenizer or price and compare three renderings of the same notice. |

The examples use synthetic inputs. The results describe these fixtures only.
