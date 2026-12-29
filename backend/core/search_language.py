import re
import unicodedata

DISTRICT_ALIASES = {
    "\u091d\u093e\u0930\u0916\u0902\u0921": "jharkhand",
    "\u091d\u093e\u0930\u0916\u0923\u094d\u0921": "jharkhand",
    "\u092c\u094b\u0915\u093e\u0930\u094b": "bokaro",
    "\u091a\u0924\u0930\u093e": "chatra",
    "\u0926\u0947\u0935\u0918\u0930": "deoghar",
    "\u0927\u0928\u092c\u093e\u0926": "dhanbad",
    "\u0926\u0941\u092e\u0915\u093e": "dumka",
    "\u092a\u0942\u0930\u094d\u0935\u0940 \u0938\u093f\u0902\u0939\u092d\u0942\u092e": "east singhbhum",
    "\u0917\u0922\u093c\u0935\u093e": "garhwa",
    "\u0917\u093f\u0930\u093f\u0921\u0940\u0939": "giridih",
    "\u0917\u094b\u0921\u094d\u0921\u093e": "godda",
    "\u0917\u0941\u092e\u0932\u093e": "gumla",
    "\u0939\u091c\u093e\u0930\u0940\u092c\u093e\u0917": "hazaribagh",
    "\u091c\u093e\u092e\u0924\u093e\u0921\u093c\u093e": "jamtara",
    "\u0916\u0942\u0901\u091f\u0940": "khunti",
    "\u0915\u094b\u0921\u0930\u092e\u093e": "koderma",
    "\u0932\u093e\u0924\u0947\u0939\u093e\u0930": "latehar",
    "\u0932\u094b\u0939\u0930\u0926\u0917\u093e": "lohardaga",
    "\u092a\u093e\u0915\u0941\u0921\u093c": "pakur",
    "\u092a\u0932\u093e\u092e\u0942": "palamu",
    "\u0930\u093e\u092e\u0917\u0922\u093c": "ramgarh",
    "\u0930\u093e\u0902\u091a\u0940": "ranchi",
    "\u0930\u093e\u0901\u091a\u0940": "ranchi",
    "\u0938\u093e\u0939\u093f\u092c\u0917\u0902\u091c": "sahebganj",
    "\u0938\u0930\u093e\u092f\u0915\u0947\u0932\u093e \u0916\u0930\u0938\u093e\u0935\u093e\u0901": "saraikela kharsawan",
    "\u0938\u093f\u092e\u0921\u0947\u0917\u093e": "simdega",
    "\u092a\u0936\u094d\u091a\u093f\u092e\u0940 \u0938\u093f\u0902\u0939\u092d\u0942\u092e": "west singhbhum",
}

CITY_ALIASES = {
    "\u0921\u093e\u0932\u094d\u091f\u0928\u0917\u0902\u091c": "daltonganj",
    "\u0921\u093e\u0932\u091f\u0928\u0917\u0902\u091c": "daltonganj",
    "\u0921\u093e\u0932\u094d\u091f\u0947\u0928\u0917\u0902\u091c": "daltonganj",
    "\u092e\u0947\u0926\u093f\u0928\u0940\u0928\u0917\u0930": "medininagar",
    "\u092e\u0947\u0926\u093f\u0928\u0940 \u0928\u0917\u0930": "medininagar",
    "daltongunj": "daltonganj",
}

