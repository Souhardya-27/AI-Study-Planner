from langgraph.graph import (
    END,
    START,
    StateGraph,
)

from app.agent.nodes import (
    analyze_goal,
    generate_schedule,
    replan_schedule,
    validate_plan,
    save_plan,
)

from app.agent.state import PlannerState

def should_replan(state: PlannerState):
    """
    Decide what the agent should do after validating
    the generated study plan.

    Returns:

        "finish" -> stop the graph

        "replan" -> generate a new study plan
    """

    if state.get("plan_valid", False):
        return "finish"

    # --------------------------------------------------------
    # Check how many times we have already replanned.
    # --------------------------------------------------------

    replan_count = state.get(
        "replan_count",
        0,
    )

    max_replans = state.get(
        "max_replans",
        3,
    )

    # --------------------------------------------------------
    # Stop if maximum attempts have been reached.
    # --------------------------------------------------------

    if replan_count >= max_replans:
        return "finish"

    # --------------------------------------------------------
    # Otherwise replan.
    # --------------------------------------------------------

    return "replan"

# ============================================================
# BUILD GRAPH
# ============================================================


def build_planner_graph():

    builder = StateGraph(PlannerState)

    builder.add_node(
        "analyze_goal",
        analyze_goal,
    )

    builder.add_node(
        "generate_schedule",
        generate_schedule,
    )

    builder.add_node(
        "validate_plan",
        validate_plan,
    )

    builder.add_node(
        "replan_schedule",
        replan_schedule,
    )

    # --------------------------------------------------------
    # Initial workflow
    # --------------------------------------------------------

    builder.add_edge(
        START,
        "analyze_goal",
    )

    builder.add_edge(
        "analyze_goal",
        "generate_schedule",
    )

    builder.add_edge(
        "generate_schedule",
        "validate_plan",
    )

    builder.add_node(
        "save_plan",
        save_plan,
    )

    # --------------------------------------------------------
    # Conditional decision
    # --------------------------------------------------------

    builder.add_conditional_edges(
        "validate_plan",
        should_replan,
        {
            "replan": "replan_schedule",
            "finish": "save_plan",
        },
    )

    # --------------------------------------------------------
    # Replan goes back to validation
    # --------------------------------------------------------

    builder.add_edge(
        "replan_schedule",
        "validate_plan",
    )

    builder.add_edge(
        "save_plan",
        END,
    )

    return builder.compile()


# ============================================================
# COMPILED GRAPH
# ============================================================

planner_graph = build_planner_graph()