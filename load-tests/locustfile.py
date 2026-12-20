"""Locust load test suite covering login, dashboard, subjects, learning sheets, progress, and dummy payments."""

import uuid

from locust import HttpUser, between, task


class AlphaInternStudentUser(HttpUser):
    wait_time = between(0.5, 2.0)

    def on_start(self):
        csrf_res = self.client.get("/api/v1/auth/csrf/")
        self.csrf_token = csrf_res.cookies.get("csrftoken", "")
        self.email = "student@alphaintern.local"
        self.password = "ChangeMeStudent123!"
        self.sheet_id = None
        self.resource_id = None

        login_res = self.client.post(
            "/api/v1/auth/login/",
            json={"email": self.email, "password": self.password},
            headers={"X-CSRFToken": self.csrf_token},
            name="/api/v1/auth/login/",
        )
        if login_res.status_code == 200:
            self.csrf_token = login_res.cookies.get("csrftoken", self.csrf_token)

    @task(3)
    def view_dashboard(self):
        self.client.get("/api/v1/dashboard/", name="/api/v1/dashboard/")

    @task(3)
    def browse_subjects_and_topics(self):
        res = self.client.get("/api/v1/subjects/", name="/api/v1/subjects/")
        if res.status_code == 200:
            topics_res = self.client.get("/api/v1/subjects/dsa/topics/", name="/api/v1/subjects/[slug]/topics/")
            if topics_res.status_code == 200:
                topics = topics_res.json().get("topics", [])
                for topic in topics:
                    sheets = topic.get("learning_sheets", [])
                    if sheets:
                        self.sheet_id = sheets[0]["id"]
                        break

    @task(2)
    def view_learning_sheet(self):
        if self.sheet_id:
            res = self.client.get(
                f"/api/v1/learning-sheets/{self.sheet_id}/",
                name="/api/v1/learning-sheets/[id]/",
            )
            if res.status_code == 200:
                resources = res.json().get("resources", [])
                if resources:
                    self.resource_id = resources[0]["id"]

    @task(1)
    def update_progress(self):
        if self.resource_id:
            self.client.put(
                f"/api/v1/progress/resources/{self.resource_id}/",
                json={"is_completed": True},
                headers={"X-CSRFToken": self.csrf_token},
                name="/api/v1/progress/resources/[id]/",
            )

    @task(1)
    def create_dummy_payment(self):
        self.client.post(
            "/api/v1/payments/orders/",
            json={"plan_code": "V1_DUMMY_FREE"},
            headers={
                "X-CSRFToken": self.csrf_token,
                "Idempotency-Key": f"locust-{uuid.uuid4()}",
            },
            name="/api/v1/payments/orders/",
        )
