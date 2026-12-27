from django.db import migrations


CATEGORIES = [
    ("Single Room", "single-room", "door-open"),
    ("Independent House", "independent-house", "house"),
    ("Apartment & Flat", "apartment-flat", "building"),
    ("PG Accommodation", "pg-accommodation", "bed"),
    ("Boys Hostel", "boys-hostel", "building-2"),
    ("Girls Hostel", "girls-hostel", "building-2"),
    ("Villa", "villa", "house"),
    ("Shop & Showroom", "shop-showroom", "store"),
    ("Office Space", "office-space", "briefcase"),
    ("Commercial Building", "commercial-building", "building"),
    ("Warehouse & Godown", "warehouse-godown", "warehouse"),
    ("Residential Plot", "residential-plot", "map"),
    ("Agricultural Land", "agricultural-land", "sprout"),
    ("Industrial Land", "industrial-land", "factory"),
    ("Farmhouse", "farmhouse", "trees"),
    ("Other Property", "other-property", "map-pin"),
]


AMENITIES = [
    ("Car Parking", "car-parking", "car"),
    ("Bike Parking", "bike-parking", "bike"),
    ("Wi-Fi", "wifi", "wifi"),
    ("24 Hour Water Supply", "water-supply", "droplets"),
    ("Power Backup", "power-backup", "battery-charging"),
    ("Electricity", "electricity", "zap"),
    ("Air Conditioning", "air-conditioning", "snowflake"),
    ("Lift", "lift", "arrow-up-down"),
    ("CCTV Surveillance", "cctv", "camera"),
    ("Security Guard", "security-guard", "shield"),
    ("Gated Community", "gated-community", "lock"),
    ("Attached Bathroom", "attached-bathroom", "bath"),
    ("Balcony", "balcony", "sun"),
    ("Kitchen", "kitchen", "cooking-pot"),
    ("Modular Kitchen", "modular-kitchen", "chef-hat"),
    ("Refrigerator", "refrigerator", "refrigerator"),
    ("Washing Machine", "washing-machine", "washing-machine"),
    ("Geyser", "geyser", "thermometer"),
    ("RO Drinking Water", "ro-water", "glass-water"),
    ("Dining Facility", "dining-facility", "utensils"),
    ("Study Table", "study-table", "book-open"),
    ("Wardrobe", "wardrobe", "door-closed"),
    ("Bed", "bed", "bed"),
    ("Gym", "gym", "dumbbell"),
    ("Garden", "garden", "trees"),
    ("Swimming Pool", "swimming-pool", "waves"),
    ("Terrace Access", "terrace-access", "sun"),
    ("Pet Friendly", "pet-friendly", "paw-print"),
    ("Fire Safety", "fire-safety", "fire-extinguisher"),
    ("Wheelchair Access", "wheelchair-access", "accessibility"),
    ("Nearby Hospital", "nearby-hospital", "hospital"),
    ("Nearby School", "nearby-school", "school"),
    ("Public Transport", "public-transport", "bus"),
    ("Main Road Access", "main-road-access", "route"),
    ("Boundary Wall", "boundary-wall", "fence"),
]


def create_property_data(apps, schema_editor):

    PropertyCategory = apps.get_model(
        "core",
        "PropertyCategory",
    )

    PropertyAmenity = apps.get_model(
        "core",
        "PropertyAmenity",
    )

    database = schema_editor.connection.alias

    for position, item in enumerate(CATEGORIES, start=1):

        name, slug, icon = item

        PropertyCategory.objects.using(
            database
        ).get_or_create(
            slug=slug,
            defaults={
                "name": name,
                "icon": icon,
                "display_order": position,
                "is_active": True,
            },
        )

    for name, slug, icon in AMENITIES:

        PropertyAmenity.objects.using(
            database
        ).get_or_create(
            slug=slug,
            defaults={
                "name": name,
                "icon": icon,
                "is_active": True,
            },
        )


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0012_property_marketplace"),
    ]

    operations = [
        migrations.RunPython(
            create_property_data,
            migrations.RunPython.noop,
        ),
    ]