import re

# ==============================================================================
# BPO, Telecalling, and Chat Process Exclusion Filter
# Filters out:
# 1. BPO / Call Center / Contact Center / BPM / KPO
# 2. Calling / Telecalling / Telecaller / Cold Calling / Telesales / Voice Process
# 3. Chat Process / Chat Support / Non-Voice / Email & Chat / Customer Care Exec
# ==============================================================================

# Regex patterns matching BPO, Calling, and Chat Process roles
EXCLUDED_PATTERNS = [
    # ── 1. BPO & Call Centers ──
    (r"(?i)\b(bpo|kpo|bpm)\b", "BPO/BPM"),
    (r"(?i)\bcall[\s-]*cent(er|re)\b", "Call Center"),
    (r"(?i)\bcontact[\s-]*cent(er|re)\b", "Contact Center"),
    (r"(?i)\bbusiness\s+process\s+(outsourcing|management)\b", "Business Process Outsourcing"),
    (r"(?i)\bvoice\s*process\b", "Voice Process"),
    (r"(?i)\bnon[\s-]*voice\s*(process|support)?\b", "Non-Voice Process"),
    (r"(?i)\bsemi[\s-]*voice\b", "Semi-Voice Process"),
    (r"(?i)\bblended\s+process\b", "Blended Process"),
    (r"(?i)\bdomestic\s+(bpo|process|voice|calling)\b", "Domestic BPO/Calling"),
    (r"(?i)\binternational\s+(bpo|process|voice|calling|chat)\b", "International BPO/Calling"),

    # ── 2. Calling, Telecalling, Telesales & Phone Banking ──
    (r"(?i)\btele[\s-]*call(er|ing|ers)?\b", "Telecalling"),
    (r"(?i)\btele[\s-]*sales?\b", "Telesales"),
    (r"(?i)\btele[\s-]*market(ing|er|ers)?\b", "Telemarketing"),
    (r"(?i)\bcold[\s-]*call(er|ing|ers)?\b", "Cold Calling"),
    (r"(?i)\boutbound[\s-]*(call|calling|caller|sales|process)\b", "Outbound Calling"),
    (r"(?i)\binbound[\s-]*(call|calling|caller|support|process)\b", "Inbound Calling"),
    (r"(?i)\bcalling\s+(executive|agent|representative|associate|officer)\b", "Calling Executive"),
    (r"(?i)\bvoice\s*(caller|support|executive|agent|associate|representative)\b", "Voice Executive"),
    (r"(?i)\bcaller\b", "Caller"),
    (r"(?i)\bphone\s*banking(\s*officer)?\b", "Phone Banking"),

    # ── 3. Chat Process & Non-Voice Support ──
    (r"(?i)\bchat\s*(process|support|executive|agent|associate|representative|operator)\b", "Chat Process"),
    (r"(?i)\blive\s*chat\b", "Live Chat Process"),
    (r"(?i)\b(email|chat)\s*(\/|&|and)\s*(email|chat)\b", "Email/Chat Support"),
    (r"(?i)\bchat\s*&\s*voice\b", "Chat & Voice Process"),
    (r"(?i)\bvoice\s*&\s*chat\b", "Voice & Chat Process"),
    (r"(?i)\bcustomer\s*care\s*executive\b", "Customer Care Executive"),
    (r"(?i)\bcustomer\s*support\s*(executive|associate|representative|agent|officer)\b", "Customer Support Executive (Voice/Chat)"),
    (r"(?i)\bcustomer\s*service\s*(executive|associate|representative|agent|officer)\b", "Customer Service Executive (Voice/Chat)"),
    (r"(?i)\bcustomer\s*service\s*(representative|associate|executive)\s*(\(voice|\(non[\s-]*voice|\(chat|\(calling)", "Customer Service Calling/Chat"),
]

# Roles that contain tech keywords should NOT be falsely excluded as chat/voice
# (e.g. "Chatbot Developer", "Voice Recognition AI Engineer", "Audio DSP Engineer")
TECH_PROTECTION_PATTERNS = [
    r"(?i)\b(software|developer|engineer|programmer|architect|scientist|designer|fullstack|frontend|backend|devops|qa|data science|machine learning|nlp)\b"
]


def is_bpo_or_calling_or_chat_job(job: dict) -> tuple[bool, str]:
    """
    Checks if a job listing belongs to BPO, calling, or chat process.
    Returns (True, reason) if it matches an excluded role, or (False, "") if clean.
    """
    title = (job.get("title") or "").strip()
    category = (job.get("category") or "").strip()
    description = (job.get("description") or "")[:500]

    title_lower = title.lower()

    # 1. Check title against exclusion patterns
    for pattern, reason in EXCLUDED_PATTERNS:
        if re.search(pattern, title):
            # Check if it's a technical development role (e.g. Chatbot Developer)
            is_tech = any(re.search(tp, title) for tp in TECH_PROTECTION_PATTERNS)
            if is_tech and not any(kw in title_lower for kw in ["bpo", "telecaller", "telecalling", "telesales", "calling executive", "voice process", "chat process", "call center"]):
                continue  # Keep tech roles like "Chatbot Engineer"
            return True, f"Title matched {reason} ('{title}')"

    # 2. Check if category is explicitly Customer Support with calling/chat keywords
    if category.lower() in ["customer support", "customer service"]:
        for pattern, reason in EXCLUDED_PATTERNS:
            if re.search(pattern, description):
                return True, f"Customer Support job with {reason} in description ('{title}')"

    # 3. Check for obvious telecalling / BPO indicators in title combined keywords
    if "telecall" in title_lower or "tele caller" in title_lower or "tele-caller" in title_lower:
        return True, f"Telecaller in title ('{title}')"

    if "chat process" in title_lower or "chat support" in title_lower:
        return True, f"Chat process in title ('{title}')"

    if "bpo" in title_lower or "call center" in title_lower or "call centre" in title_lower:
        return True, f"BPO/Call Center in title ('{title}')"

    return False, ""


def filter_jobs(jobs: list[dict]) -> tuple[list[dict], list[dict]]:
    """
    Filters a list of jobs, separating into (kept_jobs, excluded_jobs).
    Each excluded job has an '_exclusion_reason' attached.
    """
    kept = []
    excluded = []

    for job in jobs:
        is_excluded, reason = is_bpo_or_calling_or_chat_job(job)
        if is_excluded:
            job_copy = dict(job)
            job_copy["_exclusion_reason"] = reason
            excluded.append(job_copy)
        else:
            kept.append(job)

    return kept, excluded

