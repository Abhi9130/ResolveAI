from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database.connection import get_db
from app.database.models import Ticket, User
from app.routers.auth import get_current_user

router = APIRouter()


@router.get("/stats")
def dashboard_stats(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    tickets = db.query(Ticket).filter(Ticket.user_id == user.id)

    total = tickets.count()
    open_count = tickets.filter(Ticket.status == "Open").count()
    in_progress = tickets.filter(Ticket.status == "In Progress").count()
    resolved = tickets.filter(Ticket.status == "Resolved").count()
    high_priority = tickets.filter(
        Ticket.priority.in_(["High", "Urgent"])
    ).count()

    categories = (
        db.query(Ticket.category, func.count(Ticket.id))
        .filter(Ticket.user_id == user.id)
        .group_by(Ticket.category)
        .all()
    )

    return {
        "total_tickets": total,
        "open_tickets": open_count,
        "in_progress_tickets": in_progress,
        "resolved_tickets": resolved,
        "high_priority_tickets": high_priority,
        "category_breakdown": [
            {"category": name, "count": count}
            for name, count in categories
        ]
    }
