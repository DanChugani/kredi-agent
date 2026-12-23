import unittest
from evidence import review
from budget import NOTICE, measure

A = "Bids close 2027-01-12."
B = "Revised closing date 2027-01-19."
D = "2027-01-19"


class EvidenceTests(unittest.TestCase):
    def test_revision_wins_in_either_order(self):
        for source in (A + "\n" + B, B + "\n" + A):
            self.assertEqual(review(source, D, B), "SUPPORTED")

    def test_real_but_stale_quote(self):
        self.assertEqual(review(A + "\n" + B, "2027-01-12", A), "REVIEW_EVIDENCE")

    def test_wrong_quote(self):
        self.assertEqual(review(B, D, A), "REVIEW_EVIDENCE")

    def test_conflicting_revisions(self):
        source = B + "\nRevised closing date 2027-01-20."
        self.assertEqual(review(source, D, B), "REVIEW_CONFLICT")

    def test_missing(self):
        self.assertEqual(review("Award expected 2027-01-19.", None, None), "REVIEW_MISSING")

    def test_invalid_calendar_date(self):
        self.assertEqual(review("Bids close 2027-02-30.", D, B), "REVIEW_DATE")

    def test_unparsed_revision(self):
        self.assertEqual(review(A + "\nRevised closing date TBD", D, B), "REVIEW_FORMAT")

    def test_token_regression(self):
        self.assertEqual(measure(NOTICE), {"clean": 19, "line_breaks": 23, "spaced": 71})
