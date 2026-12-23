"""Check proposed ISO deadlines against a small, explicit notice grammar."""
import re
from datetime import date

CLAUSE = re.compile(r"(Bids close|Revised closing date) (\d{4}-\d{2}-\d{2})\.")

def review(source: str, candidate: str | None, quote: str | None) -> str:
    """One clause per line. Revisions supersede originals. Conflicts go to review."""
    original, revised = set(), set()
    for line in source.splitlines():
        match = CLAUSE.fullmatch(line)
        if not match:
            if line.startswith(("Bids close", "Revised closing date")):
                return "REVIEW_FORMAT"
            continue
        kind, value = match.groups()
        try:
            date.fromisoformat(value)
        except ValueError:
            return "REVIEW_DATE"
        bucket = original if kind == "Bids close" else revised
        bucket.add((value, line))
    active = revised or original
    if not active:
        return "REVIEW_MISSING"
    if len(active) > 1:
        return "REVIEW_CONFLICT"
    return "SUPPORTED" if (candidate, quote) in active else "REVIEW_EVIDENCE"


if __name__ == "__main__":
    original = "Bids close 2027-01-12."
    revision = "Revised closing date 2027-01-19."
    notice = original + "\n" + revision
    for value, evidence in [("2027-01-12", original), ("2027-01-19", revision)]:
        print(value, review(notice, value, evidence))
