import logging
import time
from typing import Literal, Callable

from langchain_groq import ChatGroq
from langchain_tavily import TavilySearch
from langgraph.graph import StateGraph, START, END

from app.core.config import get_settings
from app.rag.state import AgentState, RouteDecision, KBAnswer, EvidenceGrade
from app.rag.vectorstore import get_retriever


logger = logging.getLogger(__name__)
settings = get_settings()

_llm = None
_web_search = None


# --------------------------------------------------
# Model and tool initialization
# --------------------------------------------------

def llm():
    global _llm

    if _llm is None:
        if not settings.groq_api_key:
            raise RuntimeError("GROQ_API_KEY is missing")

        _llm = ChatGroq(
            model=settings.groq_model,
            api_key=settings.groq_api_key,
            temperature=0,
            max_tokens=700,
        )

    return _llm


def web_search_tool():
    global _web_search

    if _web_search is None:
        if not settings.tavily_api_key:
            raise RuntimeError("TAVILY_API_KEY is missing")

        _web_search = TavilySearch(
            tavily_api_key=settings.tavily_api_key,
            max_results=5,
            topic="general",
            include_answer=True,
            include_raw_content=False,
        )

    return _web_search


# --------------------------------------------------
# Shared helpers
# --------------------------------------------------

def add_trace(state: AgentState, message: str):
    return [*state.get("trace", []), message]


def timed_node(name: str, fn: Callable):
    """Log how long each LangGraph node takes."""

    def wrapper(state: AgentState):
        started = time.perf_counter()

        try:
            return fn(state)
        finally:
            elapsed = time.perf_counter() - started
            logger.info(
                "[PERFORMANCE] Node '%s' completed in %.2f seconds",
                name,
                elapsed,
            )

    return wrapper


def format_documents(docs):
    return "\n\n".join(
        f"[Source: {doc.metadata.get('source', 'unknown')}]\n"
        f"{doc.page_content}"
        for doc in docs
    )


def build_private_citations(docs):
    citations = []
    seen = set()

    for doc in docs:
        source = doc.metadata.get("source", "Private KB")

        if source not in seen:
            seen.add(source)
            citations.append({
                "title": source.split("/")[-1],
                "url": "",
                "type": "private_kb",
            })

    return citations


# --------------------------------------------------
# 1. Intelligent question routing
# --------------------------------------------------

def route_question(state: AgentState):
    router = llm().with_structured_output(
        RouteDecision,
        method="json_schema",
    )

    decision = router.invoke(f"""
    You are an intelligent classifier for an enterprise IT support copilot.

    Classify the user's message into exactly one category:

    - kb: Questions requiring company documents, employee information,
      company policies, technical skills, troubleshooting, or IT support.
    - direct: Greetings, thanks, casual conversation, and general questions
      that do not require company-specific knowledge.

    Consider the meaning and intent of the entire message.
    Do not answer the user's question. Only classify it.

    User message:
    {state["question"]}
    """)

    return {
        "source_used": decision.route,
        "trace": add_trace(
            state,
            f"Router → {decision.route.upper()}",
        ),
    }


def route_after_router(
    state: AgentState,
) -> Literal["retrieve_kb", "direct_answer"]:

    return (
        "retrieve_kb"
        if state["source_used"] == "kb"
        else "direct_answer"
    )


# --------------------------------------------------
# 2. Private knowledge-base retrieval
# --------------------------------------------------

def retrieve_kb(state: AgentState):
    # Measure retriever initialization
    started = time.perf_counter()

    retriever = get_retriever()

    initialization_time = time.perf_counter() - started

    logger.info(
        "[PERFORMANCE] Retriever initialization: %.2f seconds",
        initialization_time,
    )

    # Measure actual retrieval
    started = time.perf_counter()

    docs = retriever.invoke(state["current_query"])

    retrieval_time = time.perf_counter() - started

    logger.info(
        "[PERFORMANCE] Document retrieval: %.2f seconds",
        retrieval_time,
    )

    return {
        "kb_docs": docs,
        "trace": add_trace(
            state,
            f"Private KB retrieval → {len(docs)} chunks",
        ),
    }


