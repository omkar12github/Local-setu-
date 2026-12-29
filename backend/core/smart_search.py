import re
from django.db.models import Q, F
from .districts import JHARKHAND_DISTRICTS
from .search_language import normalize_query, SERVICE_ALIASES

CITY_ALIASES = (
    "daltonganj",
    "daltanganj",
    "dalton ganj",
    "medininagar",
    "medini nagar",
)

SYNONYMS = {
    "hospital": ("hospital",),
    "hospitals": ("hospital",),
    "doctor": ("doctor", "physician"),
    "doctors": ("doctor", "physician"),
    "pharmacy": (
        "pharmacy",
        "medical store",
        "medicine shop",
        "chemist",
    ),
    "chemist": ("chemist", "medical store", "pharmacy"),
    "restaurant": ("restaurant",),
    "restaurants": ("restaurant",),
}


for keyword, aliases in SERVICE_ALIASES.items():
    SYNONYMS[keyword] = tuple(dict.fromkeys(
        (*SYNONYMS.get(keyword, (keyword,)), *aliases)
    ))


def remove_phrase(text, phrase):
    return re.sub(
        r"(?<!\w)" + re.escape(phrase) + r"(?!\w)",
        " ",
        text,
    ).strip()


def parse_search(query, selected_district=""):

    query = normalize_query(query)

    rank = re.match(
        r"^(best|top rated|highest rated|top)\s+",
        query,
    )

    if rank:
        query = query[rank.end():]

    parts = re.split(
        r"\s+(?:in|near|at)\s+",
        query,
        maxsplit=1,
    )

    terms = parts[0]
    place = parts[1] if len(parts) == 2 else ""

    source = place if place else terms

    district = ""
    city = ""

    for alias in CITY_ALIASES:
        updated = remove_phrase(source, alias)

        if updated != source:
            city = "Daltonganj"
            district = "Palamu"
            source = updated

    for name in sorted(
        JHARKHAND_DISTRICTS,
        key=len,
        reverse=True,
    ):

        updated = remove_phrase(source, name.casefold())

        if updated != source:

            if not district:
                district = name

            if district == name:
                source = updated

    statewide = False

    if place:
        without_state = remove_phrase(source, "jharkhand")

        if without_state != source:
            statewide = not bool(district)
            source = without_state

        place = source
    else:
        terms = source

    terms = re.sub(
        r"(?<!\w)(medical store|medicine shop)(?!\w)",
        "pharmacy",
        terms,
    )

    return {
        "district": district or ("" if statewide else selected_district) or "",
        "statewide": statewide,
        "city": city,
        "place": " ".join(place.split()),
        "terms": terms.split(),
        "ranked": bool(rank),
    }


def location_match(token):

    return (
        Q(town__icontains=token)
        | (
            Q(show_public_address=True)
            & (
                Q(locality__icontains=token)
                | Q(street__icontains=token)
                | Q(landmark__icontains=token)
                | Q(address__icontains=token)
                | Q(pincode__iexact=token)
            )
        )
    )


def apply_search(queryset, intent):

    if intent["district"]:
        queryset = queryset.filter(
            district__iexact=intent["district"]
        )

    if intent["city"]:

        city_filter = Q()

        for alias in CITY_ALIASES:
            city_filter |= Q(town__iexact=alias)

        queryset = queryset.filter(city_filter)

    for token in intent["place"].split():

        queryset = queryset.filter(
            location_match(token)
        )

    for token in dict.fromkeys(intent["terms"]):

        match = location_match(token)

        for value in SYNONYMS.get(token, (token,)):

            match |= (
                Q(business_name__icontains=value)
                | Q(category__icontains=value)
                | Q(description__icontains=value)
            )

        queryset = queryset.filter(match)

    return queryset


def rank_results(queryset):

    return queryset.order_by(
        F("average_rating").desc(nulls_last=True),
        "-review_count",
        "business_name",
        "id",
    )
