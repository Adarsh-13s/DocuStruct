from extractor import extract_invoice_data


ocr_text = """
INVOICE
Invoice Number: INV-001
Date: 14 August 2026
Seller Name: ABC Technologies
Customer Name: XYZ Company

Item Quantity Unit Price Total

Laptop 2 50,000 %1,00,000
Mouse 3 %500 21,500
Keyboard 2 %1,000 2,000

Subtotal: %1,03,500
Tax (18%): 318,630
Grand Total: %1,22,130
"""


result = extract_invoice_data(ocr_text)

print(result)