SERVICE_ALIASES = {
    "hospital": (
        "\u0905\u0938\u094d\u092a\u0924\u093e\u0932",
        "\u0939\u0949\u0938\u094d\u092a\u093f\u091f\u0932",
        "\u091a\u093f\u0915\u093f\u0924\u094d\u0938\u093e\u0932\u092f",
        "aspatal",
    ),
    "doctor": (
        "\u0921\u0949\u0915\u094d\u091f\u0930",
        "\u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915",
        "daktar",
    ),
    "pharmacy": (
        "\u0926\u0935\u093e \u0926\u0941\u0915\u093e\u0928",
        "\u092e\u0947\u0921\u093f\u0915\u0932 \u0938\u094d\u091f\u094b\u0930",
        "\u0926\u0935\u093e \u0915\u0940 \u0926\u0941\u0915\u093e\u0928",
    ),
    "restaurant": (
        "\u0930\u0947\u0938\u094d\u091f\u094b\u0930\u0947\u0902\u091f",
        "\u092d\u094b\u091c\u0928\u093e\u0932\u092f",
    ),
    "school": (
        "\u0938\u094d\u0915\u0942\u0932",
        "\u0935\u093f\u0926\u094d\u092f\u093e\u0932\u092f",
    ),
    "college": (
        "\u0915\u0949\u0932\u0947\u091c",
        "\u092e\u0939\u093e\u0935\u093f\u0926\u094d\u092f\u093e\u0932\u092f",
    ),
    "clinic": (
        "\u0915\u094d\u0932\u093f\u0928\u093f\u0915",
    ),
    "dentist": (
        "\u0926\u0902\u0924 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915",
    ),
    "electrician": (
        "\u0907\u0932\u0947\u0915\u094d\u091f\u094d\u0930\u0940\u0936\u093f\u092f\u0928",
    ),
    "plumber": (
        "\u092a\u094d\u0932\u0902\u092c\u0930",
    ),
    "grocery": (
        "\u0915\u093f\u0930\u093e\u0928\u093e \u0926\u0941\u0915\u093e\u0928",
        "kirana",
    ),
    "salon": (
        "\u0938\u0948\u0932\u0942\u0928",
    ),
}

SPELLING_CORRECTIONS = {
    "hosptal": "hospital",
    "hospitel": "hospital",
    "hospitl": "hospital",
    "docter": "doctor",
    "resturant": "restaurant",
    "restraunt": "restaurant",
    "pharamcy": "pharmacy",
    "hospitals": "hospital",
    "doctors": "doctor",
    "restaurants": "restaurant",
}

RANK_ALIASES = {
    "\u0938\u092c\u0938\u0947 \u0905\u091a\u094d\u091b\u093e": "best",
    "\u0938\u092c\u0938\u0947 \u0905\u091a\u094d\u091b\u0947": "best",
    "\u0938\u092c\u0938\u0947 \u092c\u0922\u093c\u093f\u092f\u093e": "best",
    "\u092c\u0947\u0939\u0924\u0930\u0940\u0928": "best",
    "\u091f\u0949\u092a": "top",
}

REPLACEMENTS = {
    **DISTRICT_ALIASES,
    **CITY_ALIASES,
    **SPELLING_CORRECTIONS,
    **RANK_ALIASES,
}

for canonical, aliases in SERVICE_ALIASES.items():
    for alias in aliases:
        REPLACEMENTS[alias] = canonical

REPLACEMENTS = {
    unicodedata.normalize("NFC", key): value
    for key, value in REPLACEMENTS.items()
}

PHRASE_PATTERN = re.compile(
    r"(?<!\S)(?:"
    + "|".join(
        re.escape(value)
        for value in sorted(REPLACEMENTS, key=len, reverse=True)
    )
    + r")(?!\S)"
)

DIGIT_MAP = {
    0x0966 + number: str(number)
    for number in range(10)
}

HINDI_IN = "\u092e\u0947\u0902"
HINDI_NEAR = "\u0915\u0947 \u092a\u093e\u0938"

LOCATION_PATTERN = re.compile(
    r"\s+(?:"
    + re.escape(HINDI_IN)
    + "|"
    + re.escape(HINDI_NEAR)
    + r")\s+"
)


def normalize_query(query):
    text = unicodedata.normalize("NFC", query).casefold()
    text = text.translate(DIGIT_MAP)
    text = " ".join(text.split())

    parts = LOCATION_PATTERN.split(text, maxsplit=1)

    if len(parts) == 2:
        text = f"{parts[1]} in {parts[0]}"
    elif text.endswith(" " + HINDI_IN):
        text = text[:-len(HINDI_IN)].strip()

    return PHRASE_PATTERN.sub(
        lambda match: REPLACEMENTS[match.group()],
        text,
    )
