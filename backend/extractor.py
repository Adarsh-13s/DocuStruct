import re


def clean_number(value):
    if not value:
        return None

    value = value.replace(",", "")
    value = re.sub(r"[^\d.]", "", value)

    try:
        return float(value)
    except ValueError:
        return None


def find_field(text, patterns):
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)

        if match:
            return match.group(1).strip()

    return None


def extract_invoice_data(text):

    data = {
        "invoice_number": None,
        "date": None,
        "seller_name": None,
        "customer_name": None,
        "subtotal": None,
        "tax": None,
        "grand_total": None,
        "items": [],
        "validation": {
            "status": "valid",
            "warnings": []
        }
    }

    # -------------------------
    # Invoice Number
    # -------------------------

    data["invoice_number"] = find_field(
        text,
        [
            r"(?:Invoice Number|Invoice No\.?|Invoice #)\s*[:\-]?\s*(.+)",
            r"(?:Bill Number|Bill No\.?|Bill #)\s*[:\-]?\s*(.+)"
        ]
    )

    # -------------------------
    # Date
    # -------------------------

    data["date"] = find_field(
        text,
        [
            r"(?:Invoice Date|Date)\s*[:\-]?\s*(.+)"
        ]
    )

    # -------------------------
    # Seller
    # -------------------------

    data["seller_name"] = find_field(
        text,
        [
            r"(?:Seller Name|Seller|From|Vendor)\s*[:\-]?\s*(.+)"
        ]
    )

    # -------------------------
    # Customer
    # -------------------------

    data["customer_name"] = find_field(
        text,
        [
            r"(?:Customer Name|Customer|Bill To|Buyer)\s*[:\-]?\s*(.+)"
        ]
    )

    # -------------------------
    # Subtotal
    # -------------------------

    match = re.search(
        r"(?:Subtotal|Sub Total|Amount Before Tax|Taxable Amount)"
        r"\s*[:\-]?\s*[₹$%]?\s*([\d,]+(?:\.\d+)?)",
        text,
        re.IGNORECASE
    )

    if match:
        data["subtotal"] = clean_number(match.group(1))

    # -------------------------
    # Tax
    # -------------------------

    match = re.search(
        r"(?:Tax|GST|VAT|CGST|SGST|IGST)"
        r"(?:\s*\(\s*[\d.]+%\s*\))?"
        r"\s*[:\-]?\s*[₹$%]?\s*([\d,]+(?:\.\d+)?)",
        text,
        re.IGNORECASE
    )

    if match:
        data["tax"] = clean_number(match.group(1))

    # -------------------------
    # Grand Total
    # -------------------------

    match = re.search(
        r"(?:Grand Total|Total Amount|Total Due|Amount Payable|Net Amount)"
        r"\s*[:\-]?\s*[₹$%]?\s*([\d,]+(?:\.\d+)?)",
        text,
        re.IGNORECASE
    )

    if match:
        data["grand_total"] = clean_number(match.group(1))

    # -------------------------
    # Items
    # -------------------------

    item_pattern = re.compile(
        r"^(.+?)\s+(\d+)\s+"
        r"[₹$%]?\s*([\d,]+(?:\.\d+)?)\s+"
        r"[₹$%]?\s*([\d,]+(?:\.\d+)?)$",
        re.IGNORECASE
    )

    for line in text.splitlines():

        line = line.strip()

        match = item_pattern.match(line)

        if not match:
            continue

        item_name = match.group(1).strip()

        if item_name.lower() in [
            "item",
            "description",
            "product",
            "particulars",
            "invoice",
            "total"
        ]:
            continue

        quantity = int(match.group(2))

        unit_price = clean_number(match.group(3))

        extracted_total = clean_number(match.group(4))

        calculated_total = quantity * unit_price

        item = {
            "item": item_name,
            "quantity": quantity,
            "unit_price": unit_price,
            "total": extracted_total,
            "calculated_total": calculated_total,
            "corrected": False
        }

        # -------------------------
        # Validate Item
        # -------------------------

        if extracted_total != calculated_total:

            item["corrected"] = True
            item["total"] = calculated_total

            data["validation"]["status"] = "warning"

            data["validation"]["warnings"].append(
                f"{item_name}: OCR total "
                f"{extracted_total} did not match "
                f"quantity × unit price. "
                f"Corrected to {calculated_total}."
            )

        data["items"].append(item)

    # -------------------------
    # Validate Subtotal
    # -------------------------

    calculated_subtotal = sum(
        item["total"]
        for item in data["items"]
    )

    if (
        data["subtotal"] is not None
        and data["items"]
        and data["subtotal"] != calculated_subtotal
    ):

        data["validation"]["status"] = "warning"

        data["validation"]["warnings"].append(
            f"Subtotal mismatch. "
            f"OCR: {data['subtotal']}, "
            f"Calculated: {calculated_subtotal}."
        )

    # -------------------------
    # Validate Grand Total
    # -------------------------

    if (
        data["subtotal"] is not None
        and data["tax"] is not None
        and data["grand_total"] is not None
    ):

        calculated_grand_total = (
            data["subtotal"] + data["tax"]
        )

        if data["grand_total"] != calculated_grand_total:

            data["validation"]["status"] = "warning"

            data["validation"]["warnings"].append(
                f"Grand total mismatch. "
                f"OCR: {data['grand_total']}, "
                f"Calculated: {calculated_grand_total}."
            )

    return data