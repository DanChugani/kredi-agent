"""Measure text payloads only. No model calls or uploaded documents."""
import argparse
import tiktoken

NOTICE = "Bids close 12 January 2027. Award expected 25 January 2027."

def measure(text: str, encoding: str = "o200k_base") -> dict[str, int]:
    tokenizer = tiktoken.get_encoding(encoding)
    variants = {"clean": text, "line_breaks": text.replace(" ", "\n"),
                "spaced": " ".join(text)}
    return {key: len(tokenizer.encode_ordinary(value))
            for key, value in variants.items()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--encoding", choices=["o200k_base", "cl100k_base"],
                        default="o200k_base")
    parser.add_argument("--copies", type=int, default=10000)
    parser.add_argument("--rate", type=float, default=3, help="Input price per million")
    args = parser.parse_args()
    if args.copies < 1 or args.rate < 0:
        parser.error("Use positive volume and nonnegative pricing")
    counts = measure(NOTICE, args.encoding)
    print("Format         Tokens   Ratio   Input cost")
    for label, count in counts.items():
        cost = count * args.copies * args.rate / 1_000_000
        print(f"{label:14} {count:5}   {count/counts['clean']:.2f}x   {cost:.2f}")
