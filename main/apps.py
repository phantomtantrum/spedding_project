from django.apps import AppConfig
from django.db.models.signals import post_migrate


def create_default_categories(sender, **kwargs):
    from main.models import TransactionCategory, DEFAULT_CATEGORIES

    if TransactionCategory.objects.exists():
        return
    for category_id, name in DEFAULT_CATEGORIES.items():
        TransactionCategory.objects.create(id=category_id, name=name)


class  MainConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'main'

    def ready(self):
        import main.signals  # Замість 'your_app_name' вкажіть назву вашого додатку
        post_migrate.connect(create_default_categories, sender=self)
