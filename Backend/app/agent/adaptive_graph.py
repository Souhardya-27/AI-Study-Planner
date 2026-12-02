from langgraph.graph import (
    StateGraph,
    START,
    END,
)
from app.agent.state import PlannerState
from app.agent.progress_nodes import (
    analyze_progress,
)
from app.agent.adaptive_nodes import (
    adaptive_replan,
)
from app.agent.adaptive_validation import (
    validate_adaptive_plan,
)
from app.services.adaptive_services import (
    apply_adaptive_plan,
)

# ============================================================
# APPLY PLAN NODE
# ============================================================


def apply_plan(state: PlannerState):

    print(
        "Agent: Applying adaptive plan..."
    )

    apply_adaptive_plan(
        plan_id=state["plan_id"],
        new_plan=state["study_plan"],
    )
    print(
        "Agent: Adaptive plan saved."
    )

    return {
        "agent_events": [
            "Adaptive plan applied to database"
        ]
    }

# ============================================================
# DECISION
# ============================================================

def should_adapt(state: PlannerState):

    analysis = state.get(
        "progress_analysis",
        {},
    )

    status = analysis.get(
        "status"
    )

    if status == "behind":
        return "adapt"

    return "finish"

# ============================================================
# AFTER VALIDATION
# ============================================================

def after_validation(state: PlannerState):

    # --------------------------------------------------------
    # VALID PLAN
    # --------------------------------------------------------

    if state.get(
        "plan_valid",
        False,
    ):
        return "apply"

    # --------------------------------------------------------
    # INVALID PLAN
    # --------------------------------------------------------

    current_count = state.get(
        "adaptive_replan_count",
        0,
    )
    max_count = state.get(
        "max_adaptive_replans",
        3,
    )

    if current_count < max_count:
        print(
            "Agent: Adaptive plan invalid."
        )
        print(
            "Agent: Requesting another "
            "adaptive attempt..."
        )

        return "retry"


    # --------------------------------------------------------
    # MAXIMUM ATTEMPTS REACHED
    # --------------------------------------------------------

    print(
        "Agent: Maximum adaptive "
        "replanning attempts reached."
    )

    return "finish"


# ============================================================
# BUILD GRAPH
# ============================================================

def build_adaptive_graph():

    builder = StateGraph(
        PlannerState
    )

    builder.add_node(
        "analyze_progress",
        analyze_progress
    )

    builder.add_node(
        "adaptive_replan",
        adaptive_replan,
    )

    builder.add_node(
        "validate_adaptive_plan",
        validate_adaptive_plan,
    )

    builder.add_node(
        "apply_plan",
        apply_plan,
    )

    builder.add_edge(
        START,
        "analyze_progress",
    )

    builder.add_conditional_edges(
        "analyze_progress",
        should_adapt,
        {
            "adapt": "adaptive_replan",
            "finish": END,
        },
    )

    builder.add_edge(
        "adaptive_replan",
        "validate_adaptive_plan",
    )

    builder.add_conditional_edges(
        "validate_adaptive_plan",
        after_validation,
        {
            "apply": "apply_plan",
            "retry": "adaptive_replan",
            "finish": END,
        }
    )

    builder.add_edge(
        "apply_plan",
        END,
    )

    return builder.compile()

adaptive_graph = build_adaptive_graph()