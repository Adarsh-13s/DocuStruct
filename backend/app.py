from flask import (
    Flask,
    jsonify,
    request,
    send_file,
    send_from_directory
)
from flask_cors import CORS
import mysql.connector
import os
import csv
import io
import tempfile
import requests
import time
from dotenv import load_dotenv
from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)
from werkzeug.utils import secure_filename
import pytesseract
from pdf2image import convert_from_path
from openpyxl import Workbook
import cloudinary
import cloudinary.uploader
import cloudinary.utils
from extractor import extract_invoice_data
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    jwt_required,
    get_jwt_identity
)


# =========================================================
# LOAD ENVIRONMENT
# =========================================================

load_dotenv()


# =========================================================
# FLASK APP
# =========================================================

app = Flask(__name__)

CORS(
    app,
    resources={
        r"/api/*": {
            "origins": "*"
        }
    }
)


# =========================================================
# JWT CONFIGURATION
# =========================================================

app.config["JWT_SECRET_KEY"] = os.getenv(
    "JWT_SECRET_KEY",
    "docustruct-secret-key-change-this"
)

jwt = JWTManager(app)


# =========================================================
# UPLOAD CONFIGURATION
# =========================================================

UPLOAD_FOLDER = "uploads"

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

os.makedirs(
    UPLOAD_FOLDER,
    exist_ok=True
)


# =========================================================
# CLOUDINARY CONFIGURATION
# =========================================================

cloudinary.config(
    cloud_name=os.getenv(
        "CLOUDINARY_CLOUD_NAME"
    ),
    api_key=os.getenv(
        "CLOUDINARY_API_KEY"
    ),
    api_secret=os.getenv(
        "CLOUDINARY_API_SECRET"
    ),
    secure=True
)


# =========================================================
# TESSERACT
# =========================================================

TESSERACT_PATH = (
    r"C:\Users\sneha sharma\AppData\Local"
    r"\Tesseract-OCR\tesseract.exe"
)

pytesseract.pytesseract.tesseract_cmd = (
    TESSERACT_PATH
)


# =========================================================
# POPPLER
# =========================================================

POPPLER_PATH = (
    r"C:\Users\sneha sharma\Desktop"
    r"\Release-26.02.0-0"
    r"\poppler-26.02.0"
    r"\Library\bin"
)


# =========================================================
# ALLOWED FILE TYPES
# =========================================================

ALLOWED_EXTENSIONS = {
    "pdf",
    "png",
    "jpg",
    "jpeg"
}


# =========================================================
# ALLOWED FILE FUNCTION
# =========================================================

def allowed_file(filename):

    return (
        "." in filename
        and
        filename.rsplit(
            ".",
            1
        )[1].lower()
        in ALLOWED_EXTENSIONS
    )


# =========================================================
# DATABASE CONNECTION
# =========================================================

