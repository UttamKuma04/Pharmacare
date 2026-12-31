"""Fill in a list price (MRP) for products that do not have one.

The storefront shows a struck-through MRP and a discount badge whenever
`Product.mrp` is above `Product.price`. Catalogue rows imported without an
MRP therefore render without any saving. This command backfills one.

It is intentionally a manual command, not a migration: the numbers it writes
are derived, not sourced from a distributor, so it suits demo and staging
data rather than a live catalogue.

    python manage.py backfill_mrp --margin 22 --jitter 10
"""

import random
from decimal import Decimal, ROUND_HALF_UP

from django.core.management.base import BaseCommand, CommandError

from products.models import Product


class Command(BaseCommand):
    help = 'Derive a list price (MRP) for products that are missing one.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--margin', type=float, default=20.0,
            help='Average discount off MRP, as a percentage (default: 20).',
        )
        parser.add_argument(
            '--jitter', type=float, default=8.0,
            help='Random spread around the margin, in percentage points '
                 '(default: 8), so every card does not show the same number.',
        )
        parser.add_argument(
            '--overwrite', action='store_true',
            help='Also recalculate products that already have an MRP.',
        )
        parser.add_argument(
            '--dry-run', action='store_true',
            help='Report what would change without writing anything.',
        )

    def handle(self, *args, **options):
        margin = options['margin']
        jitter = options['jitter']

        if not 0 < margin < 90:
            raise CommandError('--margin must be between 0 and 90.')
        if jitter < 0 or margin - jitter <= 0 or margin + jitter >= 90:
            raise CommandError('--jitter must keep the margin within 0-90%.')

        products = Product.objects.all()
        if not options['overwrite']:
            products = products.filter(mrp__isnull=True)

        updates = []
        for product in products.iterator():
            discount = Decimal(str(random.uniform(margin - jitter, margin + jitter)))
            # price = mrp * (1 - discount/100)  ->  mrp = price / (1 - discount/100)
            mrp = (product.price / (Decimal(1) - discount / Decimal(100))).quantize(
                Decimal('0.01'), rounding=ROUND_HALF_UP
            )
            if mrp <= product.price:
                continue
            product.mrp = mrp
            updates.append(product)

        if options['dry_run']:
            for product in updates[:10]:
                self.stdout.write(
                    f'  {product.name[:48]:<50} {product.price} -> MRP {product.mrp}'
                )
            if len(updates) > 10:
                self.stdout.write(f'  … and {len(updates) - 10} more')
            self.stdout.write(
                self.style.WARNING(f'Dry run: {len(updates)} products would be updated.')
            )
            return

        Product.objects.bulk_update(updates, ['mrp'], batch_size=500)
        self.stdout.write(
            self.style.SUCCESS(f'Set an MRP on {len(updates)} products.')
        )
