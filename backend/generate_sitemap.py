import os
from pathlib import Path
import tempfile
import xml.etree.ElementTree as ET

os.environ.setdefault(
    "DJANGO_SETTINGS_MODULE",
    "config.settings"
)

import django
django.setup()

from core.districts import JHARKHAND_DISTRICTS
from core.public_business import public_businesses
from core.shopping_permissions import public_shops, public_products
from core.job_permissions import public_jobs, public_employers

DOMAIN = "https://localsetu.in"

FRONTEND = Path("/var/www/localsetu/frontend")

STATIC_PAGES = [
    "/",
    "/explore",
    "/explore/businesses",
    "/explore/services",
    "/shopping",
    "/shopping/shops",
    "/shopping/products",
    "/jobs",
    "/jobs/listings",
    "/about",
    "/privacy",
    "/terms",
    "/disclaimer",
    "/support",
    "/property",
    "/property/listings",
    *("/district/" + name.lower().replace(" ", "-") for name in JHARKHAND_DISTRICTS),
]

urls = [DOMAIN + path for path in STATIC_PAGES]

groups = [
    ("Businesses", public_businesses(), "/business/"),
    ("Shops", public_shops(), "/shopping/shops/"),
    ("Products", public_products(), "/shopping/products/"),
    ("Jobs", public_jobs(), "/jobs/listings/"),
    ("Employers", public_employers(), "/jobs/employers/"),
]

print(f"Static pages: {len(STATIC_PAGES)}")

for label, queryset, route in groups:
    ids = list(
        queryset.order_by("pk")
        .values_list("pk", flat=True)
        .distinct()
    )

    urls.extend(
        DOMAIN + route + str(pk)
        for pk in ids
    )

    print(f"{label}: {len(ids)}")

urls = list(dict.fromkeys(urls))

if len(urls) > 50000:
    raise RuntimeError("Sitemap requires splitting.")

namespace = "http://www.sitemaps.org/schemas/sitemap/0.9"

ET.register_namespace("", namespace)

root = ET.Element(f"{{{namespace}}}urlset")

for address in urls:
    entry = ET.SubElement(root, f"{{{namespace}}}url")
    ET.SubElement(entry, f"{{{namespace}}}loc").text = address

ET.indent(root)

content = ET.tostring(
    root,
    encoding="utf-8",
    xml_declaration=True
)

target = FRONTEND / "dist" / "sitemap.xml"

with tempfile.NamedTemporaryFile(
    dir=target.parent,
    delete=False
) as temporary:
    temp_path = Path(temporary.name)
    temporary.write(content)

temp_path.chmod(0o644)
os.replace(temp_path, target)

print(f"Total sitemap URLs: {len(urls)}")
print("Sitemap generated successfully.")
