# Re-export global fixtures for pytest discovery.
# Some test runs may not load backend/tests/conftest.py; this file ensures fixtures are available.

from tests.conftest import *  # noqa

