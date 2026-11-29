"""Generate deterministic synthetic import data using only Python's standard library."""
import csv
import json
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
SUBJECTS = ["Can't access my login", "Critical error in production", "Important invoice refund", "Feature suggestion for reports", "Crash: steps to reproduce", "A question for the team"]

def ticket(index):
    return {
        "customer_id": f"customer-{index:03d}",
        "customer_email": f"customer{index}@example.com",
        "customer_name": f"Sample Customer {index}",
        "subject": SUBJECTS[(index - 1) % 6],
        "description": f"Synthetic support request {index}. Please help us investigate this issue. Includes Unicode: Київ & café.",
        "status": ["new", "in_progress", "waiting_customer", "resolved", "closed"][(index - 1) % 5],
        "tags": ["sample", "training"],
        "metadata": {"source": "email", "browser": "Firefox", "device_type": "desktop"},
    }

def main():
    data = ROOT / "demo"
    (data / "sample_tickets.json").write_text(json.dumps([ticket(i) for i in range(1, 21)], ensure_ascii=False, indent=2) + "\n")
    fields = ["customer_id", "customer_email", "customer_name", "subject", "description", "status", "tags", "metadata.source", "metadata.browser", "metadata.device_type"]
    with (data / "sample_tickets.csv").open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fields); writer.writeheader()
        for i in range(1, 51):
            row = ticket(i); metadata = row.pop("metadata"); row.update({f"metadata.{k}": v for k, v in metadata.items()}); row["tags"] = json.dumps(row["tags"]); writer.writerow(row)
    root = ET.Element("tickets")
    for i in range(1, 31):
        node = ET.SubElement(root, "ticket")
        for key, value in ticket(i).items():
            child = ET.SubElement(node, key)
            if isinstance(value, dict):
                for k, v in value.items(): ET.SubElement(child, k).text = v
            elif isinstance(value, list):
                for v in value: ET.SubElement(child, "tag").text = v
            else: child.text = value
    ET.indent(root)
    ET.ElementTree(root).write(data / "sample_tickets.xml", encoding="utf-8", xml_declaration=True)
    fixtures = ROOT / "tests" / "fixtures"; fixtures.mkdir(parents=True, exist_ok=True)
    invalid = ticket(1); invalid.update(customer_email="invalid", subject="", description="short")
    (fixtures / "mixed_tickets.json").write_text(json.dumps([ticket(1), invalid], indent=2) + "\n")
    (fixtures / "malformed.json").write_text('[{"subject":')
    (fixtures / "malformed.xml").write_text('<tickets><ticket>')
    (fixtures / "malformed.csv").write_text('customer_id,subject\n"unclosed')

if __name__ == "__main__": main()
