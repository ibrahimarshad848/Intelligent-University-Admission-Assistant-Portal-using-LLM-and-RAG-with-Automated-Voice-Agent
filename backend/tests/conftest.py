import pytest

from app.services import passwords


def pytest_configure(config):
    config.addinivalue_line("markers", "real_leak_check: run passwords.is_leaked itself (HTTP is mocked in the test)")


@pytest.fixture(autouse=True)
def no_leak_lookup(monkeypatch, request):
    """Tests never call the real leaked password service."""
    if "real_leak_check" not in request.keywords:
        monkeypatch.setattr(passwords, "is_leaked", lambda p: False)