def get_db():

    return mysql.connector.connect(
        host=os.getenv("DB_HOST"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME")
    )


# =========================================================
# HOME
# =========================================================

@app.route("/")
def home():

    return (
        "DocuStruct AI Backend is running!"
    )


# =========================================================
# TEST API
# =========================================================

@app.route("/api/test")
def test():

    return jsonify({
        "message":
            "React and Flask are connected successfully!"
    })


# =========================================================
# DATABASE TEST
# =========================================================

@app.route("/api/db-test")
def db_test():

    db = None
    cursor = None

    try:

        db = get_db()

        cursor = db.cursor()

        cursor.execute(
            "SELECT DATABASE()"
        )

        database = cursor.fetchone()

        return jsonify({

            "message":
                "MySQL connected successfully!",

            "database":
                database[0]

        }), 200

    except Exception as e:

        return jsonify({

            "message":
                "MySQL connection failed.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            cursor.close()

        if db:

            db.close()


# =========================================================
# REGISTER
# =========================================================

@app.route(
    "/api/register",
    methods=["POST"]
)
def register():

    db = None
    cursor = None

    try:

        data = request.get_json()

        if not data:

            return jsonify({
                "message":
                    "Invalid request data."
            }), 400

        full_name = data.get(
            "full_name"
        )

        organization = data.get(
            "organization"
        )

        email = data.get(
            "email"
        )

        password = data.get(
            "password"
        )

        if not full_name:

            return jsonify({
                "message":
                    "Full name is required."
            }), 400

        if not email:

            return jsonify({
                "message":
                    "Email is required."
            }), 400

        if not password:

            return jsonify({
                "message":
                    "Password is required."
            }), 400

        if len(password) < 6:

            return jsonify({
                "message":
                    "Password must contain at least 6 characters."
            }), 400

        db = get_db()

        cursor = db.cursor()

        cursor.execute(
            """
            SELECT id
            FROM users
            WHERE email = %s
            """,
            (email,)
        )

        existing_user = cursor.fetchone()

        if existing_user:

            return jsonify({
                "message":
                    "An account with this email already exists."
            }), 409

        hashed_password = generate_password_hash(
            password
        )

        cursor.execute(
            """
            INSERT INTO users
            (
                full_name,
                organization,
                email,
                password
            )
            VALUES
            (
                %s,
                %s,
                %s,
                %s
            )
            """,
            (
                full_name,
                organization,
                email,
                hashed_password
            )
        )

        db.commit()

        return jsonify({

            "message":
                "Account created successfully!"

        }), 201

    except Exception as e:

        if db:

            db.rollback()

        print(
            "REGISTER ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "Registration failed.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            cursor.close()

        if db:

            db.close()


# =========================================================
# LOGIN
# =========================================================

@app.route(
    "/api/login",
    methods=["POST"]
)
def login():

    db = None
    cursor = None

    try:

        data = request.get_json()

        if not data:

            return jsonify({
                "message":
                    "Invalid request data."
            }), 400

        email = data.get(
            "email"
        )

        password = data.get(
            "password"
        )

        if not email or not password:

            return jsonify({
                "message":
                    "Email and password are required."
            }), 400

        db = get_db()

        cursor = db.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                id,
                full_name,
                organization,
                email,
                password
            FROM users
            WHERE email = %s
            """,
            (email,)
        )

        user = cursor.fetchone()

        if not user:

            return jsonify({
                "message":
                    "Invalid email or password."
            }), 401

        password_valid = check_password_hash(
            user["password"],
            password
        )

        if not password_valid:

            return jsonify({
                "message":
                    "Invalid email or password."
            }), 401

        access_token = create_access_token(
            identity=str(
                user["id"]
            )
        )

        return jsonify({

            "message":
                "Login successful!",

            "access_token":
                access_token,

            "user": {

                "id":
                    user["id"],

                "full_name":
                    user["full_name"],

                "organization":
                    user["organization"],

                "email":
                    user["email"]

            }

        }), 200

    except Exception as e:

        print(
            "LOGIN ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "Login failed.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            cursor.close()

        if db:

            db.close()


# =========================================================
# JWT ERROR HANDLERS
# =========================================================

@jwt.unauthorized_loader
def unauthorized_callback(error):

    return jsonify({

        "message":
            "Authentication required."

    }), 401


@jwt.invalid_token_loader
def invalid_token_callback(error):

    return jsonify({

        "message":
            "Invalid authentication token."

    }), 401


@jwt.expired_token_loader
def expired_token_callback(
    jwt_header,
    jwt_payload
):

    return jsonify({

        "message":
            "Your session has expired. Please login again."

    }), 401


# =========================================================
# GET CURRENT USER ID
# =========================================================

def get_logged_in_user_id():

    identity = get_jwt_identity()

    return int(identity)


# =========================================================
# CLOUDINARY UPLOAD
# =========================================================

def upload_to_cloudinary(
    file_path,
    original_filename
):

    extension = os.path.splitext(
        original_filename
    )[1].lower()

    if extension == ".pdf":

        result = cloudinary.uploader.upload(
            file_path,
            folder="docustruct/documents",
            resource_type="raw",
            use_filename=True,
            unique_filename=True,
            overwrite=False
        )

    else:

        result = cloudinary.uploader.upload(
            file_path,
            folder="docustruct/documents",
            resource_type="image",
            use_filename=True,
            unique_filename=True,
            overwrite=False
        )

    return {

        "url":
            result.get(
                "secure_url"
            ),

        "public_id":
            result.get(
                "public_id"
            ),

        "resource_type":
            result.get(
                "resource_type"
            )

    }


# =========================================================
# CLOUDINARY DELETE
# =========================================================

def delete_from_cloudinary(
    public_id,
    resource_type="image"
):

    if not public_id:

        return

    try:

        cloudinary.uploader.destroy(
            public_id,
            resource_type=resource_type
        )

    except Exception as e:

        print(
            "CLOUDINARY DELETE ERROR:",
            str(e)
        )


# =========================================================
# DOWNLOAD FILE FROM CLOUDINARY
# =========================================================

def download_from_cloudinary(
    public_id,
    filename,
    resource_type="raw"
):

    if not public_id:

        raise Exception(
            "Cloudinary public ID is missing."
        )

    safe_filename = secure_filename(
        filename
    )

    extension = os.path.splitext(
        safe_filename
    )[1].lower().lstrip(".")
    
    if not extension:

        raise Exception(
            "Unable to determine file format."
        )

    # -----------------------------------------------------
    # Generate temporary signed download URL
    # -----------------------------------------------------

    signed_url = cloudinary.utils.private_download_url(
        public_id,
        extension,
        resource_type=resource_type,
        type="upload",
        expires_at=int(
            time.time()
        ) + 300,
        attachment=False
    )

    print(
        "Generated signed Cloudinary download URL."
    )

    # -----------------------------------------------------
    # Download file
    # -----------------------------------------------------

    response = requests.get(
        signed_url,
        timeout=60
    )

    response.raise_for_status()

    # -----------------------------------------------------
    # Temporary file
    # -----------------------------------------------------

    temp_dir = tempfile.gettempdir()

    temp_path = os.path.join(
        temp_dir,
        f"docustruct_{safe_filename}"
    )

    with open(
        temp_path,
        "wb"
    ) as file:

        file.write(
            response.content
        )

    return temp_path


# =========================================================
# OCR FUNCTION
# =========================================================

def perform_ocr(file_path):

    filename = os.path.basename(
        file_path
    )

    if filename.lower().endswith(
        ".pdf"
    ):

        pages = convert_from_path(
            file_path,
            poppler_path=POPPLER_PATH
        )

        extracted_text = ""

        for page in pages:

            extracted_text += (
                pytesseract.image_to_string(
                    page
                )
            )

            extracted_text += "\n"

        return extracted_text

    return pytesseract.image_to_string(
        file_path
    )


# =========================================================
# UPLOAD API
# =========================================================

@app.route(
    "/api/upload",
    methods=["POST"]
)
@jwt_required()
def upload_file():

    file_path = None
    cloudinary_data = None

    try:

        if "file" not in request.files:

            return jsonify({
                "message":
                    "No file uploaded."
            }), 400

        file = request.files["file"]

        if file.filename == "":

            return jsonify({
                "message":
                    "No file selected."
            }), 400

        if not allowed_file(
            file.filename
        ):

            return jsonify({
                "message":
                    "Only PDF, PNG, JPG and JPEG files are allowed."
            }), 400

        filename = secure_filename(
            file.filename
        )

        file_path = os.path.join(
            UPLOAD_FOLDER,
            filename
        )

        file.save(
            file_path
        )

        cloudinary_data = (
            upload_to_cloudinary(
                file_path,
                filename
            )
        )

        return jsonify({

            "message":
                "File uploaded successfully!",

            "filename":
                filename,

            "cloudinary_url":
                cloudinary_data["url"],

            "cloudinary_public_id":
                cloudinary_data["public_id"]

        }), 200

    except Exception as e:

        print(
            "UPLOAD ERROR:",
            str(e)
        )

        if cloudinary_data:

            delete_from_cloudinary(
                cloudinary_data.get(
                    "public_id"
                ),
                cloudinary_data.get(
                    "resource_type",
                    "image"
                )
            )

        return jsonify({

            "message":
                "File upload failed.",

            "error":
                str(e)

        }), 500

    finally:

        if file_path and os.path.exists(
            file_path
        ):

            try:

                os.remove(
                    file_path
                )

            except Exception:

                pass


# =========================================================
# OCR + DATABASE
# =========================================================

@app.route(
    "/api/ocr",
    methods=["POST"]
)
@jwt_required()
def ocr_document():

    print(
        "OCR API CALLED"
    )

    db = None
    cursor = None

    file_path = None
    cloudinary_data = None

    try:

        user_id = get_logged_in_user_id()

        # -------------------------------------------------
        # FILE CHECK
        # -------------------------------------------------

        if "file" not in request.files:

            return jsonify({
                "message":
                    "No file uploaded."
            }), 400

        file = request.files["file"]

        if file.filename == "":

            return jsonify({
                "message":
                    "No file selected."
            }), 400

        if not allowed_file(
            file.filename
        ):

            return jsonify({
                "message":
                    "Only PDF, PNG, JPG and JPEG files are allowed."
            }), 400

        # -------------------------------------------------
        # SAVE FILE
        # -------------------------------------------------

        filename = secure_filename(
            file.filename
        )

        file_path = os.path.join(
            UPLOAD_FOLDER,
            filename
        )

        file.save(
            file_path
        )

        # -------------------------------------------------
        # CLOUDINARY
        # -------------------------------------------------

        cloudinary_data = (
            upload_to_cloudinary(
                file_path,
                filename
            )
        )

        cloudinary_url = (
            cloudinary_data["url"]
        )

        cloudinary_public_id = (
            cloudinary_data["public_id"]
        )

        # -------------------------------------------------
        # OCR
        # -------------------------------------------------

        extracted_text = perform_ocr(
            file_path
        )

        # -------------------------------------------------
        # EXTRACTION
        # -------------------------------------------------

        structured_data = (
            extract_invoice_data(
                extracted_text
            )
        )

        print(
            "\n========== EXTRACTED DATA =========="
        )

        print(
            structured_data
        )

        print(
            "====================================\n"
        )

        # -------------------------------------------------
        # DATABASE
        # -------------------------------------------------

        db = get_db()

        cursor = db.cursor()

        cursor.execute(
            """
            INSERT INTO documents
            (
                filename,
                invoice_number,
                invoice_date,
                seller_name,
                customer_name,
                subtotal,
                tax,
                grand_total,
                user_id,
                cloudinary_url,
                cloudinary_public_id
            )
            VALUES
            (
                %s,
                %s,
                %s,
                %s,
                %s,
                %s,
                %s,
                %s,
                %s,
                %s,
                %s
            )
            """,
            (

                filename,

                structured_data.get(
                    "invoice_number"
                ),

                structured_data.get(
                    "date"
                ),

                structured_data.get(
                    "seller_name"
                ),

                structured_data.get(
                    "customer_name"
                ),

                structured_data.get(
                    "subtotal"
                ),

                structured_data.get(
                    "tax"
                ),

                structured_data.get(
                    "grand_total"
                ),

                user_id,

                cloudinary_url,

                cloudinary_public_id

            )
        )

        document_id = (
            cursor.lastrowid
        )

        # -------------------------------------------------
        # ITEMS
        # -------------------------------------------------

        items = structured_data.get(
            "items",
            []
        )

        for item in items:

            cursor.execute(
                """
                INSERT INTO document_items
                (
                    document_id,
                    item_name,
                    quantity,
                    unit_price,
                    total
                )
                VALUES
                (
                    %s,
                    %s,
                    %s,
                    %s,
                    %s
                )
                """,
                (

                    document_id,

                    item.get(
                        "item"
                    ),

                    item.get(
                        "quantity"
                    ),

                    item.get(
                        "unit_price"
                    ),

                    item.get(
                        "total"
                    )

                )
            )

        db.commit()

        return jsonify({

            "message":
                "Document processed and saved successfully!",

            "filename":
                filename,

            "document_id":
                document_id,

            "cloudinary_url":
                cloudinary_url,

            "cloudinary_public_id":
                cloudinary_public_id,

            "text":
                extracted_text,

            "data":
                structured_data

        }), 200

    except Exception as e:

        print(
            "\n========== OCR ERROR =========="
        )

        print(
            str(e)
        )

        print(
            "================================\n"
        )

        if db:

            try:

                db.rollback()

            except Exception:

                pass

        if cloudinary_data:

            delete_from_cloudinary(
                cloudinary_data.get(
                    "public_id"
                ),
                cloudinary_data.get(
                    "resource_type",
                    "image"
                )
            )

        return jsonify({

            "message":
                "Document processing failed.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            try:

                cursor.close()

            except Exception:

                pass

        if db:

            try:

                db.close()

            except Exception:

                pass

        if file_path and os.path.exists(
            file_path
        ):

            try:

                os.remove(
                    file_path
                )

            except Exception:

                pass


# =========================================================
# GET DOCUMENTS
# =========================================================

@app.route(
    "/api/documents",
    methods=["GET"]
)
@jwt_required()
def get_documents():

    db = None
    cursor = None

    try:

        user_id = get_logged_in_user_id()

        db = get_db()

        cursor = db.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                id,
                filename,
                invoice_number,
                invoice_date,
                seller_name,
                customer_name,
                subtotal,
                tax,
                grand_total,
                uploaded_at,
                user_id,
                cloudinary_url,
                cloudinary_public_id
            FROM documents
            WHERE user_id = %s
            ORDER BY uploaded_at DESC
            """,
            (user_id,)
        )

        documents = cursor.fetchall()

        return jsonify({

            "documents":
                documents

        }), 200

    except Exception as e:

        print(
            "GET DOCUMENTS ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "Unable to fetch documents.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            cursor.close()

        if db:

            db.close()

# =========================================================
# DASHBOARD STATISTICS
# =========================================================

@app.route(
    "/api/dashboard/stats",
    methods=["GET"]
)
@jwt_required()
def dashboard_stats():

    db = None
    cursor = None

    try:

        user_id = get_logged_in_user_id()

        db = get_db()

        cursor = db.cursor(
            dictionary=True
        )

        # -------------------------------------------------
        # GET STATISTICS
        # -------------------------------------------------

        cursor.execute(
            """
            SELECT

                COUNT(*) AS total_documents,

                COALESCE(
                    SUM(grand_total),
                    0
                ) AS total_invoice_value,

                SUM(
                    CASE
                        WHEN DATE(uploaded_at) = CURDATE()
                        THEN 1
                        ELSE 0
                    END
                ) AS uploaded_today,

                SUM(
                    CASE
                        WHEN YEAR(uploaded_at) = YEAR(CURDATE())
                        AND MONTH(uploaded_at) = MONTH(CURDATE())
                        THEN 1
                        ELSE 0
                    END
                ) AS uploaded_this_month

            FROM documents

            WHERE user_id = %s
            """,
            (user_id,)
        )

        stats = cursor.fetchone()

        return jsonify({

            "total_documents":
                stats["total_documents"] or 0,

            "total_invoice_value":
                float(
                    stats["total_invoice_value"] or 0
                ),

            "uploaded_today":
                stats["uploaded_today"] or 0,

            "uploaded_this_month":
                stats["uploaded_this_month"] or 0

        }), 200

    except Exception as e:

        print(
            "DASHBOARD STATS ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "Unable to load dashboard statistics.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            cursor.close()

        if db:

            db.close()


# =========================================================
# SEARCH DOCUMENTS
# =========================================================

@app.route(
    "/api/documents/search",
    methods=["GET"]
)
@jwt_required()
def search_documents():

    db = None
    cursor = None

    try:

        user_id = get_logged_in_user_id()

        search = request.args.get(
            "q",
            ""
        ).strip()

        search_value = (
            f"%{search}%"
        )

        db = get_db()

        cursor = db.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                id,
                filename,
                invoice_number,
                invoice_date,
                seller_name,
                customer_name,
                subtotal,
                tax,
                grand_total,
                uploaded_at,
                user_id,
                cloudinary_url,
                cloudinary_public_id
            FROM documents
            WHERE user_id = %s
            AND
            (
                filename LIKE %s
                OR invoice_number LIKE %s
                OR invoice_date LIKE %s
                OR seller_name LIKE %s
                OR customer_name LIKE %s
            )
            ORDER BY uploaded_at DESC
            """,
            (
                user_id,
                search_value,
                search_value,
                search_value,
                search_value,
                search_value
            )
        )

        documents = cursor.fetchall()

        return jsonify({

            "documents":
                documents

        }), 200

    except Exception as e:

        print(
            "SEARCH ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "Unable to search documents.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            cursor.close()

        if db:

            db.close()


# =========================================================
# GET DOCUMENT ITEMS
# =========================================================

@app.route(
    "/api/documents/<int:document_id>/items",
    methods=["GET"]
)
@jwt_required()
def get_document_items(
    document_id
):

    db = None
    cursor = None

    try:

        user_id = get_logged_in_user_id()

        db = get_db()

        cursor = db.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                di.id,
                di.document_id,
                di.item_name,
                di.quantity,
                di.unit_price,
                di.total
            FROM document_items di
            INNER JOIN documents d
                ON di.document_id = d.id
            WHERE
                di.document_id = %s
                AND d.user_id = %s
            """,
            (
                document_id,
                user_id
            )
        )

        items = cursor.fetchall()

        return jsonify({

            "items":
                items

        }), 200

    except Exception as e:

        print(
            "ITEMS ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "Unable to fetch document items.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            cursor.close()

        if db:

            db.close()


# =========================================================
# DELETE DOCUMENT
# =========================================================

@app.route(
    "/api/documents/<int:document_id>",
    methods=["DELETE"]
)
@jwt_required()
def delete_document(
    document_id
):

    db = None
    cursor = None

    try:

        user_id = get_logged_in_user_id()

        db = get_db()

        cursor = db.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                filename,
                cloudinary_public_id,
                cloudinary_url
            FROM documents
            WHERE
                id = %s
                AND user_id = %s
            """,
            (
                document_id,
                user_id
            )
        )

        document = cursor.fetchone()

        if not document:

            return jsonify({

                "message":
                    "Document not found."

            }), 404

        # -------------------------------------------------
        # DELETE ITEMS
        # -------------------------------------------------

        cursor.execute(
            """
            DELETE FROM document_items
            WHERE document_id = %s
            """,
            (document_id,)
        )

        # -------------------------------------------------
        # DELETE DOCUMENT
        # -------------------------------------------------

        cursor.execute(
            """
            DELETE FROM documents
            WHERE
                id = %s
                AND user_id = %s
            """,
            (
                document_id,
                user_id
            )
        )

        db.commit()

        # -------------------------------------------------
        # DELETE CLOUDINARY FILE
        # -------------------------------------------------

        if document.get(
            "cloudinary_public_id"
        ):

            delete_from_cloudinary(
                document[
                    "cloudinary_public_id"
                ],
                "raw"
            )

            delete_from_cloudinary(
                document[
                    "cloudinary_public_id"
                ],
                "image"
            )

        # -------------------------------------------------
        # DELETE LOCAL FILE
        # -------------------------------------------------

        filename = document[
            "filename"
        ]

        file_path = os.path.join(
            UPLOAD_FOLDER,
            filename
        )

        if os.path.exists(
            file_path
        ):

            try:

                os.remove(
                    file_path
                )

            except Exception:

                pass

        return jsonify({

            "message":
                "Document deleted successfully."

        }), 200

    except Exception as e:

        if db:

            try:

                db.rollback()

            except Exception:

                pass

        print(
            "DELETE ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "Unable to delete document.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            cursor.close()

        if db:

            db.close()


# =========================================================
# VIEW ORIGINAL DOCUMENT
# =========================================================

@app.route(
    "/api/documents/<int:document_id>/view",
    methods=["GET"]
)
@jwt_required()
def view_document(
    document_id
):

    db = None
    cursor = None
    temp_path = None

    try:

        user_id = get_logged_in_user_id()

        db = get_db()

        cursor = db.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                filename,
                cloudinary_url,
                cloudinary_public_id
            FROM documents
            WHERE
                id = %s
                AND user_id = %s
            """,
            (
                document_id,
                user_id
            )
        )

        document = cursor.fetchone()

        if not document:

            return jsonify({

                "message":
                    "Document not found."

            }), 404

        filename = document[
            "filename"
        ]

        # -------------------------------------------------
        # LOCAL FILE
        # -------------------------------------------------

        local_path = os.path.join(
            UPLOAD_FOLDER,
            filename
        )

        if os.path.exists(
            local_path
        ):

            if filename.lower().endswith(
                ".pdf"
            ):

                return send_file(
                    local_path,
                    mimetype="application/pdf",
                    as_attachment=False,
                    download_name=filename
                )

            if filename.lower().endswith(
                (".png", ".jpg", ".jpeg")
            ):

                return send_file(
                    local_path,
                    mimetype=(
                        "image/png"
                        if filename.lower().endswith(".png")
                        else "image/jpeg"
                    ),
                    as_attachment=False,
                    download_name=filename
                )

            return send_file(
                local_path,
                as_attachment=False,
                download_name=filename
            )

        # -------------------------------------------------
        # CLOUDINARY
        # -------------------------------------------------

        cloudinary_public_id = document.get(
            "cloudinary_public_id"
        )

        if not cloudinary_public_id:

            return jsonify({

                "message":
                    "Original document is not available."

            }), 404

        print(
            "Downloading original document from Cloudinary..."
        )

        resource_type = "raw"

        if filename.lower().endswith(
            (".png", ".jpg", ".jpeg")
        ):

            resource_type = "image"

        temp_path = (
            download_from_cloudinary(
                cloudinary_public_id,
                filename,
                resource_type
            )
        )

        # -------------------------------------------------
        # SEND FILE TO BROWSER
        # -------------------------------------------------

        if filename.lower().endswith(
            ".pdf"
        ):

            response = send_file(
                temp_path,
                mimetype="application/pdf",
                as_attachment=False,
                download_name=filename
            )

        elif filename.lower().endswith(
            ".png"
        ):

            response = send_file(
                temp_path,
                mimetype="image/png",
                as_attachment=False,
                download_name=filename
            )

        elif filename.lower().endswith(
            (".jpg", ".jpeg")
        ):

            response = send_file(
                temp_path,
                mimetype="image/jpeg",
                as_attachment=False,
                download_name=filename
            )

        else:

            response = send_file(
                temp_path,
                as_attachment=False,
                download_name=filename
            )

        # -------------------------------------------------
        # CLEAN TEMP FILE
        # -------------------------------------------------

        @response.call_on_close
        def cleanup():

            try:

                if temp_path and os.path.exists(
                    temp_path
                ):

                    os.remove(
                        temp_path
                    )

            except Exception as e:

                print(
                    "TEMP FILE CLEANUP ERROR:",
                    str(e)
                )

        return response

    except Exception as e:

        print(
            "VIEW ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "Unable to open document.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            try:

                cursor.close()

            except Exception:

                pass

        if db:

            try:

                db.close()

            except Exception:

                pass


# =========================================================
# DOWNLOAD ORIGINAL DOCUMENT
# =========================================================

@app.route(
    "/api/documents/<int:document_id>/download",
    methods=["GET"]
)
@jwt_required()
def download_document(
    document_id
):

    db = None
    cursor = None
    temp_path = None

    try:

        user_id = get_logged_in_user_id()

        db = get_db()

        cursor = db.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                filename,
                cloudinary_url,
                cloudinary_public_id
            FROM documents
            WHERE
                id = %s
                AND user_id = %s
            """,
            (
                document_id,
                user_id
            )
        )

        document = cursor.fetchone()

        if not document:

            return jsonify({

                "message":
                    "Document not found."

            }), 404

        filename = document[
            "filename"
        ]

        # -------------------------------------------------
        # LOCAL FILE
        # -------------------------------------------------

        local_path = os.path.join(
            UPLOAD_FOLDER,
            filename
        )

        if os.path.exists(
            local_path
        ):

            return send_from_directory(
                UPLOAD_FOLDER,
                filename,
                as_attachment=True,
                download_name=filename
            )

        # -------------------------------------------------
        # CLOUDINARY
        # -------------------------------------------------

        cloudinary_public_id = document.get(
            "cloudinary_public_id"
        )

        if not cloudinary_public_id:

            return jsonify({

                "message":
                    "Original document file is not available."

            }), 404

        print(
            "Downloading file from Cloudinary..."
        )

        resource_type = "raw"

        if filename.lower().endswith(
            (".png", ".jpg", ".jpeg")
        ):

            resource_type = "image"

        temp_path = (
            download_from_cloudinary(
                cloudinary_public_id,
                filename,
                resource_type
            )
        )

        response = send_file(
            temp_path,
            as_attachment=True,
            download_name=filename
        )

        # -------------------------------------------------
        # CLEAN TEMP FILE
        # -------------------------------------------------

        @response.call_on_close
        def cleanup():

            try:

                if temp_path and os.path.exists(
                    temp_path
                ):

                    os.remove(
                        temp_path
                    )

            except Exception as e:

                print(
                    "TEMP FILE CLEANUP ERROR:",
                    str(e)
                )

        return response

    except Exception as e:

        print(
            "DOWNLOAD ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "Unable to download document.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            try:

                cursor.close()

            except Exception:

                pass

        if db:

            try:

                db.close()

            except Exception:

                pass


# =========================================================
# REPROCESS DOCUMENT
# =========================================================

@app.route(
    "/api/documents/<int:document_id>/reprocess",
    methods=["POST"]
)
@jwt_required()
def reprocess_document(
    document_id
):

    db = None
    cursor = None

    temp_path = None

    try:

        user_id = get_logged_in_user_id()

        db = get_db()

        cursor = db.cursor(
            dictionary=True
        )

        # -------------------------------------------------
        # GET DOCUMENT
        # -------------------------------------------------

        cursor.execute(
            """
            SELECT
                id,
                filename,
                cloudinary_url,
                cloudinary_public_id
            FROM documents
            WHERE
                id = %s
                AND user_id = %s
            """,
            (
                document_id,
                user_id
            )
        )

        document = cursor.fetchone()

        if not document:

            return jsonify({

                "message":
                    "Document not found."

            }), 404

        filename = document[
            "filename"
        ]

        # -------------------------------------------------
        # FIND FILE
        # -------------------------------------------------

        local_path = os.path.join(
            UPLOAD_FOLDER,
            filename
        )

        if os.path.exists(
            local_path
        ):

            file_path = local_path

        else:

            cloudinary_public_id = document.get(
                "cloudinary_public_id"
            )

            if not cloudinary_public_id:

                return jsonify({

                    "message":
                        "Original document is not available."

                }), 404

            print(
                "Downloading original document from Cloudinary..."
            )

            resource_type = "raw"

            if filename.lower().endswith(
                (".png", ".jpg", ".jpeg")
            ):

                resource_type = "image"

            temp_path = (
                download_from_cloudinary(
                    cloudinary_public_id,
                    filename,
                    resource_type
                )
            )

            file_path = temp_path

        # -------------------------------------------------
        # OCR
        # -------------------------------------------------

        extracted_text = perform_ocr(
            file_path
        )

        # -------------------------------------------------
        # EXTRACTION
        # -------------------------------------------------

        structured_data = (
            extract_invoice_data(
                extracted_text
            )
        )

        print(
            "\n========== REPROCESSED DATA =========="
        )

        print(
            structured_data
        )

        print(
            "======================================\n"
        )

        # -------------------------------------------------
        # UPDATE DOCUMENT
        # -------------------------------------------------

        cursor.execute(
            """
            UPDATE documents
            SET
                invoice_number = %s,
                invoice_date = %s,
                seller_name = %s,
                customer_name = %s,
                subtotal = %s,
                tax = %s,
                grand_total = %s
            WHERE
                id = %s
                AND user_id = %s
            """,
            (

                structured_data.get(
                    "invoice_number"
                ),

                structured_data.get(
                    "date"
                ),

                structured_data.get(
                    "seller_name"
                ),

                structured_data.get(
                    "customer_name"
                ),

                structured_data.get(
                    "subtotal"
                ),

                structured_data.get(
                    "tax"
                ),

                structured_data.get(
                    "grand_total"
                ),

                document_id,

                user_id

            )
        )

        # -------------------------------------------------
        # DELETE OLD ITEMS
        # -------------------------------------------------

        cursor.execute(
            """
            DELETE FROM document_items
            WHERE document_id = %s
            """,
            (document_id,)
        )

        # -------------------------------------------------
        # INSERT NEW ITEMS
        # -------------------------------------------------

        items = structured_data.get(
            "items",
            []
        )

        for item in items:

            cursor.execute(
                """
                INSERT INTO document_items
                (
                    document_id,
                    item_name,
                    quantity,
                    unit_price,
                    total
                )
                VALUES
                (
                    %s,
                    %s,
                    %s,
                    %s,
                    %s
                )
                """,
                (

                    document_id,

                    item.get(
                        "item"
                    ),

                    item.get(
                        "quantity"
                    ),

                    item.get(
                        "unit_price"
                    ),

                    item.get(
                        "total"
                    )

                )
            )

        db.commit()

        return jsonify({

            "message":
                "Document reprocessed successfully.",

            "data":
                structured_data

        }), 200

    except Exception as e:

        if db:

            try:

                db.rollback()

            except Exception:

                pass

        print(
            "REPROCESS ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "Unable to reprocess document.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            try:

                cursor.close()

            except Exception:

                pass

        if db:

            try:

                db.close()

            except Exception:

                pass

        # -------------------------------------------------
        # DELETE TEMPORARY FILE
        # -------------------------------------------------

        if temp_path and os.path.exists(
            temp_path
        ):

            try:

                os.remove(
                    temp_path
                )

            except Exception:

                pass


# =========================================================
# CSV EXPORT
# =========================================================

@app.route(
    "/api/documents/<int:document_id>/export/csv",
    methods=["GET"]
)
@jwt_required()
def export_document_csv(
    document_id
):

    db = None
    cursor = None

    try:

        user_id = get_logged_in_user_id()

        db = get_db()

        cursor = db.cursor(
            dictionary=True
        )

        # -------------------------------------------------
        # GET DOCUMENT
        # -------------------------------------------------

        cursor.execute(
            """
            SELECT
                id,
                filename,
                invoice_number,
                invoice_date,
                seller_name,
                customer_name,
                subtotal,
                tax,
                grand_total
            FROM documents
            WHERE
                id = %s
                AND user_id = %s
            """,
            (
                document_id,
                user_id
            )
        )

        document = cursor.fetchone()

        if not document:

            return jsonify({

                "message":
                    "Document not found."

            }), 404

        # -------------------------------------------------
        # GET ITEMS
        # -------------------------------------------------

        cursor.execute(
            """
            SELECT
                item_name,
                quantity,
                unit_price,
                total
            FROM document_items
            WHERE document_id = %s
            """,
            (document_id,)
        )

        items = cursor.fetchall()

        # -------------------------------------------------
        # CREATE CSV
        # -------------------------------------------------

        output = io.StringIO()

        writer = csv.writer(
            output
        )

        writer.writerow([
            "DocuStruct AI - Document Export"
        ])

        writer.writerow([])

        writer.writerow([
            "Filename",
            document["filename"]
        ])

        writer.writerow([
            "Invoice Number",
            document["invoice_number"]
        ])

        writer.writerow([
            "Invoice Date",
            document["invoice_date"]
        ])

        writer.writerow([
            "Seller",
            document["seller_name"]
        ])

        writer.writerow([
            "Customer",
            document["customer_name"]
        ])

        writer.writerow([
            "Subtotal",
            document["subtotal"]
        ])

        writer.writerow([
            "Tax",
            document["tax"]
        ])

        writer.writerow([
            "Grand Total",
            document["grand_total"]
        ])

        writer.writerow([])

        writer.writerow([
            "Item",
            "Quantity",
            "Unit Price",
            "Total"
        ])

        for item in items:

            writer.writerow([

                item["item_name"],

                item["quantity"],

                item["unit_price"],

                item["total"]

            ])

        csv_data = (
            output
            .getvalue()
            .encode("utf-8-sig")
        )

        return send_file(

            io.BytesIO(
                csv_data
            ),

            mimetype="text/csv",

            as_attachment=True,

            download_name=(
                f"document_{document_id}.csv"
            )

        )

    except Exception as e:

        print(
            "CSV EXPORT ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "CSV export failed.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            cursor.close()

        if db:

            db.close()


# =========================================================
# EXCEL EXPORT
# =========================================================

@app.route(
    "/api/documents/<int:document_id>/export/excel",
    methods=["GET"]
)
@jwt_required()
def export_document_excel(
    document_id
):

    db = None
    cursor = None

    try:

        user_id = get_logged_in_user_id()

        db = get_db()

        cursor = db.cursor(
            dictionary=True
        )

        # -------------------------------------------------
        # GET DOCUMENT
        # -------------------------------------------------

        cursor.execute(
            """
            SELECT
                id,
                filename,
                invoice_number,
                invoice_date,
                seller_name,
                customer_name,
                subtotal,
                tax,
                grand_total
            FROM documents
            WHERE
                id = %s
                AND user_id = %s
            """,
            (
                document_id,
                user_id
            )
        )

        document = cursor.fetchone()

        if not document:

            return jsonify({

                "message":
                    "Document not found."

            }), 404

        # -------------------------------------------------
        # GET ITEMS
        # -------------------------------------------------

        cursor.execute(
            """
            SELECT
                item_name,
                quantity,
                unit_price,
                total
            FROM document_items
            WHERE document_id = %s
            """,
            (document_id,)
        )

        items = cursor.fetchall()

        # -------------------------------------------------
        # CREATE WORKBOOK
        # -------------------------------------------------

        workbook = Workbook()

        worksheet = workbook.active

        worksheet.title = "Invoice"

        worksheet["A1"] = (
            "DocuStruct AI - Document Export"
        )

        worksheet["A3"] = "Filename"

        worksheet["B3"] = (
            document["filename"]
        )

        worksheet["A4"] = "Invoice Number"

        worksheet["B4"] = (
            document["invoice_number"]
        )

        worksheet["A5"] = "Invoice Date"

        worksheet["B5"] = (
            document["invoice_date"]
        )

        worksheet["A6"] = "Seller"

        worksheet["B6"] = (
            document["seller_name"]
        )

        worksheet["A7"] = "Customer"

        worksheet["B7"] = (
            document["customer_name"]
        )

        worksheet["A8"] = "Subtotal"

        worksheet["B8"] = (
            document["subtotal"]
        )

        worksheet["A9"] = "Tax"

        worksheet["B9"] = (
            document["tax"]
        )

        worksheet["A10"] = "Grand Total"

        worksheet["B10"] = (
            document["grand_total"]
        )

        worksheet["A12"] = "Items"

        worksheet["A13"] = "Item"

        worksheet["B13"] = "Quantity"

        worksheet["C13"] = "Unit Price"

        worksheet["D13"] = "Total"

        row = 14

        for item in items:

            worksheet.cell(
                row=row,
                column=1,
                value=item["item_name"]
            )

            worksheet.cell(
                row=row,
                column=2,
                value=item["quantity"]
            )

            worksheet.cell(
                row=row,
                column=3,
                value=item["unit_price"]
            )

            worksheet.cell(
                row=row,
                column=4,
                value=item["total"]
            )

            row += 1

        worksheet.column_dimensions[
            "A"
        ].width = 30

        worksheet.column_dimensions[
            "B"
        ].width = 20

        worksheet.column_dimensions[
            "C"
        ].width = 20

        worksheet.column_dimensions[
            "D"
        ].width = 20

        # -------------------------------------------------
        # SEND EXCEL
        # -------------------------------------------------

        excel_file = io.BytesIO()

        workbook.save(
            excel_file
        )

        excel_file.seek(0)

        return send_file(

            excel_file,

            mimetype=(
                "application/vnd.openxmlformats-"
                "officedocument.spreadsheetml.sheet"
            ),

            as_attachment=True,

            download_name=(
                f"document_{document_id}.xlsx"
            )

        )

    except Exception as e:

        print(
            "EXCEL EXPORT ERROR:",
            str(e)
        )

        return jsonify({

            "message":
                "Excel export failed.",

            "error":
                str(e)

        }), 500

    finally:

        if cursor:

            cursor.close()

        if db:

            db.close()


# =========================================================
# RUN SERVER
# =========================================================

if __name__ == "__main__":

    app.run(
        debug=True,
        host="127.0.0.1",
        port=5000
    )