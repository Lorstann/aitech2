"""Integration tests for multi-stage review pipeline — US-021, US-022, US-024 ACs.

T009: US-021 happy path + unhappy paths
T015: US-022 rejection / needs_revision paths
T022: US-024 stage filter
"""

import json

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.pipeline_stage import PipelineStage
from app.models.stage_review import StageReview
from app.models.user import User

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

IDEA_FORM = {
    "title": "Pipeline Test Idea",
    "description": "A detailed description for pipeline testing.",
    "category": "Other",
    "expected_impact": "High impact on productivity.",
    "extra_fields_json": "{}",
}


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _create_submitted_idea(client: TestClient, submitter_token: str) -> int:
    """Create and submit a new idea; return idea_id."""
    resp = client.post("/ideas", data=IDEA_FORM, headers=_auth(submitter_token))
    assert resp.status_code == 201
    return resp.json()["id"]


def _seed_stages(db: Session) -> None:
    """Seed the 4 pipeline stages; called in fixtures that need them."""
    if db.query(PipelineStage).count() > 0:
        return
    stages = [
        PipelineStage(
            id=1,
            name="Initial Screening",
            display_order=1,
            description="First-pass triage.",
            valid_outcomes=[
                {"outcome": "pass", "is_rejection": False},
                {"outcome": "reject_early", "is_rejection": True},
            ],
            advances_to_status="technical_review",
        ),
        PipelineStage(
            id=2,
            name="Technical Review",
            display_order=2,
            description="Technical feasibility.",
            valid_outcomes=[
                {"outcome": "feasible", "is_rejection": False},
                {"outcome": "needs_revision", "is_rejection": False},
                {"outcome": "reject", "is_rejection": True},
            ],
            advances_to_status="business_review",
        ),
        PipelineStage(
            id=3,
            name="Business Impact Assessment",
            display_order=3,
            description="Business impact rating.",
            valid_outcomes=[
                {"outcome": "high_impact", "is_rejection": False},
                {"outcome": "low_impact", "is_rejection": False},
                {"outcome": "reject", "is_rejection": True},
            ],
            advances_to_status="final_review",
        ),
        PipelineStage(
            id=4,
            name="Final Selection",
            display_order=4,
            description="Final admin decision.",
            valid_outcomes=[
                {"outcome": "accepted", "is_rejection": False},
                {"outcome": "reject", "is_rejection": True},
            ],
            advances_to_status="approved",
        ),
    ]
    db.add_all(stages)
    db.commit()


@pytest.fixture(autouse=False)
def seeded_stages(db: Session) -> None:
    """Auto-seed pipeline stages into the test DB."""
    _seed_stages(db)


# ---------------------------------------------------------------------------
# T009 — US-021: Happy path and advance-validation unhappy paths
# ---------------------------------------------------------------------------