# --------------------------------------------------
# 3. Combined KB evidence grading + answer generation
# --------------------------------------------------

def generate_from_kb(state: AgentState):
    context = format_documents(state["kb_docs"])

    answer_model = llm().with_structured_output(
        KBAnswer,
        method="json_schema",
    )

    result = answer_model.invoke(f"""
    You are an enterprise IT support copilot.

    Your task is to evaluate the private company knowledge-base evidence
    and answer the user's question.

    USER QUESTION:
    {state["question"]}

    PRIVATE COMPANY KNOWLEDGE BASE:
    {context}

    INSTRUCTIONS:

    1. Check whether the documents contain relevant and sufficient evidence.
    2. Set sufficient to true only if the evidence supports a reliable,
       specific answer.
    3. Do not use your general knowledge to fill missing company information.
    4. Do not invent company policies, employee details, or procedures.
    5. If the evidence is insufficient, set sufficient to false and
       return an empty answer.
    6. If sufficient, provide a clear, concise, helpful answer.
    7. Mention that the answer is based on the company's private
       knowledge base.

    Return the required structured output.
    """)

    if not result.sufficient or not result.answer.strip():
        return {
            "kb_grade": "weak",
            "answer": "",
            "trace": add_trace(
                state,
                "KB evidence check → WEAK",
            ),
        }

    return {
        "kb_grade": "good",
        "answer": result.answer,
        "source_used": "private_kb",
        "citations": build_private_citations(state["kb_docs"]),
        "trace": add_trace(
            state,
            "KB evidence check → GOOD; answer generated",
        ),
    }


def after_kb(
    state: AgentState,
) -> Literal["search_web", "end"]:

    return "end" if state["kb_grade"] == "good" else "search_web"


# --------------------------------------------------
# 4. External web search fallback
# --------------------------------------------------

def search_web(state: AgentState):
    result = web_search_tool().invoke({
        "query": state["current_query"]
    })

    lines = []
    citations = []

    if isinstance(result, dict):
        if result.get("answer"):
            lines.append("Search answer: " + result["answer"])

        for item in result.get("results", []):
            title = item.get("title", "")
            url = item.get("url", "")
            content = item.get("content", "")

            lines.append(
                f"Title: {title}\n"
                f"URL: {url}\n"
                f"Content: {content}"
            )

            if url:
                citations.append({
                    "title": title or url,
                    "url": url,
                    "type": "web",
                })

    else:
        lines.append(str(result))

    return {
        "web_results": "\n\n".join(lines),
        "citations": citations,
        "source_used": "web",
        "trace": add_trace(
            state,
            "Web fallback → Tavily search",
        ),
    }


# --------------------------------------------------
# 5. Web evidence grading
# --------------------------------------------------

def grade_web(state: AgentState):
    grader = llm().with_structured_output(
        EvidenceGrade,
        method="json_mode",
    )

    grade = grader.invoke(f"""
    You evaluate web-search evidence for an enterprise IT support assistant.

    User question:
    {state["question"]}

    Web evidence:
    {state["web_results"]}

    Return good only when the evidence is directly relevant and sufficient
    to answer the question reliably.

    Otherwise return weak.

    Return JSON:
    {{"grade": "good"}}
    or
    {{"grade": "weak"}}
    """)

    return {
        "web_grade": grade.grade,
        "trace": add_trace(
            state,
            f"Web evidence grade → {grade.grade.upper()}",
        ),
    }


def after_web(
    state: AgentState,
) -> Literal["generate_from_web", "rewrite_query", "insufficient"]:

    if state["web_grade"] == "good":
        return "generate_from_web"

    if state["retry_count"] < settings.max_retries:
        return "rewrite_query"

    return "insufficient"


# --------------------------------------------------
# 6. Query rewriting
# --------------------------------------------------

def rewrite_query(state: AgentState):
    rewritten = llm().invoke(f"""
    Rewrite the following question to improve private knowledge-base
    retrieval and external web search.

    Preserve the original meaning and intent.
    Add useful technical keywords when appropriate.
    Do not answer the question.
    Return only the rewritten query.

    Original question:
    {state["question"]}
    """).content.strip()

    return {
        "current_query": rewritten,
        "retry_count": state["retry_count"] + 1,
        "trace": add_trace(
            state,
            f"Query rewrite → {rewritten}",
        ),
    }


