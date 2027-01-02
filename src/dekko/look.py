"""A look of somebody's own: look.css next to config.json. It comes last in every page, so it can change any value and any part there
(docs/LOOKS.md). Without that file nothing of it is in the pages."""
import re
from pathlib import Path

from .config import CONFIG_DIR, ConfigError

NAME, MOST = "look.css", 60 * 1024      # it is in every page, and PhoneBox saves the pages often


def read(folder=CONFIG_DIR):
    """The styles without their notes, or "" where there are none."""
    path = Path(folder) / NAME
    if not path.is_file():
        return ""
    if path.stat().st_size > MOST:
        raise ConfigError(f"{path} is {path.stat().st_size // 1024} KB. It is in every page, so it can have {MOST // 1024} KB at most.")
    try:
        text = re.sub(r"/\*.*?\*/", "", path.read_text(encoding="utf-8"), flags=re.S).strip()
    except UnicodeDecodeError:
        raise ConfigError(f"{path} is not a text in UTF-8.") from None
    if "</" in text or "<!--" in text:
        raise ConfigError(f"{path} has something in it that is no CSS: </ or <!--.")
    addresses = [address.strip("\"' \n\t") for address in re.findall(r"url\(([^)]*)", text, flags=re.I)]
    # with a backslash a letter can be written as a number, and then nobody finds url( any more
    if "\\" in text or re.search(r"@import|image-set\(|\bsrc\(", text, flags=re.I) or not all(address.startswith("data:") for address in addresses):
        raise ConfigError(f"{path} loads something from elsewhere, or has a \\ in it. A look asks nobody on the internet for anything: put pictures and fonts into it as data: addresses.")
    return text
