"""Module entrypoint for ``python -m atomistic_lab``."""

import sys

from atomistic_lab.cli import main

if __name__ == "__main__":
    sys.exit(main())
