from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import ShopCategory
from core.shopping_categories import SHOP_CATEGORIES


class Command(BaseCommand):

    help = "Seed LocalSetu Shopping & Retail categories."

    @transaction.atomic
    def handle(self, *args, **options):

        created_count = 0
        updated_count = 0
        unchanged_count = 0

        self.stdout.write(
            "\nStarting LocalSetu retail category seeding...\n"
        )

        for category in SHOP_CATEGORIES:

            defaults = {
                "name": category["name"],
                "icon": category["icon"],
                "description": category["description"],
                "sort_order": category["sort_order"],
            }

            shop_category, created = (
                ShopCategory.objects.get_or_create(
                    slug=category["slug"],
                    defaults=defaults,
                )
            )

            if created:

                created_count += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Created: {shop_category.name}"
                    )
                )

                continue

            changed_fields = []

            for field, value in defaults.items():

                if getattr(shop_category, field) != value:

                    setattr(shop_category, field, value)

                    changed_fields.append(field)

            if changed_fields:

                shop_category.save(
                    update_fields=[
                        *changed_fields,
                        "updated_at",
                    ]
                )

                updated_count += 1

                self.stdout.write(
                    self.style.WARNING(
                        f"Updated: {shop_category.name}"
                    )
                )

            else:

                unchanged_count += 1

                self.stdout.write(
                    f"Already exists: {shop_category.name}"
                )

        self.stdout.write("\n" + "=" * 50)

        self.stdout.write(
            self.style.SUCCESS(
                "Retail category seeding completed."
            )
        )

        self.stdout.write(f"Created: {created_count}")

        self.stdout.write(f"Updated: {updated_count}")

        self.stdout.write(f"Unchanged: {unchanged_count}")

        self.stdout.write(
            f"Total categories: {ShopCategory.objects.count()}"
        )

        self.stdout.write(
            f"Active categories: "
            f"{ShopCategory.objects.filter(is_active=True).count()}"
        )

        self.stdout.write("=" * 50 + "\n")