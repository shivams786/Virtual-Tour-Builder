import django.db.models.deletion
import tours.models
import uuid
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Tour",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("title", models.CharField(max_length=140)),
                ("slug", models.SlugField(blank=True, max_length=160, unique=True)),
                ("description", models.TextField(blank=True)),
                ("category", models.CharField(blank=True, max_length=80)),
                ("status", models.CharField(choices=[("draft", "Draft"), ("published", "Published")], default="draft", max_length=20)),
                ("visibility", models.CharField(choices=[("public", "Public"), ("unlisted", "Unlisted")], default="public", max_length=20)),
                ("cover_image", models.ImageField(blank=True, null=True, upload_to="tour-covers/")),
                ("location_lat", models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ("location_lng", models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ("formatted_address", models.CharField(blank=True, max_length=255)),
                ("published_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="tours", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "ordering": ["-updated_at"],
            },
        ),
        migrations.CreateModel(
            name="Scene",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("title", models.CharField(max_length=140)),
                ("description", models.TextField(blank=True)),
                ("panorama", models.ImageField(blank=True, null=True, upload_to=tours.models.panorama_upload_path)),
                ("order", models.PositiveIntegerField(default=0)),
                ("initial_yaw", models.FloatField(default=0)),
                ("initial_pitch", models.FloatField(default=0)),
                ("initial_fov", models.FloatField(default=90)),
                ("location_lat", models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ("location_lng", models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ("formatted_address", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("tour", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="scenes", to="tours.tour")),
            ],
            options={
                "ordering": ["order", "created_at"],
            },
        ),
        migrations.CreateModel(
            name="Hotspot",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("kind", models.CharField(choices=[("navigation", "Navigation"), ("information", "Information")], max_length=20)),
                ("label", models.CharField(max_length=120)),
                ("yaw", models.FloatField()),
                ("pitch", models.FloatField()),
                ("body", models.TextField(blank=True)),
                ("sort_order", models.PositiveIntegerField(default=0)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("scene", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="hotspots", to="tours.scene")),
                ("target_scene", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="incoming_hotspots", to="tours.scene")),
            ],
            options={
                "ordering": ["sort_order", "created_at"],
            },
        ),
        migrations.AddIndex(model_name="tour", index=models.Index(fields=["status", "visibility"], name="tours_tour_status_53ee57_idx")),
        migrations.AddIndex(model_name="tour", index=models.Index(fields=["owner", "-updated_at"], name="tours_tour_owner_i_73e342_idx")),
        migrations.AddIndex(model_name="tour", index=models.Index(fields=["category"], name="tours_tour_categor_d28303_idx")),
        migrations.AddIndex(model_name="tour", index=models.Index(fields=["slug"], name="tours_tour_slug_09f5fa_idx")),
        migrations.AddIndex(model_name="scene", index=models.Index(fields=["tour", "order"], name="tours_scene_tour_id_293960_idx")),
        migrations.AddIndex(model_name="scene", index=models.Index(fields=["tour", "title"], name="tours_scene_tour_id_a6e9fb_idx")),
        migrations.AddIndex(model_name="hotspot", index=models.Index(fields=["scene", "sort_order"], name="tours_hots_scene_i_6f04ad_idx")),
        migrations.AddIndex(model_name="hotspot", index=models.Index(fields=["target_scene"], name="tours_hots_target__47d89b_idx")),
        migrations.AddConstraint(model_name="scene", constraint=models.CheckConstraint(check=models.Q(("initial_pitch__gte", -90), ("initial_pitch__lte", 90)), name="scene_initial_pitch_range")),
        migrations.AddConstraint(model_name="scene", constraint=models.CheckConstraint(check=models.Q(("initial_fov__gte", 30), ("initial_fov__lte", 120)), name="scene_initial_fov_range")),
        migrations.AddConstraint(model_name="hotspot", constraint=models.CheckConstraint(check=models.Q(("yaw__gte", -180), ("yaw__lte", 180)), name="hotspot_yaw_range")),
        migrations.AddConstraint(model_name="hotspot", constraint=models.CheckConstraint(check=models.Q(("pitch__gte", -90), ("pitch__lte", 90)), name="hotspot_pitch_range")),
    ]
