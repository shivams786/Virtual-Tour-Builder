from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from PIL import Image, ImageDraw

from tours.models import Hotspot, Scene, Tour
from organizations.services import ensure_personal_organization


def generated_panorama(name: str, base_color: tuple[int, int, int]) -> ContentFile:
    width, height = 2048, 1024
    image = Image.new("RGB", (width, height), base_color)
    draw = ImageDraw.Draw(image)

    for x in range(0, width, 64):
        shade = int(35 * (x / width))
        draw.rectangle((x, 0, x + 32, height), fill=(max(base_color[0] - shade, 0), max(base_color[1] - shade, 0), max(base_color[2] - shade, 0)))
    horizon = height // 2
    draw.rectangle((0, horizon - 4, width, horizon + 4), fill=(255, 255, 255))
    draw.ellipse((width // 2 - 90, horizon - 90, width // 2 + 90, horizon + 90), outline=(255, 214, 102), width=10)

    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=88)
    return ContentFile(buffer.getvalue(), name=name)


class Command(BaseCommand):
    help = "Create a local demo creator, generated panorama images, and one publishable tour."

    def handle(self, *args, **options):
        User = get_user_model()
        user, _ = User.objects.get_or_create(
            email="creator@example.com",
            defaults={"full_name": "Demo Creator"},
        )
        if not user.has_usable_password():
            user.set_password("ChangeMe123!")
            user.save(update_fields=["password"])
        organization = ensure_personal_organization(user)

        tour, _ = Tour.objects.get_or_create(
            owner=user,
            title="Harbor Studio Walkthrough",
            defaults={
                "organization": organization,
                "description": "A compact sample tour with generated 2:1 panoramas for local development.",
                "category": "Real Estate",
                "formatted_address": "Pier 3, Brooklyn, NY",
                "location_lat": "40.698200",
                "location_lng": "-73.997700",
            },
        )
        if organization and tour.organization_id is None:
            tour.organization = organization
            tour.save(update_fields=["organization", "updated_at"])

        lobby, _ = Scene.objects.get_or_create(
            tour=tour,
            title="Entry Gallery",
            defaults={"order": 0, "description": "Warm entry space with a view toward the studio.", "initial_yaw": 15},
        )
        studio, _ = Scene.objects.get_or_create(
            tour=tour,
            title="Main Studio",
            defaults={"order": 1, "description": "Open studio area prepared for a client walkthrough.", "initial_yaw": -20},
        )

        if not lobby.panorama:
            lobby.panorama.save("entry-gallery.jpg", generated_panorama("entry-gallery.jpg", (48, 120, 130)), save=True)
        if not studio.panorama:
            studio.panorama.save("main-studio.jpg", generated_panorama("main-studio.jpg", (118, 87, 45)), save=True)

        Hotspot.objects.get_or_create(
            scene=lobby,
            label="Step into the studio",
            defaults={"kind": Hotspot.Kind.NAVIGATION, "yaw": 42, "pitch": -4, "target_scene": studio, "sort_order": 0},
        )
        Hotspot.objects.get_or_create(
            scene=studio,
            label="Material notes",
            defaults={
                "kind": Hotspot.Kind.INFORMATION,
                "yaw": -35,
                "pitch": 2,
                "body": "The sample panorama is generated locally and safe to replace with your own uploaded room image.",
                "sort_order": 0,
            },
        )

        tour.publish()
        self.stdout.write(self.style.SUCCESS("Seeded creator@example.com / ChangeMe123! with a publishable demo tour."))
