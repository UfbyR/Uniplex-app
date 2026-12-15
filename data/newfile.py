import re

# Paste your full JS object into this file as a string
INPUT_FILE = "actressData.js"
OUTPUT_FILE = "actressData_fixed.js"


def slug_to_name(slug):
    """
    Convert:
    Haru-Minato -> Haru Minato
    ALYX-STAR -> ALYX STAR
    """
    return slug.replace("-", " ")


def build_thumbnail(name):
    return f'images/{name}.jpg'


def fix_quotes(line):
    """
    Add quotes to unquoted keys:
    type: -> "type":
    name: -> "name":
    banner: -> "banner":
    thumbnail: -> "thumbnail":
    gallery: -> "gallery":
    """
    keys = ["type", "name", "banner", "thumbnail", "gallery"]
    for key in keys:
        line = re.sub(rf'(\s*){key}(\s*):', rf'\1"{key}"\2:', line)
    return line


def process_js(text):
    lines = text.splitlines()
    output = []

    current_slug = None
    inside_block = False
    has_thumbnail = False

    for i, line in enumerate(lines):
        stripped = line.strip()

        # Detect actress key block start
        m = re.match(r'^"([^"]+)"\s*:\s*\{$', stripped)
        if m:
            current_slug = m.group(1)
            inside_block = True
            has_thumbnail = False
            output.append(line)
            continue

        # Inside actress block
        if inside_block:
            line = fix_quotes(line)

            if '"thumbnail"' in line:
                has_thumbnail = True

            # Before gallery insert thumbnail if missing
            if '"gallery"' in line and not has_thumbnail:
                name = slug_to_name(current_slug)
                indent = re.match(r'^(\s*)', line).group(1)
                output.append(f'{indent}"thumbnail": "{build_thumbnail(name)}",')
                has_thumbnail = True

            # Block end
            if stripped == "}," or stripped == "}":
                inside_block = False
                current_slug = None

        output.append(line)

    return "\n".join(output)


def main():
    with open(INPUT_FILE, "r", encoding="utf-8") as f:
        raw = f.read()

    fixed = process_js(raw)

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(fixed)

    print("✅ Fixed file saved as:", OUTPUT_FILE)


if __name__ == "__main__":
    main()