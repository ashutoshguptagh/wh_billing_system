from pathlib import Path
from decimal import Decimal

from reportlab.lib import colors
from reportlab.lib.enums import TA_RIGHT, TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)


# =========================================================
# PDF DIRECTORY
# =========================================================

PDF_DIR = Path("generated_invoices")
PDF_DIR.mkdir(parents=True, exist_ok=True)


# =========================================================
# FONTS
# =========================================================

FONT_PATH = "C:/Windows/Fonts/mangal.ttf"
FONT_BOLD_PATH = "C:/Windows/Fonts/mangalb.ttf"

pdfmetrics.registerFont(
    TTFont("Mangal", FONT_PATH)
)

pdfmetrics.registerFont(
    TTFont("Mangal-Bold", FONT_BOLD_PATH)
)

NORMAL_FONT = "Mangal"
BOLD_FONT = "Mangal-Bold"


# =========================================================
# PROFESSIONAL BLACK & WHITE THEME
# =========================================================

INK = colors.HexColor("#111111")
MUTED = colors.HexColor("#666666")

BLACK = colors.HexColor("#111111")

LIGHT_GREY = colors.HexColor("#F5F5F5")
SOFT_GREY = colors.HexColor("#FAFAFA")
BORDER = colors.HexColor("#D9D9D9")

WHITE = colors.white


# =========================================================
# CURRENCY
# =========================================================

CURRENCY = "₹"


def money(value):
    """
    Format monetary values consistently.
    """
    if value is None:
        value = Decimal("0")

    return f"{CURRENCY}{Decimal(str(value)):,.2f}"


# =========================================================
# SAFE TEXT
# =========================================================

def safe_text(value, fallback=""):
    """
    Convert optional database values safely to text.
    """
    if value is None:
        return fallback

    return str(value).strip()


# =========================================================
# PAGE FOOTER
# =========================================================

def draw_page(canvas, document):
    canvas.saveState()

    width, _ = A4

    # Footer separator
    canvas.setStrokeColor(BORDER)
    canvas.setLineWidth(0.5)

    canvas.line(
        14 * mm,
        11 * mm,
        width - 14 * mm,
        11 * mm,
    )

    # Footer text
    canvas.setFont(
        NORMAL_FONT,
        6.5,
    )

    canvas.setFillColor(MUTED)

    canvas.drawString(
        14 * mm,
        6.5 * mm,
        "Thank you for your business.",
    )

    canvas.drawRightString(
        width - 14 * mm,
        6.5 * mm,
        f"Page {document.page}",
    )

    canvas.restoreState()


# =========================================================
# GENERATE INVOICE PDF
# =========================================================

