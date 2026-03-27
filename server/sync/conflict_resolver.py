# Station priority order (higher index = higher priority)
STATION_PRIORITY = [
    "registration",
    "vision",
    "refraction",
    "consultation",
    "payment",
    "done",
]


def resolve_patient_conflict(local: dict, remote: dict) -> dict:
    """
    Local wins if local station is >= remote station in the pipeline order.
    If either station is unknown, fall back to last-write-wins.
    """
    local_station = local.get("current_station", "registration")
    remote_station = remote.get("current_station", "registration")

    local_priority = (
        STATION_PRIORITY.index(local_station)
        if local_station in STATION_PRIORITY
        else 0
    )
    remote_priority = (
        STATION_PRIORITY.index(remote_station)
        if remote_station in STATION_PRIORITY
        else 0
    )

    if local_priority >= remote_priority:
        return local
    return remote


def resolve_generic_conflict(local: dict, remote: dict) -> dict:
    """
    Last write wins based on the updated_at timestamp field.
    Falls back to local if timestamps cannot be compared.
    """
    local_ts = local.get("updated_at", "")
    remote_ts = remote.get("updated_at", "")
    return local if str(local_ts) >= str(remote_ts) else remote