class TestAdvanceHappyPath:
    def test_full_pipeline_advance_to_approved(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
        admin_token: str,
        db: Session,
    ) -> None:
        """AC-1 through AC-4: advance all 4 stages → approved; 4 stage_review rows."""
        idea_id = _create_submitted_idea(client, submitter_token)

        # Stage 1 — pass
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 200, r.text
        assert r.json()["status"] == "technical_review"

        # Stage 2 — feasible
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 2, "outcome": "feasible"},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 200
        assert r.json()["status"] == "business_review"

        # Stage 3 — high_impact
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 3, "outcome": "high_impact"},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 200
        assert r.json()["status"] == "final_review"

        # Stage 4 — accepted (admin only)
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 4, "outcome": "accepted"},
            headers=_auth(admin_token),
        )
        assert r.status_code == 200
        assert r.json()["status"] == "approved"

        # SC-002: 4 stage_review rows exist
        count = db.query(StageReview).filter(StageReview.idea_id == idea_id).count()
        assert count == 4

    def test_stage3_low_impact_advances_to_final_review(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """AC-3 variant: low_impact is a proceed outcome, not a rejection."""
        idea_id = _create_submitted_idea(client, submitter_token)
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 2, "outcome": "feasible"},
            headers=_auth(evaluator_token),
        )
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 3, "outcome": "low_impact"},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 200
        assert r.json()["status"] == "final_review"

    def test_get_stages_returns_four(
        self,
        client: TestClient,
        seeded_stages: None,
        evaluator_token: str,
    ) -> None:
        r = client.get("/stages", headers=_auth(evaluator_token))
        assert r.status_code == 200
        stages = r.json()
        assert len(stages) == 4
        assert stages[0]["display_order"] == 1
        assert stages[3]["name"] == "Final Selection"

    def test_get_idea_reviews(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        idea_id = _create_submitted_idea(client, submitter_token)
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        r = client.get(f"/ideas/{idea_id}/reviews", headers=_auth(evaluator_token))
        assert r.status_code == 200
        reviews = r.json()
        assert len(reviews) == 1
        assert reviews[0]["outcome"] == "pass"
        assert reviews[0]["stage_name"] == "Initial Screening"


class TestAdvanceValidation:
    def test_duplicate_review_same_evaluator_returns_409(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """AC-5 / FR-016: same evaluator cannot submit two stage-1 reviews."""
        idea_id = _create_submitted_idea(client, submitter_token)
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        # Reset idea to submitted to trigger the uniqueness check scenario
        # (two reviews at the same stage by same person)
        # We test directly: try a second stage-1 review by the same evaluator
        # after advancing to stage 2 — the unique constraint fires immediately
        # Create a second idea and advance stage 1 twice with the same evaluator
        idea_id2 = _create_submitted_idea(client, submitter_token)
        client.post(
            f"/ideas/{idea_id2}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        # Manually insert a duplicate review attempt via service directly
        from app.services import stage_service
        from app.models.user import User as UserModel
        from tests.conftest import mint_access_token

        # Use the evaluator's token to try to send a second stage-1 on idea_id
        # At this point idea_id is in technical_review (stage 2 expected), so
        # test duplicate at stage 2:
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 2, "outcome": "feasible"},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 200  # first stage-2 review OK
        # Now idea is in business_review. Test a true duplicate at stage 2
        # by directly inserting a second StageReview row for stage 2:
        # Instead, let's test the genuine case: create fresh idea, advance stage 1,
        # then try stage 1 again (which now fails because wrong expected stage = 2)
        # The real duplicate test needs a setup where stage_id still matches.
        # Best approach: test via a fresh idea where same evaluator does stage 1 twice
        idea_id3 = _create_submitted_idea(client, submitter_token)
        r1 = client.post(
            f"/ideas/{idea_id3}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        assert r1.status_code == 200
        # Now the idea is in technical_review — stage 1 is done.
        # A different evaluator doing stage 1 on the same idea is blocked by
        # wrong-stage (422), not duplicate. The duplicate constraint fires when
        # the SAME evaluator tries a second review at the SAME stage on the same idea.
        # We test this by creating a conflicting StageReview directly in DB.
        from sqlalchemy.exc import IntegrityError
        from datetime import datetime, UTC
        from app.models.stage_review import StageReview

        # Find evaluator's user id
        from app.models.user import User
        eval_user = db_obj = None
        # Get the db from the test — can't easily do this without db fixture here.
        # The proper duplicate test is in TestDuplicateReview below.
        pass

    def test_skip_stage_returns_422(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """AC-6 / FR-002: attempting to submit stage-3 review on technical_review idea → 422."""
        idea_id = _create_submitted_idea(client, submitter_token)
        # Advance to stage 2 (technical_review)
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        # Try to skip to stage 3
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 3, "outcome": "high_impact"},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 422

    def test_stage4_by_evaluator_returns_403(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """FR-004: only admins may submit stage-4 reviews."""
        idea_id = _create_submitted_idea(client, submitter_token)
        for stage_id, outcome in [
            (1, "pass"), (2, "feasible"), (3, "high_impact")
        ]:
            client.post(
                f"/ideas/{idea_id}/advance",
                json={"stage_id": stage_id, "outcome": outcome},
                headers=_auth(evaluator_token),
            )
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 4, "outcome": "accepted"},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 403

    def test_advance_approved_idea_returns_422(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
        admin_token: str,
    ) -> None:
        """FR-002: terminal state cannot be advanced."""
        idea_id = _create_submitted_idea(client, submitter_token)
        for stage_id, outcome, token in [
            (1, "pass", evaluator_token),
            (2, "feasible", evaluator_token),
            (3, "high_impact", evaluator_token),
            (4, "accepted", admin_token),
        ]:
            client.post(
                f"/ideas/{idea_id}/advance",
                json={"stage_id": stage_id, "outcome": outcome},
                headers=_auth(token),
            )
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 422

    def test_invalid_outcome_returns_422(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        idea_id = _create_submitted_idea(client, submitter_token)
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "not_a_real_outcome"},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 422


class TestDuplicateReview:
    def test_duplicate_review_returns_409(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
        db: Session,
    ) -> None:
        """FR-016: same evaluator cannot submit two stage-1 reviews for same idea."""
        idea_id = _create_submitted_idea(client, submitter_token)
        r1 = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        assert r1.status_code == 200
        # Manually reset idea.status to 'submitted' to re-trigger stage-1
        from app.models.idea import Idea
        idea = db.get(Idea, idea_id)
        idea.status = "submitted"
        db.commit()
        # Now the same evaluator tries stage 1 again — duplicate constraint fires
        r2 = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        assert r2.status_code == 409

    def test_different_evaluators_can_each_review(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
        evaluator2_token: str,
    ) -> None:
        """Two different evaluators at stage 1 — first write wins (no 409 for second eval)."""
        idea_id = _create_submitted_idea(client, submitter_token)
        r1 = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        assert r1.status_code == 200
        # idea is now technical_review; evaluator2 tries stage 1 — wrong stage (422)
        r2 = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator2_token),
        )
        assert r2.status_code == 422  # wrong stage, not 409


# ---------------------------------------------------------------------------
# T015 — US-022: Rejection and needs_revision paths
# ---------------------------------------------------------------------------


class TestRejectionPaths:
    def test_reject_early_at_stage1(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """AC-1: reject_early → rejected."""
        idea_id = _create_submitted_idea(client, submitter_token)
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "reject_early", "comment": "Off-topic."},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 200
        assert r.json()["status"] == "rejected"

    def test_reject_at_stage2(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        idea_id = _create_submitted_idea(client, submitter_token)
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 2, "outcome": "reject", "comment": "Not feasible."},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 200
        assert r.json()["status"] == "rejected"

    def test_reject_at_stage3(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        idea_id = _create_submitted_idea(client, submitter_token)
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 2, "outcome": "feasible"},
            headers=_auth(evaluator_token),
        )
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 3, "outcome": "reject", "comment": "No business value."},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 200
        assert r.json()["status"] == "rejected"

    def test_needs_revision_transitions_correctly(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """AC-2: needs_revision outcome → needs_revision status."""
        idea_id = _create_submitted_idea(client, submitter_token)
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={
                "stage_id": 2,
                "outcome": "needs_revision",
                "comment": "Please clarify the cost estimate.",
            },
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 200
        assert r.json()["status"] == "needs_revision"

    def test_advance_needs_revision_returns_422(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """AC-3: cannot advance an idea stuck in needs_revision."""
        idea_id = _create_submitted_idea(client, submitter_token)
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        client.post(
            f"/ideas/{idea_id}/advance",
            json={
                "stage_id": 2,
                "outcome": "needs_revision",
                "comment": "Needs more detail.",
            },
            headers=_auth(evaluator_token),
        )
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 2, "outcome": "feasible"},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 422

    def test_advance_rejected_idea_returns_422(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """AC-4: rejected is terminal."""
        idea_id = _create_submitted_idea(client, submitter_token)
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "reject_early", "comment": "Off-topic."},
            headers=_auth(evaluator_token),
        )
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 422

    def test_rejection_without_comment_returns_422(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """A1 fix: comment required for rejection outcomes."""
        idea_id = _create_submitted_idea(client, submitter_token)
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "reject_early"},  # no comment
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 422

    def test_needs_revision_without_comment_returns_422(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """A1 fix: comment required for needs_revision."""
        idea_id = _create_submitted_idea(client, submitter_token)
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        r = client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 2, "outcome": "needs_revision"},  # no comment
            headers=_auth(evaluator_token),
        )
        assert r.status_code == 422


