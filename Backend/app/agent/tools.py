def calculate_available_minutes(
        daily_hours: float,
) -> int:
    """Convert the student's daily study hours
    into available study minutes."""

    return int(daily_hours * 60)


def validate_daily_workload(
        task_minutes: int,
        daily_hours: float,
) -> bool:
    """Check whether a day's workload fits
    inside the student's available time."""

    available_minutes = calculate_available_minutes(
        daily_hours
    )

    return task_minutes <= available_minutes