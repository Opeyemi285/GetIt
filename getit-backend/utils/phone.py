import re


def normalize_ng(raw: str) -> str | None:
    """0803..., +234803... or 803... -> 234803...; None if not a Nigerian mobile number."""
    d = re.sub(r"\D", "", raw or "")
    if d.startswith("0"):
        d = "234" + d[1:]
    elif len(d) == 10:
        d = "234" + d
    return d if re.fullmatch(r"234[789]\d{9}", d) else None