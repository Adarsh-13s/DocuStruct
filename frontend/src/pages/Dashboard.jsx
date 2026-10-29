import { useEffect, useState } from "react";
import axios from "axios";

function Dashboard() {
  const [selectedFile, setSelectedFile] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [result, setResult] = useState(null);

  const [documents, setDocuments] = useState([]);
  const [showDocuments, setShowDocuments] = useState(false);

  const [stats, setStats] = useState({
    total_documents: 0,
    total_invoice_value: 0,
    uploaded_today: 0,
    uploaded_this_month: 0,
  });

  const [loadingStats, setLoadingStats] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [searching, setSearching] = useState(false);

  const [processingDocumentId, setProcessingDocumentId] =
    useState(null);

  const [uploading, setUploading] = useState(false);

  const [dragActive, setDragActive] = useState(false);

  // =========================================
  // API URL
  // =========================================

  const API_URL = "http://127.0.0.1:5000";

  // =========================================
  // GET JWT TOKEN
  // =========================================

  const getAuthHeaders = () => {
    const token = localStorage.getItem("access_token");

    return {
      ...(token && {
        Authorization: `Bearer ${token}`,
      }),
    };
  };

  // =========================================
  // FORMAT MONEY
  // =========================================

  const formatMoney = (value) => {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return "0";
    }

    return Number(value).toLocaleString("en-IN");
  };

  // =========================================
  // FORMAT DATE
  // =========================================

  const formatDate = (value) => {
    if (!value) {
      return "Unknown";
    }

    try {
      return new Date(value).toLocaleDateString(
        "en-IN",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }
      );
    } catch {
      return value;
    }
  };

  // =========================================
  // CALCULATE DASHBOARD STATISTICS
  // =========================================

  const calculateStats = (docs) => {
    const now = new Date();

    const today = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    const monthStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    let totalValue = 0;
    let uploadedToday = 0;
    let uploadedThisMonth = 0;

    docs.forEach((doc) => {
      totalValue += Number(doc.grand_total || 0);

      if (doc.uploaded_at) {
        const uploadedDate = new Date(
          doc.uploaded_at
        );

        if (uploadedDate >= today) {
          uploadedToday++;
        }

        if (uploadedDate >= monthStart) {
          uploadedThisMonth++;
        }
      }
    });

    setStats({
      total_documents: docs.length,
      total_invoice_value: totalValue,
      uploaded_today: uploadedToday,
      uploaded_this_month: uploadedThisMonth,
    });
  };

  // =========================================
  // LOAD DASHBOARD STATISTICS
  // =========================================

  const loadStats = async () => {
    try {
      setLoadingStats(true);

      const response = await axios.get(
        `${API_URL}/api/documents`,
        {
          headers: getAuthHeaders(),
        }
      );

      const docs =
        response.data.documents || [];

      calculateStats(docs);
    } catch (err) {
      console.error(
        "STATS ERROR:",
        err
      );
    } finally {
      setLoadingStats(false);
    }
  };

  // =========================================
  // LOAD STATS ON PAGE LOAD
  // =========================================

  useEffect(() => {
    loadStats();
  }, []);

  // =========================================
  // VALIDATE FILE
  // =========================================

  const validateFile = (file) => {
    if (!file) {
      return false;
    }

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
    ];

    const allowedExtensions = [
      ".pdf",
      ".png",
      ".jpg",
      ".jpeg",
    ];

    const fileName =
      file.name.toLowerCase();

    const validExtension =
      allowedExtensions.some((extension) =>
        fileName.endsWith(extension)
      );

    const validType =
      allowedTypes.includes(file.type) ||
      validExtension;

    if (!validType) {
      setError(
        "Invalid file type. Please upload PDF, PNG, JPG or JPEG."
      );

      setMessage("");

      return false;
    }

    return true;
  };

  // =========================================
  // SELECT FILE
  // =========================================

  const handleFileChange = (e) => {
    const file = e.target.files[0];

    if (!file) {
      return;
    }

    if (!validateFile(file)) {
      return;
    }

    setSelectedFile(file);
    setMessage("");
    setError("");
    setResult(null);
  };

  // =========================================
  // DRAG ENTER
  // =========================================

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();

    setDragActive(true);
  };

  // =========================================
  // DRAG LEAVE
  // =========================================

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();

    setDragActive(false);
  };

  // =========================================
  // DRAG OVER
  // =========================================

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();

    setDragActive(true);
  };

  // =========================================
  // DROP FILE
  // =========================================

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();

    setDragActive(false);

    const file =
      e.dataTransfer.files[0];

    if (!file) {
      return;
    }

    if (!validateFile(file)) {
      return;
    }

    setSelectedFile(file);
    setMessage("");
    setError("");
    setResult(null);
  };

  // =========================================
  // UPLOAD + OCR
  // =========================================

  const handleUpload = async () => {
    if (!selectedFile) {
      setError(
        "Please select a document first."
      );

      return;
    }

    const formData = new FormData();

    formData.append(
      "file",
      selectedFile
    );

    try {
      setUploading(true);

      setMessage(
        "Processing document..."
      );

      setError("");
      setResult(null);

      const response = await axios.post(
        `${API_URL}/api/ocr`,
        formData,
        {
          headers: {
            "Content-Type":
              "multipart/form-data",

            ...getAuthHeaders(),
          },
        }
      );

      console.log(
        "OCR RESULT:",
        response.data
      );

      setMessage(
        "Document processed successfully!"
      );

      setError("");

      setResult(
        response.data.data
      );

      setSelectedFile(null);

      await loadStats();

      if (showDocuments) {
        await handleViewDocuments(false);
      }
    } catch (err) {
      console.error(
        "OCR ERROR:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to process the document."
      );

      setMessage("");
    } finally {
      setUploading(false);
    }
  };

  // =========================================
  // VIEW DOCUMENTS
  // =========================================

  const handleViewDocuments = async (
    scrollToDocuments = true
  ) => {
    try {
      setError("");
      setMessage("");

      const response =
        await axios.get(
          `${API_URL}/api/documents`,
          {
            headers: getAuthHeaders(),
          }
        );

      console.log(
        "DOCUMENTS RESPONSE:",
        response.data
      );

      const savedDocuments =
        response.data.documents || [];

      setDocuments(
        savedDocuments
      );

      calculateStats(
        savedDocuments
      );

      setShowDocuments(true);

      if (scrollToDocuments) {
        setTimeout(() => {
          document
            .getElementById(
              "my-documents"
            )
            ?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
        }, 100);
      }
    } catch (err) {
      console.error(
        "DOCUMENT ERROR:",
        err
      );

      setShowDocuments(false);

      setError(
        err.response?.data?.message ||
          "Unable to load your documents."
      );
    }
  };

  // =========================================
  // SEARCH DOCUMENTS
  // =========================================

  const handleSearch = async () => {
    try {
      setSearching(true);

      setError("");
      setMessage("");

      const response =
        await axios.get(
          `${API_URL}/api/documents/search`,
          {
            params: {
              q: searchTerm,
            },

            headers: getAuthHeaders(),
          }
        );

      console.log(
        "SEARCH RESPONSE:",
        response.data
      );

      const searchResults =
        response.data.documents || [];

      setDocuments(
        searchResults
      );

      setShowDocuments(true);
    } catch (err) {
      console.error(
        "SEARCH ERROR:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to search documents."
      );
    } finally {
      setSearching(false);
    }
  };

  // =========================================
  // CLEAR SEARCH
  // =========================================

  const handleClearSearch = async () => {
    setSearchTerm("");

    await handleViewDocuments(
      false
    );
  };

  // =========================================
  // VIEW ORIGINAL DOCUMENT
  // =========================================

  const handleViewDocument = async (
    documentId
  ) => {
    let newWindow = null;
    let objectUrl = null;

    try {
      setMessage(
        "Opening document..."
      );

      setError("");

      console.log(
        "Opening document:",
        documentId
      );

      newWindow = window.open(
        "",
        "_blank"
      );

      if (!newWindow) {
        throw new Error(
          "Popup blocked. Please allow popups for this website."
        );
      }

      newWindow.document.write(`
        <html>
          <head>
            <title>Opening Document...</title>
          </head>

          <body style="
            background:#020617;
            color:white;
            display:flex;
            align-items:center;
            justify-content:center;
            height:100vh;
            font-family:Arial,sans-serif;
          ">
            <h2>Opening document...</h2>
          </body>
        </html>
      `);

      const response =
        await axios.get(
          `${API_URL}/api/documents/${documentId}/view`,
          {
            headers: getAuthHeaders(),

            responseType: "blob",
          }
        );

      console.log(
        "VIEW RESPONSE:",
        response
      );

      objectUrl =
        window.URL.createObjectURL(
          response.data
        );

      console.log(
        "DOCUMENT OBJECT URL:",
        objectUrl
      );

      newWindow.location.href =
        objectUrl;

      setMessage(
        "Document opened successfully."
      );

      setTimeout(() => {
        if (objectUrl) {
          window.URL.revokeObjectURL(
            objectUrl
          );
        }
      }, 60000);
    } catch (err) {
      console.error(
        "VIEW ERROR:",
        err
      );

      if (
        newWindow &&
        !newWindow.closed
      ) {
        newWindow.close();
      }

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to open document."
      );

      setMessage("");
    }
  };

  // =========================================
  // DOWNLOAD ORIGINAL DOCUMENT
  // =========================================

  const handleDocumentDownload = async (
    documentId,
    filename
  ) => {
    try {
      setMessage(
        "Preparing document download..."
      );

      setError("");

      const response =
        await axios.get(
          `${API_URL}/api/documents/${documentId}/download`,
          {
            headers: getAuthHeaders(),

            responseType: "blob",
          }
        );

      const blob =
        new Blob([
          response.data,
        ]);

      const url =
        window.URL.createObjectURL(
          blob
        );

      const link =
        document.createElement("a");

      link.href = url;

      link.setAttribute(
        "download",
        filename ||
          `document_${documentId}`
      );

      document.body.appendChild(
        link
      );

      link.click();

      link.remove();

      window.URL.revokeObjectURL(
        url
      );

      setMessage(
        "Document downloaded successfully!"
      );
    } catch (err) {
      console.error(
        "DOCUMENT DOWNLOAD ERROR:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to download document."
      );

      setMessage("");
    }
  };

  // =========================================
  // DOWNLOAD EXCEL
  // =========================================

  const handleExcelDownload = async (
    documentId
  ) => {
    try {
      setMessage(
        "Preparing Excel file..."
      );

      setError("");

      const response =
        await axios.get(
          `${API_URL}/api/documents/${documentId}/export/excel`,
          {
            responseType: "blob",

            headers: getAuthHeaders(),
          }
        );

      const url =
        window.URL.createObjectURL(
          new Blob([
            response.data,
          ])
        );

      const link =
        document.createElement("a");

      link.href = url;

      link.setAttribute(
        "download",
        `document_${documentId}.xlsx`
      );

      document.body.appendChild(
        link
      );

      link.click();

      link.remove();

      window.URL.revokeObjectURL(
        url
      );

      setMessage(
        "Excel file downloaded successfully!"
      );
    } catch (err) {
      console.error(
        "EXCEL DOWNLOAD ERROR:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to download Excel file."
      );

      setMessage("");
    }
  };

  // =========================================
  // DOWNLOAD CSV
  // =========================================

  const handleCSVDownload = async (
    documentId
  ) => {
    try {
      setMessage(
        "Preparing CSV file..."
      );

      setError("");

      const response =
        await axios.get(
          `${API_URL}/api/documents/${documentId}/export/csv`,
          {
            responseType: "blob",

            headers: getAuthHeaders(),
          }
        );

      const url =
        window.URL.createObjectURL(
          new Blob([
            response.data,
          ])
        );

      const link =
        document.createElement("a");

      link.href = url;

      link.setAttribute(
        "download",
        `document_${documentId}.csv`
      );

      document.body.appendChild(
        link
      );

      link.click();

      link.remove();

      window.URL.revokeObjectURL(
        url
      );

      setMessage(
        "CSV file downloaded successfully!"
      );
    } catch (err) {
      console.error(
        "CSV DOWNLOAD ERROR:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to download CSV file."
      );

      setMessage("");
    }
  };

  // =========================================
  // REPROCESS DOCUMENT
  // =========================================

  const handleReprocess = async (
    documentId
  ) => {
    try {
      setProcessingDocumentId(
        documentId
      );

      setMessage(
        "Reprocessing document..."
      );

      setError("");

      const response =
        await axios.post(
          `${API_URL}/api/documents/${documentId}/reprocess`,
          {},
          {
            headers:
              getAuthHeaders(),
          }
        );

      console.log(
        "REPROCESS RESPONSE:",
        response.data
      );

      setMessage(
        "Document reprocessed successfully!"
      );

      setResult(
        response.data.data
      );

      await handleViewDocuments(
        false
      );

      await loadStats();

      setTimeout(() => {
        document
          .getElementById(
            "results"
          )
          ?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
      }, 100);
    } catch (err) {
      console.error(
        "REPROCESS ERROR:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to reprocess document."
      );

      setMessage("");
    } finally {
      setProcessingDocumentId(
        null
      );
    }
  };

  // =========================================
  // DELETE DOCUMENT
  // =========================================

  const handleDeleteDocument = async (
    documentId
  ) => {
    const confirmed =
      window.confirm(
        "Are you sure you want to delete this document? This action cannot be undone."
      );

    if (!confirmed) {
      return;
    }

    try {
      setMessage(
        "Deleting document..."
      );

      setError("");

      await axios.delete(
        `${API_URL}/api/documents/${documentId}`,
        {
          headers:
            getAuthHeaders(),
        }
      );

      setDocuments(
        (currentDocuments) =>
          currentDocuments.filter(
            (doc) =>
              doc.id !==
              documentId
          )
      );

      await loadStats();

      setMessage(
        "Document deleted successfully!"
      );
    } catch (err) {
      console.error(
        "DELETE ERROR:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to delete document."
      );

      setMessage("");
    }
  };

  // =========================================
  // LOGOUT
  // =========================================

  const handleLogout = () => {
    localStorage.removeItem(
      "user"
    );

    localStorage.removeItem(
      "access_token"
    );

    window.location.href =
      "/login";
  };

  // =========================================
  // RENDER
  // =========================================

  return (
    <div className="min-h-screen bg-slate-950 text-white">

      {/* ===================================== */}
      {/* HEADER */}
      {/* ===================================== */}

      <header className="border-b border-white/10 bg-white/5">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <div className="flex items-center gap-3">

            <img
              src="/Logo.png"
              alt="DocuStruct AI"
              className="h-10 w-auto object-contain"
            />

            <span className="text-lg font-semibold">
              DocuStruct AI
            </span>

          </div>

          <button
            onClick={handleLogout}
            className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            Logout
          </button>

        </div>

      </header>

      {/* ===================================== */}
      {/* MAIN */}
      {/* ===================================== */}

      <main className="mx-auto max-w-7xl px-6 py-10">

        {/* WELCOME */}

        <div className="mb-10">

          <h1 className="text-3xl font-bold">
            Welcome to DocuStruct AI 👋
          </h1>

          <p className="mt-2 text-slate-400">
            Extract structured data from
            your documents using AI.
          </p>

        </div>

        {/* ================================= */}
        {/* STATUS */}
        {/* ================================= */}

        {error && (
          <div className="mb-6 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-red-400">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-6 rounded-lg border border-green-500/20 bg-green-500/10 p-4 text-green-400">
            {message}
          </div>
        )}

        {/* ================================= */}
        {/* STATISTICS */}
        {/* ================================= */}

        <section className="mb-10">

          <div className="mb-5">

            <h2 className="text-2xl font-bold">
              Dashboard Overview
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Overview of your processed
              documents and invoice data.
            </p>

          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            {/* TOTAL DOCUMENTS */}

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-sm text-slate-500">
                    Total Documents
                  </p>

                  <p className="mt-2 text-3xl font-bold">
                    {loadingStats
                      ? "..."
                      : stats.total_documents}
                  </p>

                </div>

                <div className="text-3xl">
                  📚
                </div>

              </div>

            </div>

            {/* TOTAL VALUE */}

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-sm text-slate-500">
                    Total Invoice Value
                  </p>

                  <p className="mt-2 text-2xl font-bold text-blue-400">
                    ₹
                    {loadingStats
                      ? "..."
                      : formatMoney(
                          stats.total_invoice_value
                        )}
                  </p>

                </div>

                <div className="text-3xl">
                  💰
                </div>

              </div>

            </div>

            {/* TODAY */}

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-sm text-slate-500">
                    Uploaded Today
                  </p>

                  <p className="mt-2 text-3xl font-bold">
                    {loadingStats
                      ? "..."
                      : stats.uploaded_today}
                  </p>

                </div>

                <div className="text-3xl">
                  📤
                </div>

              </div>

            </div>

            {/* MONTH */}

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-sm text-slate-500">
                    This Month
                  </p>

                  <p className="mt-2 text-3xl font-bold">
                    {loadingStats
                      ? "..."
                      : stats.uploaded_this_month}
                  </p>

                </div>

                <div className="text-3xl">
                  📅
                </div>

              </div>

            </div>

          </div>

        </section>

        {/* ================================= */}
        {/* DASHBOARD CARDS */}
        {/* ================================= */}

        <div className="grid gap-6 md:grid-cols-3">

          {/* ================================= */}
          {/* UPLOAD */}
          {/* ================================= */}

          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">

            <div className="mb-4 text-3xl">
              📄
            </div>

            <h2 className="text-xl font-semibold">
              Upload Document
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Upload an invoice, PDF, or
              document for extraction.
            </p>

            {/* DRAG & DROP */}

            <div className="mt-6">

              <label
                onDragEnter={
                  handleDragEnter
                }
                onDragOver={
                  handleDragOver
                }
                onDragLeave={
                  handleDragLeave
                }
                onDrop={
                  handleDrop
                }
                className={`block cursor-pointer rounded-lg border border-dashed p-6 text-center transition ${
                  dragActive
                    ? "border-blue-500 bg-blue-500/10"
                    : "border-slate-600 bg-slate-900 hover:border-blue-500"
                }`}
              >

                <span className="text-3xl">
                  📁
                </span>

                <p className="mt-2 text-sm text-slate-300">
                  {dragActive
                    ? "Drop your document here"
                    : "Drag & drop or click to choose"}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  PDF, PNG, JPG or JPEG
                </p>

                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={
                    handleFileChange
                  }
                  className="hidden"
                />

              </label>

              {selectedFile && (
                <div className="mt-3 rounded-lg bg-slate-900 p-3">

                  <p className="break-all text-sm text-slate-300">
                    📄{" "}
                    {selectedFile.name}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {(
                      selectedFile.size /
                      1024 /
                      1024
                    ).toFixed(2)}{" "}
                    MB
                  </p>

                </div>
              )}

              <button
                onClick={
                  handleUpload
                }
                disabled={
                  !selectedFile ||
                  uploading
                }
                className="mt-4 w-full rounded-lg bg-blue-600 py-3 font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading
                  ? "⏳ Processing..."
                  : "Upload & Extract"}
              </button>

            </div>

          </div>

          {/* ================================= */}
          {/* DOCUMENTS */}
          {/* ================================= */}

          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">

            <div className="mb-4 text-3xl">
              📁
            </div>

            <h2 className="text-xl font-semibold">
              My Documents
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              View and manage your
              previously processed
              documents.
            </p>

            <button
              onClick={() =>
                handleViewDocuments(
                  true
                )
              }
              className="mt-6 w-full rounded-lg border border-white/10 py-3 font-semibold transition hover:bg-white/10"
            >
              View Documents
            </button>

          </div>

          {/* ================================= */}
          {/* RESULTS */}
          {/* ================================= */}

          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">

            <div className="mb-4 text-3xl">
              📊
            </div>

            <h2 className="text-xl font-semibold">
              Extracted Data
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              View structured tables
              extracted from your
              documents.
            </p>

            <button
              onClick={() => {
                document
                  .getElementById(
                    "results"
                  )
                  ?.scrollIntoView({
                    behavior: "smooth",
                  });
              }}
              className="mt-6 w-full rounded-lg border border-white/10 py-3 font-semibold transition hover:bg-white/10"
            >
              View Results
            </button>

          </div>

        </div>

        {/* ================================= */}
        {/* MY DOCUMENTS */}
        {/* ================================= */}

        {showDocuments && (
          <section
            id="my-documents"
            className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-6"
          >

            {/* HEADER */}

            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

              <div>

                <h2 className="text-2xl font-bold">
                  My Documents
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Search and manage your
                  processed documents.
                </p>

              </div>

              <button
                onClick={() =>
                  setShowDocuments(
                    false
                  )
                }
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10"
              >
                Close
              </button>

            </div>

            {/* SEARCH */}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">

              <input
                type="text"
                value={searchTerm}
                onChange={(e) =>
                  setSearchTerm(
                    e.target.value
                  )
                }
                onKeyDown={(e) => {
                  if (
                    e.key ===
                    "Enter"
                  ) {
                    handleSearch();
                  }
                }}
                placeholder="Search by filename, invoice number, seller, customer..."
                className="flex-1 rounded-lg border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
              />

              <button
                onClick={
                  handleSearch
                }
                disabled={
                  searching
                }
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {searching
                  ? "Searching..."
                  : "🔍 Search"}
              </button>

              {searchTerm && (
                <button
                  onClick={
                    handleClearSearch
                  }
                  className="rounded-lg border border-white/10 px-5 py-3 font-semibold text-slate-300 transition hover:bg-white/10"
                >
                  Clear
                </button>
              )}

            </div>

            {/* COUNT */}

            <div className="mt-5">

              <p className="text-sm text-slate-500">
                {documents.length}{" "}
                {documents.length ===
                1
                  ? "document"
                  : "documents"}{" "}
                found
              </p>

            </div>

            {/* LIST */}

            <div className="mt-6 space-y-4">

              {documents.length >
              0 ? (

                documents.map(
                  (doc) => (

                    <div
                      key={
                        doc.id
                      }
                      className="rounded-xl border border-white/10 bg-slate-900 p-5 transition hover:border-white/20"
                    >

                      {/* INFORMATION */}

                      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">

                        <div className="min-w-0">

                          <h3 className="break-all font-semibold text-white">
                            📄{" "}
                            {
                              doc.filename
                            }
                          </h3>

                          <div className="mt-3 space-y-1">

                            <p className="text-sm text-slate-400">
                              <span className="text-slate-500">
                                Invoice:
                              </span>{" "}
                              {doc.invoice_number ||
                                "Not detected"}
                            </p>

                            <p className="text-sm text-slate-400">
                              <span className="text-slate-500">
                                Date:
                              </span>{" "}
                              {doc.invoice_date ||
                                "Not detected"}
                            </p>

                            <p className="text-sm text-slate-400">
                              <span className="text-slate-500">
                                Seller:
                              </span>{" "}
                              {doc.seller_name ||
                                "Not detected"}
                            </p>

                            <p className="text-sm text-slate-400">
                              <span className="text-slate-500">
                                Customer:
                              </span>{" "}
                              {doc.customer_name ||
                                "Not detected"}
                            </p>

                            <p className="text-sm text-slate-400">
                              <span className="text-slate-500">
                                Uploaded:
                              </span>{" "}
                              {formatDate(
                                doc.uploaded_at
                              )}
                            </p>

                          </div>

                        </div>

                        {/* GRAND TOTAL */}

                        <div className="text-left lg:text-right">

                          <p className="text-sm text-slate-500">
                            Grand Total
                          </p>

                          <p className="text-xl font-bold text-blue-400">
                            ₹
                            {formatMoney(
                              doc.grand_total
                            )}
                          </p>

                        </div>

                      </div>

                      {/* FINANCIAL INFORMATION */}

                      <div className="mt-5 grid gap-3 md:grid-cols-3">

                        <div className="rounded-lg bg-slate-950 p-3">

                          <p className="text-xs text-slate-500">
                            Subtotal
                          </p>

                          <p className="mt-1 font-semibold">
                            ₹
                            {formatMoney(
                              doc.subtotal
                            )}
                          </p>

                        </div>

                        <div className="rounded-lg bg-slate-950 p-3">

                          <p className="text-xs text-slate-500">
                            Tax
                          </p>

                          <p className="mt-1 font-semibold">
                            ₹
                            {formatMoney(
                              doc.tax
                            )}
                          </p>

                        </div>

                        <div className="rounded-lg bg-slate-950 p-3">

                          <p className="text-xs text-slate-500">
                            Grand Total
                          </p>

                          <p className="mt-1 font-semibold text-blue-400">
                            ₹
                            {formatMoney(
                              doc.grand_total
                            )}
                          </p>

                        </div>

                      </div>

                      {/* ACTION BUTTONS */}

                      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">

                        {/* VIEW */}

                        <button
                          onClick={() =>
                            handleViewDocument(
                              doc.id
                            )
                          }
                          className="rounded-lg border border-white/10 bg-slate-800 px-3 py-3 text-sm font-semibold transition hover:bg-slate-700"
                        >
                          👁️ View
                        </button>

                        {/* DOWNLOAD */}

                        <button
                          onClick={() =>
                            handleDocumentDownload(
                              doc.id,
                              doc.filename
                            )
                          }
                          className="rounded-lg border border-white/10 bg-slate-800 px-3 py-3 text-sm font-semibold transition hover:bg-slate-700"
                        >
                          ⬇️ Download
                        </button>

                        {/* EXCEL */}

                        <button
                          onClick={() =>
                            handleExcelDownload(
                              doc.id
                            )
                          }
                          className="rounded-lg bg-green-600 px-3 py-3 text-sm font-semibold transition hover:bg-green-500"
                        >
                          📊 Excel
                        </button>

                        {/* CSV */}

                        <button
                          onClick={() =>
                            handleCSVDownload(
                              doc.id
                            )
                          }
                          className="rounded-lg bg-blue-600 px-3 py-3 text-sm font-semibold transition hover:bg-blue-500"
                        >
                          📄 CSV
                        </button>

                        {/* REPROCESS */}

                        <button
                          onClick={() =>
                            handleReprocess(
                              doc.id
                            )
                          }
                          disabled={
                            processingDocumentId ===
                            doc.id
                          }
                          className="rounded-lg bg-yellow-600 px-3 py-3 text-sm font-semibold transition hover:bg-yellow-500 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {processingDocumentId ===
                          doc.id
                            ? "⏳ Processing"
                            : "🔄 Reprocess"}
                        </button>

                        {/* DELETE */}

                        <button
                          onClick={() =>
                            handleDeleteDocument(
                              doc.id
                            )
                          }
                          className="rounded-lg bg-red-600 px-3 py-3 text-sm font-semibold transition hover:bg-red-500"
                        >
                          🗑️ Delete
                        </button>

                      </div>

                    </div>

                  )
                )

              ) : (

                <div className="rounded-xl bg-slate-900 p-8 text-center">

                  <div className="text-4xl">
                    📂
                  </div>

                  <p className="mt-3 text-slate-400">
                    {searchTerm
                      ? "No documents match your search."
                      : "No documents found."}
                  </p>

                </div>

              )}

            </div>

          </section>
        )}

        {/* ================================= */}
        {/* EXTRACTED RESULTS */}
        {/* ================================= */}

        {result && (
          <section
            id="results"
            className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-6"
          >

            <h2 className="text-2xl font-bold">
              Extracted Invoice Data
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Data extracted and
              validated from your
              uploaded document.
            </p>

            {/* VALIDATION */}

            {result.validation &&
              result.validation.status ===
                "warning" && (

                <div className="mt-6 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-5">

                  <div className="flex items-start gap-3">

                    <div className="text-2xl">
                      ⚠️
                    </div>

                    <div>

                      <h3 className="font-semibold text-yellow-400">
                        Validation Warning
                      </h3>

                      <p className="mt-1 text-sm text-slate-300">
                        DocuStruct detected
                        possible issues
                        in the extracted
                        data.
                      </p>

                    </div>

                  </div>

                  <div className="mt-4 space-y-2">

                    {result.validation.warnings?.map(
                      (
                        warning,
                        index
                      ) => (

                        <p
                          key={
                            index
                          }
                          className="rounded-lg bg-slate-900/50 p-3 text-sm text-yellow-200"
                        >
                          •{" "}
                          {
                            warning
                          }
                        </p>

                      )
                    )}

                  </div>

                </div>
              )}

            {/* INVOICE INFORMATION */}

            <div className="mt-6 grid gap-4 md:grid-cols-2">

              <div className="rounded-lg bg-slate-900 p-4">

                <p className="text-sm text-slate-500">
                  Invoice Number
                </p>

                <p className="mt-1 font-semibold">
                  {result.invoice_number ||
                    "Not detected"}
                </p>

              </div>

              <div className="rounded-lg bg-slate-900 p-4">

                <p className="text-sm text-slate-500">
                  Date
                </p>

                <p className="mt-1 font-semibold">
                  {result.date ||
                    "Not detected"}
                </p>

              </div>

              <div className="rounded-lg bg-slate-900 p-4">

                <p className="text-sm text-slate-500">
                  Seller
                </p>

                <p className="mt-1 font-semibold">
                  {result.seller_name ||
                    "Not detected"}
                </p>

              </div>

              <div className="rounded-lg bg-slate-900 p-4">

                <p className="text-sm text-slate-500">
                  Customer
                </p>

                <p className="mt-1 font-semibold">
                  {result.customer_name ||
                    "Not detected"}
                </p>

              </div>

            </div>

            {/* ITEMS */}

            <div className="mt-8">

              <h3 className="mb-4 text-xl font-semibold">
                Items
              </h3>

              <div className="overflow-x-auto">

                <table className="w-full border-collapse">

                  <thead>

                    <tr className="border-b border-white/10 text-left text-sm text-slate-400">

                      <th className="p-3">
                        Item
                      </th>

                      <th className="p-3">
                        Quantity
                      </th>

                      <th className="p-3">
                        Unit Price
                      </th>

                      <th className="p-3">
                        Total
                      </th>

                    </tr>

                  </thead>

                  <tbody>

                    {result.items &&
                    result.items.length >
                      0 ? (

                      result.items.map(
                        (
                          item,
                          index
                        ) => (

                          <tr
                            key={
                              index
                            }
                            className="border-b border-white/5"
                          >

                            <td className="p-3">
                              {
                                item.item
                              }
                            </td>

                            <td className="p-3">
                              {
                                item.quantity
                              }
                            </td>

                            <td className="p-3">
                              ₹
                              {formatMoney(
                                item.unit_price
                              )}
                            </td>

                            <td className="p-3">

                              ₹
                              {formatMoney(
                                item.total
                              )}

                              {item.corrected && (
                                <span className="ml-2 rounded-full bg-yellow-500/10 px-2 py-1 text-xs text-yellow-400">
                                  Corrected
                                </span>
                              )}

                            </td>

                          </tr>

                        )
                      )

                    ) : (

                      <tr>

                        <td
                          colSpan="4"
                          className="p-4 text-center text-slate-500"
                        >
                          No items detected
                        </td>

                      </tr>

                    )}

                  </tbody>

                </table>

              </div>

            </div>

            {/* TOTALS */}

            <div className="mt-8 ml-auto max-w-sm space-y-3">

              <div className="flex justify-between border-b border-white/10 pb-3">

                <span className="text-slate-400">
                  Subtotal
                </span>

                <span className="font-semibold">
                  ₹
                  {formatMoney(
                    result.subtotal
                  )}
                </span>

              </div>

              <div className="flex justify-between border-b border-white/10 pb-3">

                <span className="text-slate-400">
                  Tax
                </span>

                <span className="font-semibold">
                  ₹
                  {formatMoney(
                    result.tax
                  )}
                </span>

              </div>

              <div className="flex justify-between text-lg">

                <span className="font-semibold">
                  Grand Total
                </span>

                <span className="font-bold text-blue-400">
                  ₹
                  {formatMoney(
                    result.grand_total
                  )}
                </span>

              </div>

            </div>

          </section>
        )}

      </main>

    </div>
  );
}

export default Dashboard;