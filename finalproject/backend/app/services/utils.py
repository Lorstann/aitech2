from datetime import date


def business_days_elapsed(start: date, end: date) -> int:
    """Count Mon–Fri business days between start (inclusive) and end (exclusive).

    Returns the number of weekdays in the half-open interval [start, end).
    A result > 5 means the idea has been open for more than 5 business days.
    """
    if end <= start:
        return 0

    total = 0
    current = start
    while current < end:
        if current.weekday() < 5:  # 0=Mon … 4=Fri
            total += 1
        from datetime import timedelta

        current += timedelta(days=1)
    return total