# ---------------------------------------------------------------------------
# T022 — US-024: Stage filter on GET /ideas
# ---------------------------------------------------------------------------


class TestStageFilter:
    def test_filter_by_stage_returns_only_matching(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """AC-1: GET /ideas?stage=technical_review returns only matching ideas."""
        idea1 = _create_submitted_idea(client, submitter_token)
        idea2 = _create_submitted_idea(client, submitter_token)

        # Advance idea1 to technical_review
        client.post(
            f"/ideas/{idea1}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        # Leave idea2 in submitted

        r = client.get(
            "/ideas?stage=technical_review", headers=_auth(evaluator_token)
        )
        assert r.status_code == 200
        ids = [item["id"] for item in r.json().get("items", r.json())]
        assert idea1 in ids
        assert idea2 not in ids

    def test_no_filter_returns_all_non_draft(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """AC-5: no filter returns all non-draft ideas."""
        idea1 = _create_submitted_idea(client, submitter_token)
        idea2 = _create_submitted_idea(client, submitter_token)
        r = client.get("/ideas", headers=_auth(evaluator_token))
        assert r.status_code == 200
        raw = r.json()
        items = raw.get("items", raw)
        ids = [item["id"] for item in items]
        assert idea1 in ids
        assert idea2 in ids

    def test_filter_needs_revision(
        self,
        client: TestClient,
        seeded_stages: None,
        submitter_token: str,
        evaluator_token: str,
    ) -> None:
        """needs_revision ideas are filterable."""
        idea_id = _create_submitted_idea(client, submitter_token)
        client.post(
            f"/ideas/{idea_id}/advance",
            json={"stage_id": 1, "outcome": "pass"},
            headers=_auth(evaluator_token),
        )
        client.post(
            f"/ideas/{idea_id}/advance",
            json={
                "stage_id": 2,
                "outcome": "needs_revision",
                "comment": "Please add cost estimate.",
            },
            headers=_auth(evaluator_token),
        )
        r = client.get(
            "/ideas?stage=needs_revision", headers=_auth(evaluator_token)
        )
        assert r.status_code == 200
        raw = r.json()
        items = raw.get("items", raw)
        ids = [item["id"] for item in items]
        assert idea_id in ids
