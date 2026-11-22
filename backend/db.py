import json
import os


class InMemoryDB:
    def __init__(self):
        self.scenarios_file = os.path.join(os.path.dirname(__file__), "mock_data", "mock_scenarios.json")
        self.timeline_file = os.path.join(os.path.dirname(__file__), "mock_data", "mock_timeline.json")
        self.scenarios = []
        self.timeline = []
        self.duty_mode = "DUTY"
        self.total_scenarios_fixed = 0
        self.cumulative_co2_saved = 0.0
        self.cumulative_usd_saved = 0.0
        self.trust_status_hit_count = 0
        self.login_auth_state = {"pending": False, "approved": False}
        self.load_data()

    def load_data(self):
        try:
            with open(self.scenarios_file, "r", encoding="utf-8") as f:
                self.scenarios = json.load(f)
        except Exception:
            self.scenarios = []

        try:
            with open(self.timeline_file, "r", encoding="utf-8") as f:
                data = json.load(f)
                self.timeline = data.get("timeline", data) if isinstance(data, dict) else data
        except Exception:
            self.timeline = []

    def reset_data(self):
        self.load_data()
        self.duty_mode = "DUTY"
        self.total_scenarios_fixed = 0
        self.cumulative_co2_saved = 0.0
        self.cumulative_usd_saved = 0.0
        self.trust_status_hit_count = 0
        self.login_auth_state = {"pending": False, "approved": False}


db_state = InMemoryDB()