# --------------------------------------------------
# 7. Generate answer from web evidence
# --------------------------------------------------

def generate_from_web(state: AgentState):
    answer = llm().invoke(f"""
    You are an enterprise IT support copilot.

    The private company knowledge base did not contain sufficient evidence.

    Answer the user's question using ONLY the external web evidence below.

    Clearly explain that this is external web information and that it
    may need IT validation before changing company-managed systems.

    Do not invent facts or claim that external information is company policy.

    User question:
    {state["question"]}

    Web evidence:
    {state["web_results"]}
    """).content

    return {
        "answer": answer,
        "source_used": "web_search",
        "trace": add_trace(
            state,
            "Answer generation → WEB SEARCH",
        ),
    }


# --------------------------------------------------
# 8. Natural conversational response
# --------------------------------------------------

def direct_answer(state: AgentState):
    answer = llm().invoke(f"""
    You are a helpful, natural, conversational AI assistant.

    Respond to the user's message naturally and appropriately.
    Understand the intent and context instead of using a fixed response.
    Keep the response concise unless more detail is useful.

    User message:
    {state["question"]}
    """).content

    return {
        "answer": answer,
        "source_used": "direct",
        "trace": add_trace(
            state,
            "Direct response → no retrieval",
        ),
    }


# --------------------------------------------------
# 9. Insufficient evidence response
# --------------------------------------------------

def insufficient(state: AgentState):
    return {
        "answer": (
            "I couldn't find enough reliable evidence in the company "
            "knowledge base or external search to answer confidently. "
            "Please contact the IT help desk or provide more details."
        ),
        "source_used": "insufficient_evidence",
        "trace": add_trace(
            state,
            "Stopped → insufficient reliable evidence",
        ),
    }


# --------------------------------------------------
# 10. Build LangGraph workflow
# --------------------------------------------------

def build_graph():
    graph = StateGraph(AgentState)

    nodes = {
        "route_question": route_question,
        "retrieve_kb": retrieve_kb,
        "generate_from_kb": generate_from_kb,
        "search_web": search_web,
        "grade_web": grade_web,
        "rewrite_query": rewrite_query,
        "generate_from_web": generate_from_web,
        "direct_answer": direct_answer,
        "insufficient": insufficient,
    }

    for name, fn in nodes.items():
        graph.add_node(name, timed_node(name, fn))

    graph.add_edge(START, "route_question")

    graph.add_conditional_edges(
        "route_question",
        route_after_router,
        {
            "retrieve_kb": "retrieve_kb",
            "direct_answer": "direct_answer",
        },
    )

    graph.add_edge("retrieve_kb", "generate_from_kb")

    graph.add_conditional_edges(
        "generate_from_kb",
        after_kb,
        {
            "end": END,
            "search_web": "search_web",
        },
    )

    graph.add_edge("search_web", "grade_web")

    graph.add_conditional_edges(
        "grade_web",
        after_web,
        {
            "generate_from_web": "generate_from_web",
            "rewrite_query": "rewrite_query",
            "insufficient": "insufficient",
        },
    )

    graph.add_edge("rewrite_query", "retrieve_kb")

    graph.add_edge("generate_from_web", END)
    graph.add_edge("direct_answer", END)
    graph.add_edge("insufficient", END)

    return graph.compile()


agent_graph = build_graph()


# --------------------------------------------------
# 11. Main entry point
# --------------------------------------------------

def ask(question: str):
    started = time.perf_counter()

    initial: AgentState = {
        "question": question,
        "current_query": question,
        "kb_docs": [],
        "web_results": "",
        "kb_grade": "",
        "web_grade": "",
        "answer": "",
        "source_used": "",
        "retry_count": 0,
        "trace": [],
        "citations": [],
    }

    try:
        result = agent_graph.invoke(initial)
        return result

    finally:
        elapsed = time.perf_counter() - started

        logger.info(
            "[PERFORMANCE] Total ask() time: %.2f seconds",
            elapsed,
        )
