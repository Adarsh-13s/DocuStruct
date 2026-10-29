import pytesseract
from pdf2image import convert_from_path

tesseract_path = r"C:\Users\sneha sharma\AppData\Local\Tesseract-OCR\tesseract.exe"

pytesseract.pytesseract.tesseract_cmd = tesseract_path

pdf_path = "uploads/INVOICE.pdf"

pages = convert_from_path(
    pdf_path,
    poppler_path=r"C:\Users\sneha sharma\Desktop\Release-26.02.0-0\poppler-26.02.0\Library\bin"
)

for i, page in enumerate(pages):
    text = pytesseract.image_to_string(page)

    print(f"\n--- PAGE {i + 1} ---\n")
    print(text)