from typing import Protocol

from app.models import Workout

class WorkoutRepository(Protocol):
    def add(self, workout: Workout) -> None: ...

    def get(self, workout_id: str) -> Workout | None: ...

    def list(self) -> list[Workout]: ...

class InMemoryWorkoutRepository:
    def __init__(self) -> None:
        self._items: dict[str, Workout] = {}

    def add(self, workout: Workout) -> None:
        self._items[workout.id] = workout

    def get(self, workout_id: str) -> Workout | None:
        return self._items.get(workout_id)

    def list(self) -> list[Workout]:
        return list(self._items.values())

    def clear(self) -> None:
        self._items.clear()