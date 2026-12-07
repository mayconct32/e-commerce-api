import logging


audit_logger = logging.getLogger("app.audit")


def log_audit(
    action: str,
    actor_id: int | str,
    **details: int | str,
) -> None:
    fields = " ".join(f"{key}={value}" for key, value in details.items())
    message = f"action={action} actor_id={actor_id}"
    if fields:
        message = f"{message} {fields}"
    audit_logger.info(message)
