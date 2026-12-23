import unittest
from budget import NOTICE, measure


class TokenTests(unittest.TestCase):
    def test_empty_document(self):
        self.assertEqual(set(measure("").values()), {0})

    def test_single_character(self):
        self.assertEqual(set(measure("A").values()), {1})

    def test_token_regression(self):
        self.assertEqual(measure(NOTICE), {"clean": 19, "line_breaks": 23, "spaced": 71})
