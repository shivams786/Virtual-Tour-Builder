from __future__ import annotations

import uuid


class RequestIDMiddleware:
    """Attach a request id to every request and response for log correlation."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        incoming = request.META.get("HTTP_X_REQUEST_ID", "")
        request.request_id = (incoming or str(uuid.uuid4()))[:128]
        response = self.get_response(request)
        response["X-Request-ID"] = request.request_id
        return response
