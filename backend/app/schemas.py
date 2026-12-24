
from pydantic import BaseModel, Field, ConfigDict, field_validator


class AnalyzeRequest(BaseModel):
    """Данные, которые Frontend отправляет Backend."""

    model_config = ConfigDict(str_strip_whitespace=True)

    transcript: str = Field(
        min_length=1,
        max_length=30000,
        description="Текстовая расшифровка встречи",
    )

    @field_validator("transcript")
    @classmethod
    def validate_transcript(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Текст встречи не может быть пустым")
        return value


class TaskItem(BaseModel):
    """Одна задача, обнаруженная во время встречи."""

    description: str = Field(
        description="Описание задачи",
    )

    assignee: str | None = Field(
        description="Ответственный, если он назван на встрече",
    )

    deadline: str | None = Field(
        description="Срок выполнения, если он назван на встрече",
    )


class AnalyzeResponse(BaseModel):
    """Результат анализа встречи."""

    summary: str = Field(
        description="Краткое резюме встречи",
    )

    tasks: list[TaskItem] = Field(
        description="Список задач. Пустой список, если задач нет",
    )
