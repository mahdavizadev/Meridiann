import os
from pathlib import Path

required = (
    "MERIDIAN_KEYSTORE_PASSWORD",
    "MERIDIAN_KEY_ALIAS",
    "MERIDIAN_KEY_PASSWORD",
)
for name in required:
    if not os.environ.get(name):
        raise SystemExit(f"Missing required GitHub Actions secret: {name}")

keystore = Path("android/meridian-signing.jks")
if not keystore.is_file() or keystore.stat().st_size == 0:
    raise SystemExit("Persistent Meridian keystore was not created.")

def escape_property(value: str) -> str:
    return (value.replace("\\", "\\\\")
                 .replace(":", "\\:")
                 .replace("=", "\\=")
                 .replace("#", "\\#")
                 .replace("!", "\\!"))

properties = {
    "storeFile": "meridian-signing.jks",
    "storePassword": os.environ["MERIDIAN_KEYSTORE_PASSWORD"],
    "keyAlias": os.environ["MERIDIAN_KEY_ALIAS"],
    "keyPassword": os.environ["MERIDIAN_KEY_PASSWORD"],
}
Path("android/keystore.properties").write_text(
    "".join(f"{key}={escape_property(value)}\n" for key, value in properties.items()),
    encoding="utf-8",
)

gradle = Path("android/app/build.gradle")
source = gradle.read_text(encoding="utf-8")
old = "    buildTypes {\n        release {"
new = ("    buildTypes {\n"
       "        debug {\n"
       "            signingConfig signingConfigs.release\n"
       "        }\n"
       "        release {")
if old not in source:
    raise SystemExit("Could not locate Android buildTypes block; refusing to alter Gradle config.")
if "debug {\n            signingConfig signingConfigs.release" not in source:
    source = source.replace(old, new, 1)
gradle.write_text(source, encoding="utf-8")
print("Persistent Meridian signing properties configured.")
