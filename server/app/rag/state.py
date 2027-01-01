from typing import List, Literal
from typing_extensions import TypedDict
from pydantic import BaseModel, Field
from langchain_core.documents import Document


class RouteDecision(BaseModel):
    route: Literal["kb", "direct"] = Field(
        description=(
            "Choose kb for company-specific information, IT support, "
            "technical questions, policies, and troubleshooting. "
            "Choose direct for greetings, thanks, and general conversation."
        )
    )


class KBAnswer(BaseModel):
    sufficient: bool = Field(
        description=(
            "True only when the retrieved knowledge-base documents "
            "contain enough relevant evidence to answer the question accurately."
        )
    )
    answer: str = Field(
        description=(
            "A clear, helpful answer based only on the retrieved documents. "
            "If evidence is insufficient, return an empty string."
        )
    )


class EvidenceGrade(BaseModel):
    grade: Literal["good", "weak"] = Field(
        description="Whether the web search evidence is sufficient to answer."
    )


class AgentState(TypedDict):
    question: str
    current_query: str
    kb_docs: List[Document]
    web_results: str
    kb_grade: str
    web_grade: str
    answer: str
    source_used: str
    retry_count: int
    trace: List[str]
    citations: List[dict]