def generate_invoice_pdf(
    invoice,
    business_settings,
):
    """
    Generate a professional invoice PDF.

    Parameters
    ----------
    invoice:
        Invoice SQLAlchemy object with customer and items loaded.

    business_settings:
        BusinessSetting SQLAlchemy object.
    """

    # -----------------------------------------------------
    # Validate business name
    # -----------------------------------------------------

    business_name = safe_text(
        business_settings.business_name,
        "YOUR SHOP",
    )

    # -----------------------------------------------------
    # File path
    # -----------------------------------------------------

    file_path = (
        PDF_DIR /
        f"{invoice.invoice_number}.pdf"
    )

    # -----------------------------------------------------
    # PDF document
    # -----------------------------------------------------

    document = SimpleDocTemplate(
        str(file_path),
        pagesize=A4,
        rightMargin=14 * mm,
        leftMargin=14 * mm,
        topMargin=14 * mm,
        bottomMargin=17 * mm,
        title=f"Invoice {invoice.invoice_number}",
        author=business_name,
    )

    getSampleStyleSheet()

    # =====================================================
    # STYLES
    # =====================================================

    brand_style = ParagraphStyle(
        "Brand",
        fontName=BOLD_FONT,
        fontSize=19,
        leading=23,
        textColor=INK,
    )

    brand_subtitle = ParagraphStyle(
        "BrandSubtitle",
        fontName=NORMAL_FONT,
        fontSize=7.5,
        leading=10,
        textColor=MUTED,
    )

    invoice_word = ParagraphStyle(
        "InvoiceWord",
        fontName=BOLD_FONT,
        fontSize=25,
        leading=28,
        textColor=INK,
        alignment=TA_RIGHT,
    )

    invoice_meta = ParagraphStyle(
        "InvoiceMeta",
        fontName=NORMAL_FONT,
        fontSize=7.5,
        leading=11,
        textColor=MUTED,
        alignment=TA_RIGHT,
    )

    invoice_number_style = ParagraphStyle(
        "InvoiceNumber",
        fontName=BOLD_FONT,
        fontSize=10,
        leading=13,
        textColor=INK,
        alignment=TA_RIGHT,
    )

    eyebrow = ParagraphStyle(
        "Eyebrow",
        fontName=BOLD_FONT,
        fontSize=7,
        leading=9,
        textColor=INK,
    )

    customer_name_style = ParagraphStyle(
        "CustomerName",
        fontName=BOLD_FONT,
        fontSize=11,
        leading=14,
        textColor=INK,
    )

    normal = ParagraphStyle(
        "NormalInvoice",
        fontName=NORMAL_FONT,
        fontSize=8.5,
        leading=12,
        textColor=INK,
    )

    muted = ParagraphStyle(
        "Muted",
        fontName=NORMAL_FONT,
        fontSize=7.2,
        leading=10,
        textColor=MUTED,
    )

    table_header = ParagraphStyle(
        "TableHeader",
        fontName=BOLD_FONT,
        fontSize=6.8,
        leading=9,
        textColor=WHITE,
    )

    item_name = ParagraphStyle(
        "ItemName",
        fontName=BOLD_FONT,
        fontSize=8.5,
        leading=12,
        textColor=INK,
    )

    item_secondary = ParagraphStyle(
        "ItemSecondary",
        fontName=NORMAL_FONT,
        fontSize=6.5,
        leading=9,
        textColor=MUTED,
    )

    right = ParagraphStyle(
        "Right",
        parent=normal,
        alignment=TA_RIGHT,
    )

    center = ParagraphStyle(
        "Center",
        parent=normal,
        alignment=TA_CENTER,
    )

    amount = ParagraphStyle(
        "Amount",
        parent=normal,
        fontName=BOLD_FONT,
        alignment=TA_RIGHT,
    )

    total_label = ParagraphStyle(
        "TotalLabel",
        fontName=BOLD_FONT,
        fontSize=10,
        leading=13,
        textColor=INK,
    )

    total_amount = ParagraphStyle(
        "TotalAmount",
        fontName=BOLD_FONT,
        fontSize=17,
        leading=21,
        textColor=INK,
        alignment=TA_RIGHT,
    )

    # =====================================================
    # STORY
    # =====================================================

    story = []

    # =====================================================
    # BUSINESS HEADER
    # =====================================================

    brand = [
        Paragraph(
            business_name,
            brand_style,
        ),
        Spacer(1, 2),
    ]

    # Phone
    phone = safe_text(
        business_settings.phone
    )

    if phone:
        brand.append(
            Paragraph(
                phone,
                brand_subtitle,
            )
        )

    # Email
    email = safe_text(
        business_settings.email
    )

    if email:
        brand.append(
            Paragraph(
                email,
                brand_subtitle,
            )
        )

    # Address
    address = safe_text(
        business_settings.address
    )

    if address:
        brand.append(
            Paragraph(
                address,
                brand_subtitle,
            )
        )

    # GSTIN
    gstin = safe_text(
        business_settings.gstin
    )

    if gstin:
        brand.append(
            Paragraph(
                f"GSTIN: {gstin}",
                brand_subtitle,
            )
        )

    # =====================================================
    # INVOICE HEADER
    # =====================================================

    invoice_header = [
        Paragraph(
            "INVOICE",
            invoice_word,
        ),
        Spacer(1, 2),
        Paragraph(
            safe_text(
                invoice.invoice_number
            ),
            invoice_number_style,
        ),
        Paragraph(
            invoice.created_at.strftime(
                "%d %B %Y"
            ),
            invoice_meta,
        ),
    ]

    header = Table(
        [
            [
                brand,
                invoice_header,
            ]
        ],
        colWidths=[
            108 * mm,
            62 * mm,
        ],
    )

    header.setStyle(
        TableStyle(
            [
                (
                    "VALIGN",
                    (0, 0),
                    (-1, -1),
                    "TOP",
                ),
                (
                    "LEFTPADDING",
                    (0, 0),
                    (-1, -1),
                    0,
                ),
                (
                    "RIGHTPADDING",
                    (0, 0),
                    (-1, -1),
                    0,
                ),
                (
                    "TOPPADDING",
                    (0, 0),
                    (-1, -1),
                    0,
                ),
                (
                    "BOTTOMPADDING",
                    (0, 0),
                    (-1, -1),
                    0,
                ),
            ]
        )
    )

    story.append(header)

    story.append(
        Spacer(1, 7)
    )

    # =====================================================
    # BLACK ACCENT LINE
    # =====================================================

    accent = Table(
        [[""]],
        colWidths=[
            170 * mm
        ],
        rowHeights=[
            1.5 * mm
        ],
    )

    accent.setStyle(
        TableStyle(
            [
                (
                    "BACKGROUND",
                    (0, 0),
                    (-1, -1),
                    BLACK,
                )
            ]
        )
    )

    story.append(accent)

    story.append(
        Spacer(1, 12)
    )

    # =====================================================
    # CUSTOMER INFORMATION
    # =====================================================

    customer_name = "Walk-in Customer"
    customer_phone = ""
    customer_address = ""

    if invoice.customer:
        customer_name = safe_text(
            invoice.customer.name,
            "Walk-in Customer",
        )

        customer_phone = safe_text(
            invoice.customer.phone
        )

        customer_address = safe_text(
            invoice.customer.address
        )

    customer_block = [
        Paragraph(
            "BILLED TO",
            eyebrow,
        ),
        Spacer(1, 4),
        Paragraph(
            customer_name,
            customer_name_style,
        ),
    ]

    if customer_phone:
        customer_block.append(
            Paragraph(
                customer_phone,
                muted,
            )
        )

    if customer_address:
        customer_block.append(
            Paragraph(
                customer_address,
                muted,
            )
        )

    # =====================================================
    # DOCUMENT INFORMATION
    # =====================================================

    document_info = [
        [
            Paragraph(
                "INVOICE DATE",
                eyebrow,
            ),
            Paragraph(
                invoice.created_at.strftime(
                    "%d %b %Y"
                ),
                right,
            ),
        ],
        [
            Paragraph(
                "PAYMENT",
                eyebrow,
            ),
            Paragraph(
                safe_text(
                    invoice.payment_status,
                    "PENDING",
                ).upper(),
                right,
            ),
        ],
    ]

    if invoice.payment_method:
        document_info.append(
            [
                Paragraph(
                    "METHOD",
                    eyebrow,
                ),
                Paragraph(
                    safe_text(
                        invoice.payment_method
                    ).upper(),
                    right,
                ),
            ]
        )

    info_card = Table(
        [
            [
                customer_block,
                document_info,
            ]
        ],
        colWidths=[
            105 * mm,
            65 * mm,
        ],
    )

    info_card.setStyle(
        TableStyle(
            [
                (
                    "BACKGROUND",
                    (0, 0),
                    (-1, -1),
                    LIGHT_GREY,
                ),
                (
                    "BOX",
                    (0, 0),
                    (-1, -1),
                    0.6,
                    BORDER,
                ),
                (
                    "LINEBEFORE",
                    (1, 0),
                    (1, 0),
                    0.6,
                    BORDER,
                ),
                (
                    "VALIGN",
                    (0, 0),
                    (-1, -1),
                    "TOP",
                ),
                (
                    "LEFTPADDING",
                    (0, 0),
                    (-1, -1),
                    10,
                ),
                (
                    "RIGHTPADDING",
                    (0, 0),
                    (-1, -1),
                    10,
                ),
                (
                    "TOPPADDING",
                    (0, 0),
                    (-1, -1),
                    9,
                ),
                (
                    "BOTTOMPADDING",
                    (0, 0),
                    (-1, -1),
                    9,
                ),
            ]
        )
    )

    story.append(info_card)

    story.append(
        Spacer(1, 16)
    )

    # =====================================================
    # ITEMS TITLE
    # =====================================================

    story.append(
        Paragraph(
            "ITEMS",
            eyebrow,
        )
    )

    story.append(
        Spacer(1, 6)
    )

    # =====================================================
    # ITEMS TABLE HEADER
    # =====================================================

    items_data = [
        [
            Paragraph(
                "DESCRIPTION",
                table_header,
            ),
            Paragraph(
                "QTY",
                ParagraphStyle(
                    "QtyHeader",
                    parent=table_header,
                    alignment=TA_CENTER,
                ),
            ),
            Paragraph(
                "UNIT PRICE",
                ParagraphStyle(
                    "PriceHeader",
                    parent=table_header,
                    alignment=TA_RIGHT,
                ),
            ),
            Paragraph(
                "DISCOUNT",
                ParagraphStyle(
                    "DiscountHeader",
                    parent=table_header,
                    alignment=TA_RIGHT,
                ),
            ),
            Paragraph(
                "AMOUNT",
                ParagraphStyle(
                    "AmountHeader",
                    parent=table_header,
                    alignment=TA_RIGHT,
                ),
            ),
        ]
    ]

    # =====================================================
    # ITEMS
    # =====================================================

    for item in invoice.items:

        description = [
            Paragraph(
                safe_text(
                    item.product_name_snapshot,
                    "Item",
                ),
                item_name,
            )
        ]

        # SKU is optional.
        # Invoice item keeps historical product name,
        # while SKU is displayed when the product still exists.
        if hasattr(item, "product") and item.product:

            sku = safe_text(
                getattr(
                    item.product,
                    "sku",
                    None,
                )
            )

            if sku:
                description.append(
                    Paragraph(
                        f"SKU: {sku}",
                        item_secondary,
                    )
                )

        items_data.append(
            [
                description,
                Paragraph(
                    str(item.quantity),
                    center,
                ),
                Paragraph(
                    money(item.unit_price),
                    right,
                ),
                Paragraph(
                    money(item.discount),
                    right,
                ),
                Paragraph(
                    money(item.line_total),
                    amount,
                ),
            ]
        )

    # =====================================================
    # ITEMS TABLE
    # =====================================================

    items_table = Table(
        items_data,
        colWidths=[
            72 * mm,
            17 * mm,
            28 * mm,
            26 * mm,
            27 * mm,
        ],
        repeatRows=1,
    )

    items_table.setStyle(
        TableStyle(
            [
                # -------------------------------------------------
                # BLACK RIBBON
                # -------------------------------------------------

                (
                    "BACKGROUND",
                    (0, 0),
                    (-1, 0),
                    BLACK,
                ),

                (
                    "TEXTCOLOR",
                    (0, 0),
                    (-1, 0),
                    WHITE,
                ),

                # -------------------------------------------------
                # HEADER PADDING
                # -------------------------------------------------

                (
                    "TOPPADDING",
                    (0, 0),
                    (-1, 0),
                    8,
                ),

                (
                    "BOTTOMPADDING",
                    (0, 0),
                    (-1, 0),
                    8,
                ),

                # -------------------------------------------------
                # BODY PADDING
                # -------------------------------------------------

                (
                    "TOPPADDING",
                    (0, 1),
                    (-1, -1),
                    9,
                ),

                (
                    "BOTTOMPADDING",
                    (0, 1),
                    (-1, -1),
                    9,
                ),

                # -------------------------------------------------
                # CLEAN BORDERS
                # -------------------------------------------------

                (
                    "LINEBELOW",
                    (0, 1),
                    (-1, -1),
                    0.45,
                    BORDER,
                ),

                # -------------------------------------------------
                # ALTERNATING ROWS
                # -------------------------------------------------

                (
                    "ROWBACKGROUNDS",
                    (0, 1),
                    (-1, -1),
                    [
                        WHITE,
                        SOFT_GREY,
                    ],
                ),

                # -------------------------------------------------
                # ALIGNMENT
                # -------------------------------------------------

                (
                    "VALIGN",
                    (0, 0),
                    (-1, -1),
                    "MIDDLE",
                ),

                (
                    "LEFTPADDING",
                    (0, 0),
                    (-1, -1),
                    5,
                ),

                (
                    "RIGHTPADDING",
                    (0, 0),
                    (-1, -1),
                    5,
                ),
            ]
        )
    )

    story.append(items_table)

    story.append(
        Spacer(1, 14)
    )

    # =====================================================
    # TOTALS
    # =====================================================

    totals_data = [
        [
            Paragraph(
                "Subtotal",
                normal,
            ),
            Paragraph(
                money(invoice.subtotal),
                right,
            ),
        ],
        [
            Paragraph(
                "Discount",
                normal,
            ),
            Paragraph(
                f"- {money(invoice.discount)}",
                right,
            ),
        ],
        [
            Paragraph(
                f"GST · {invoice.tax_percent}%",
                normal,
            ),
            Paragraph(
                money(invoice.tax),
                right,
            ),
        ],
    ]

    totals_table = Table(
        totals_data,
        colWidths=[
            65 * mm,
            40 * mm,
        ],
        hAlign="RIGHT",
    )

    totals_table.setStyle(
        TableStyle(
            [
                (
                    "LEFTPADDING",
                    (0, 0),
                    (-1, -1),
                    5,
                ),
                (
                    "RIGHTPADDING",
                    (0, 0),
                    (-1, -1),
                    5,
                ),
                (
                    "TOPPADDING",
                    (0, 0),
                    (-1, -1),
                    4,
                ),
                (
                    "BOTTOMPADDING",
                    (0, 0),
                    (-1, -1),
                    4,
                ),
                (
                    "VALIGN",
                    (0, 0),
                    (-1, -1),
                    "MIDDLE",
                ),
            ]
        )
    )

    # =====================================================
    # GRAND TOTAL
    # =====================================================

    grand_total = Table(
        [
            [
                Paragraph(
                    "GRAND TOTAL",
                    total_label,
                ),
                Paragraph(
                    money(invoice.total),
                    total_amount,
                ),
            ]
        ],
        colWidths=[
            65 * mm,
            40 * mm,
        ],
    )

    grand_total.setStyle(
        TableStyle(
            [
                (
                    "BACKGROUND",
                    (0, 0),
                    (-1, -1),
                    LIGHT_GREY,
                ),
                (
                    "BOX",
                    (0, 0),
                    (-1, -1),
                    1,
                    BLACK,
                ),
                (
                    "LEFTPADDING",
                    (0, 0),
                    (-1, -1),
                    10,
                ),
                (
                    "RIGHTPADDING",
                    (0, 0),
                    (-1, -1),
                    10,
                ),
                (
                    "TOPPADDING",
                    (0, 0),
                    (-1, -1),
                    9,
                ),
                (
                    "BOTTOMPADDING",
                    (0, 0),
                    (-1, -1),
                    9,
                ),
                (
                    "VALIGN",
                    (0, 0),
                    (-1, -1),
                    "MIDDLE",
                ),
            ]
        )
    )

    # =====================================================
    # TOTALS SECTION
    # =====================================================

    totals_section = Table(
        [
            [
                "",
                [
                    totals_table,
                    Spacer(1, 6),
                    grand_total,
                ],
            ]
        ],
        colWidths=[
            65 * mm,
            105 * mm,
        ],
    )

    totals_section.setStyle(
        TableStyle(
            [
                (
                    "VALIGN",
                    (0, 0),
                    (-1, -1),
                    "TOP",
                ),
                (
                    "LEFTPADDING",
                    (0, 0),
                    (-1, -1),
                    0,
                ),
                (
                    "RIGHTPADDING",
                    (0, 0),
                    (-1, -1),
                    0,
                ),
                (
                    "TOPPADDING",
                    (0, 0),
                    (-1, -1),
                    0,
                ),
                (
                    "BOTTOMPADDING",
                    (0, 0),
                    (-1, -1),
                    0,
                ),
            ]
        )
    )

    story.append(totals_section)

    story.append(
        Spacer(1, 14)
    )

    # =====================================================
    # PAYMENT STATUS
    # =====================================================

    status_text = safe_text(
        invoice.payment_status,
        "PENDING",
    ).upper()

    if invoice.payment_method:

        status_text += (
            "  •  "
            f"{safe_text(invoice.payment_method).upper()}"
        )

    status = Table(
        [
            [
                Paragraph(
                    "PAYMENT STATUS",
                    eyebrow,
                ),
                Paragraph(
                    status_text,
                    ParagraphStyle(
                        "StatusValue",
                        parent=normal,
                        fontName=BOLD_FONT,
                        textColor=INK,
                        alignment=TA_RIGHT,
                    ),
                ),
            ]
        ],
        colWidths=[
            85 * mm,
            85 * mm,
        ],
    )

    status.setStyle(
        TableStyle(
            [
                (
                    "BACKGROUND",
                    (0, 0),
                    (-1, -1),
                    LIGHT_GREY,
                ),
                (
                    "BOX",
                    (0, 0),
                    (-1, -1),
                    0.6,
                    BORDER,
                ),
                (
                    "LEFTPADDING",
                    (0, 0),
                    (-1, -1),
                    9,
                ),
                (
                    "RIGHTPADDING",
                    (0, 0),
                    (-1, -1),
                    9,
                ),
                (
                    "TOPPADDING",
                    (0, 0),
                    (-1, -1),
                    7,
                ),
                (
                    "BOTTOMPADDING",
                    (0, 0),
                    (-1, -1),
                    7,
                ),
            ]
        )
    )

    story.append(status)

    story.append(
        Spacer(1, 14)
    )

    # =====================================================
    # NOTES
    # =====================================================

    if invoice.notes:

        story.append(
            Paragraph(
                "NOTE",
                eyebrow,
            )
        )

        story.append(
            Spacer(1, 4)
        )

        notes = Table(
            [
                [
                    Paragraph(
                        safe_text(invoice.notes),
                        muted,
                    )
                ]
            ],
            colWidths=[
                170 * mm
            ],
        )

        notes.setStyle(
            TableStyle(
                [
                    (
                        "BACKGROUND",
                        (0, 0),
                        (-1, -1),
                        SOFT_GREY,
                    ),
                    (
                        "BOX",
                        (0, 0),
                        (-1, -1),
                        0.5,
                        BORDER,
                    ),
                    (
                        "LEFTPADDING",
                        (0, 0),
                        (-1, -1),
                        9,
                    ),
                    (
                        "RIGHTPADDING",
                        (0, 0),
                        (-1, -1),
                        9,
                    ),
                    (
                        "TOPPADDING",
                        (0, 0),
                        (-1, -1),
                        7,
                    ),
                    (
                        "BOTTOMPADDING",
                        (0, 0),
                        (-1, -1),
                        7,
                    ),
                ]
            )
        )

        story.append(notes)

    # =====================================================
    # BUILD PDF
    # =====================================================

    document.build(
        story,
        onFirstPage=draw_page,
        onLaterPages=draw_page,
    )

    return file_path