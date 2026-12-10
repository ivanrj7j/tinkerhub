import unittest

from workload import recommend_workload


class WorkloadRecommendationTests(unittest.TestCase):
    def setUp(self):
        self.request = {
            "nurses": [{"id": "nurse-a"}, {"id": "nurse-b"}],
            "admissions": [
                {"id": "bed-1", "current_owner_id": "nurse-a", "tasks": [{"category": "VITALS", "estimated_minutes": 30}]},
                {"id": "bed-2", "current_owner_id": "nurse-a", "tasks": [{"category": "VITALS", "estimated_minutes": 20}]},
                {"id": "bed-3", "current_owner_id": "nurse-a", "tasks": [{"category": "IV", "estimated_minutes": 15}]},
                {"id": "bed-4", "current_owner_id": "nurse-a", "tasks": [{"category": "IV", "estimated_minutes": 5}]},
            ],
            "history": [],
        }

    def test_repeatable_proposal_reduces_imbalance_and_keeps_admission_together(self):
        first = recommend_workload(self.request)
        self.assertEqual(first, recommend_workload(self.request))
        self.assertEqual(len(first["assignments"]), 4)
        self.assertLess(first["recommended_imbalance_minutes"], first["current_imbalance_minutes"])
        self.assertEqual(sum(item["estimated_minutes"] for item in first["recommended_loads"]), 70)
        self.assertEqual(first["basis"], "current tasks and baseline effort")

    def test_history_changes_estimate_and_explains_adjustment(self):
        self.request["history"] = [{"category": "VITALS", "task_count": 12, "estimated_minutes": 240, "delayed_count": 3, "cover_count": 1}]
        result = recommend_workload(self.request)
        self.assertEqual(result["basis"], "current tasks and shift history")
        self.assertGreater(result["admission_loads"][0]["estimated_minutes"], 30)
        self.assertTrue(any("history" in reason.lower() for reason in result["explanations"]))

    def test_rejects_unknown_owner_and_duplicate_admission(self):
        self.request["admissions"][0]["current_owner_id"] = "outsider"
        with self.assertRaises(ValueError):
            recommend_workload(self.request)
        self.request["admissions"][0]["current_owner_id"] = "nurse-a"
        self.request["admissions"].append(self.request["admissions"][0])
        with self.assertRaises(ValueError):
            recommend_workload(self.request)

    def test_empty_and_single_nurse_are_explicit(self):
        self.request["admissions"] = []
        self.assertEqual(recommend_workload(self.request)["assignments"], [])
        self.request["admissions"] = self.request["admissions"] + [{"id": "bed-1", "current_owner_id": "nurse-a", "tasks": [{"category": "IV", "estimated_minutes": 5}]}]
        self.request["nurses"] = [{"id": "nurse-a"}]
        result = recommend_workload(self.request)
        self.assertEqual(result["assignments"], [{"admission_id": "bed-1", "nurse_id": "nurse-a"}])
        self.assertEqual(result["recommended_imbalance_minutes"], 0)


if __name__ == "__main__":
    unittest.main()
