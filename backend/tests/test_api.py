from io import BytesIO

from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from operations.models import AuditLog, Notification
from organizations.models import OrganizationMember
from organizations.services import ensure_personal_organization
from tours.models import Hotspot, Scene, Tour


def panorama_file(name="room.jpg", size=(2048, 1024)):
    buffer = BytesIO()
    Image.new("RGB", size, (80, 140, 150)).save(buffer, format="JPEG")
    return SimpleUploadedFile(name, buffer.getvalue(), content_type="image/jpeg")


class AuthApiTests(APITestCase):
    def test_register_login_refresh_and_current_user(self):
        register = self.client.post(
            reverse("auth-register"),
            {"email": "creator@example.com", "password": "StrongPass123!", "full_name": "Creator One"},
            format="json",
        )
        self.assertEqual(register.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", register.data)
        self.assertEqual(register.data["user"]["email"], "creator@example.com")

        login = self.client.post(
            reverse("auth-login"),
            {"email": "creator@example.com", "password": "StrongPass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, status.HTTP_200_OK)

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        current = self.client.get(reverse("auth-me"))
        self.assertEqual(current.status_code, status.HTTP_200_OK)
        self.assertEqual(current.data["full_name"], "Creator One")

        refreshed = self.client.post(reverse("auth-refresh"), {"refresh": login.data["refresh"]}, format="json")
        self.assertEqual(refreshed.status_code, status.HTTP_200_OK)
        self.assertIn("access", refreshed.data)


class TourPermissionTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner@example.com", "StrongPass123!", full_name="Owner")
        self.other = User.objects.create_user("other@example.com", "StrongPass123!", full_name="Other")
        self.tour = Tour.objects.create(owner=self.owner, title="Private Loft", description="Draft tour")
        self.scene = Scene.objects.create(tour=self.tour, title="Living room", order=0)
        self.scene.panorama.save("living-room.jpg", panorama_file(), save=True)

    def auth(self, user):
        response = self.client.post(reverse("auth-login"), {"email": user.email, "password": "StrongPass123!"}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")

    def test_client_owner_is_ignored_on_create(self):
        self.auth(self.owner)
        response = self.client.post(
            "/api/tours/",
            {
                "owner": self.other.id,
                "title": "Owner controlled",
                "description": "Created through the API",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created = Tour.objects.get(id=response.data["id"])
        self.assertEqual(created.owner, self.owner)

    def test_draft_private_until_published(self):
        anonymous = self.client.get(f"/api/tours/{self.tour.id}/")
        self.assertEqual(anonymous.status_code, status.HTTP_404_NOT_FOUND)

        self.auth(self.owner)
        own_draft = self.client.get(f"/api/tours/{self.tour.id}/")
        self.assertEqual(own_draft.status_code, status.HTTP_200_OK)

        published = self.client.post(f"/api/tours/{self.tour.id}/publish/")
        self.assertEqual(published.status_code, status.HTTP_200_OK)
        self.client.credentials()
        public = self.client.get(f"/api/tours/{self.tour.id}/")
        self.assertEqual(public.status_code, status.HTTP_200_OK)

    def test_other_creator_cannot_edit_tour(self):
        self.auth(self.other)
        response = self.client.patch(f"/api/tours/{self.tour.id}/", {"title": "Taken over"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.tour.refresh_from_db()
        self.assertEqual(self.tour.title, "Private Loft")

    def test_cross_tour_hotspot_is_rejected(self):
        other_tour = Tour.objects.create(owner=self.owner, title="Second tour")
        other_scene = Scene.objects.create(tour=other_tour, title="Other room", order=0)
        self.auth(self.owner)
        response = self.client.post(
            "/api/hotspots/",
            {
                "scene": str(self.scene.id),
                "kind": Hotspot.Kind.NAVIGATION,
                "label": "Wrong door",
                "yaw": 5,
                "pitch": 1,
                "target_scene": str(other_scene.id),
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Hotspot.objects.count(), 0)

    def test_upload_rejects_non_panorama_aspect_ratio(self):
        self.auth(self.owner)
        response = self.client.post(
            f"/api/scenes/{self.scene.id}/upload_panorama/",
            {"panorama": panorama_file(size=(1024, 1024))},
            format="multipart",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("panorama", response.data)


class OrganizationPlatformTests(APITestCase):
    def auth(self, user):
        response = self.client.post(reverse("auth-login"), {"email": user.email, "password": "StrongPass123!"}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")

    def test_v1_registration_creates_personal_workspace(self):
        response = self.client.post(
            "/api/v1/auth/register/",
            {"email": "new@example.com", "password": "StrongPass123!", "full_name": "New Creator"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(response.data["user"]["organizations"]), 1)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")

        organizations = self.client.get("/api/v1/organizations/")
        self.assertEqual(organizations.status_code, status.HTTP_200_OK)
        self.assertEqual(organizations.data["count"], 1)

    def test_editor_member_can_update_workspace_tour_and_records_audit(self):
        owner = User.objects.create_user("owner-org@example.com", "StrongPass123!", full_name="Owner")
        editor = User.objects.create_user("editor@example.com", "StrongPass123!", full_name="Editor")
        organization = ensure_personal_organization(owner)
        OrganizationMember.objects.create(organization=organization, user=editor, role=OrganizationMember.Role.EDITOR)
        tour = Tour.objects.create(owner=owner, organization=organization, title="Shared Draft")

        self.auth(editor)
        response = self.client.patch(f"/api/v1/tours/{tour.id}/", {"title": "Edited by teammate"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["can_edit"])
        tour.refresh_from_db()
        self.assertEqual(tour.title, "Edited by teammate")
        self.assertTrue(AuditLog.objects.filter(actor=editor, action="tour.updated", tour=tour).exists())

    def test_viewer_member_cannot_update_workspace_tour(self):
        owner = User.objects.create_user("owner-viewer@example.com", "StrongPass123!", full_name="Owner")
        viewer = User.objects.create_user("viewer@example.com", "StrongPass123!", full_name="Viewer")
        organization = ensure_personal_organization(owner)
        OrganizationMember.objects.create(organization=organization, user=viewer, role=OrganizationMember.Role.VIEWER)
        tour = Tour.objects.create(owner=owner, organization=organization, title="Read-only Draft")

        self.auth(viewer)
        response = self.client.patch(f"/api/v1/tours/{tour.id}/", {"title": "Not allowed"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        tour.refresh_from_db()
        self.assertEqual(tour.title, "Read-only Draft")

    def test_publish_by_teammate_notifies_owner(self):
        owner = User.objects.create_user("owner-publish@example.com", "StrongPass123!", full_name="Owner")
        editor = User.objects.create_user("publisher@example.com", "StrongPass123!", full_name="Publisher")
        organization = ensure_personal_organization(owner)
        OrganizationMember.objects.create(organization=organization, user=editor, role=OrganizationMember.Role.EDITOR)
        tour = Tour.objects.create(owner=owner, organization=organization, title="Launch Tour")
        scene = Scene.objects.create(tour=tour, title="Ready room")
        scene.panorama.save("ready-room.jpg", panorama_file(), save=True)

        self.auth(editor)
        response = self.client.post(f"/api/v1/tours/{tour.id}/publish/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], Tour.Status.PUBLISHED)
        self.assertTrue(Notification.objects.filter(user=owner, title="Tour published", is_read=False).exists())
