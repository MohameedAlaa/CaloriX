from datetime import date

from sqlalchemy import Boolean, Date, Float, ForeignKey, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class Meal(Base):
    """Meal tracking entity representing individual food items logged by users."""

    __tablename__ = "meals"
    # Every query filters by user and then by day.
    __table_args__ = (Index("ix_meals_user_id_meal_date", "user_id", "meal_date"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )

    # ── Food Parameters ──────────────────────────────────────────────
    food_name: Mapped[str] = mapped_column(String(255), nullable=False)
    calories: Mapped[int] = mapped_column(Integer, nullable=False)  # Kcal
    protein: Mapped[float] = mapped_column(Float, default=0.0)  # Grams
    carbs: Mapped[float] = mapped_column(Float, default=0.0)  # Grams
    fat: Mapped[float] = mapped_column(Float, default=0.0)  # Grams
    # Weight eaten, if known. The values above are totals for this portion.
    portion_g: Mapped[float | None] = mapped_column(Float, nullable=True)

    # ── Meal metadata ────────────────────────────────────────────────
    meal_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # Breakfast, Lunch, Dinner, Snack
    meal_date: Mapped[date] = mapped_column(Date, nullable=False)

    # ── AI Classification ────────────────────────────────────────────
    food_category: Mapped[str | None] = mapped_column(String(100), nullable=True)
    is_ai_predicted: Mapped[bool] = mapped_column(Boolean, default=False)

    # ── Relationships ────────────────────────────────────────────────
    user: Mapped["User"] = relationship("User", back_populates="meals")  # noqa: F821

    def __repr__(self) -> str:
        return f"<Meal id={self.id} user_id={self.user_id} food={self.food_name!r}>"
