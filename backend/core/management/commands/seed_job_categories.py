from django.core.management.base import BaseCommand
from django.db import transaction

from core.job_models import JobCategory
from core.job_categories import JOB_CATEGORIES


class Command(BaseCommand):

    help = "Seed default LocalSetu job categories."

    @transaction.atomic
    def handle(self, *args, **options):

        created_count = 0
        updated_count = 0
        unchanged_count = 0

        self.stdout.write(
            self.style.SUCCESS(
                "\nLOCALSETU JOB CATEGORY SEEDING\n"
            )
        )

        for item in JOB_CATEGORIES:

            defaults = {
                "name": item["name"],
                "icon": item["icon"],
                "description": item["description"],
                "sort_order": item["sort_order"],
            }

            category, created = (
                JobCategory.objects.get_or_create(
                    slug=item["slug"],
                    defaults={
                        **defaults,
                        "is_active": True,
                    },
                )
            )

            if created:

                created_count += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"CREATED: {category.name}"
                    )
                )

                continue

            changed_fields = []

            for field, value in defaults.items():

                if getattr(category, field) != value:

                    setattr(category, field, value)

                    changed_fields.append(field)

            if changed_fields:

                category.save(
                    update_fields=[
                        *changed_fields,
                        "updated_at",
                    ]
                )

                updated_count += 1

                self.stdout.write(
                    self.style.WARNING(
                        f"UPDATED: {category.name}"
                    )
                )

            else:

                unchanged_count += 1

                self.stdout.write(
                    f"UNCHANGED: {category.name}"
                )

        self.stdout.write("\n" + "=" * 50)

        self.stdout.write(
            f"Created: {created_count}"
        )

        self.stdout.write(
            f"Updated: {updated_count}"
        )

        self.stdout.write(
            f"Unchanged: {unchanged_count}"
        )

        self.stdout.write(
            f"Total categories: "
            f"{JobCategory.objects.count()}"
        )

        self.stdout.write(
            f"Active categories: "
            f"{JobCategory.objects.filter(is_active=True).count()}"
        )

        self.stdout.write("=" * 50)

        self.stdout.write(
            self.style.SUCCESS(
                "\nJob categories seeded successfully."
            )
        )