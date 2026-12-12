"""Prepare dashboard JSON from the project's source CSV files."""

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DASHBOARD = Path(__file__).resolve().parent


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8-sig") as source:
        return list(csv.DictReader(source))


def main() -> None:
    products = read_csv(ROOT / "data" / "products.csv")
    sales = read_csv(ROOT / "data" / "sales.csv")
    required_products = {
        "product_id", "product_name", "category", "unit_cost",
        "unit_price", "current_stock", "reorder_point",
    }
    required_sales = {"sale_id", "sale_date", "product_id", "units_sold"}
    if not products or not sales:
        raise SystemExit("Source CSV files must contain at least one product and sale.")
    if not required_products.issubset(products[0]):
        raise SystemExit("products.csv is missing required dashboard fields.")
    if not required_sales.issubset(sales[0]):
        raise SystemExit("sales.csv is missing required dashboard fields.")

    parsed_products = [
        {
            "id": row["product_id"],
            "name": row["product_name"],
            "category": row["category"],
            "unitCost": float(row["unit_cost"]),
            "unitPrice": float(row["unit_price"]),
            "stock": int(row["current_stock"]),
            "reorderPoint": int(row["reorder_point"]),
        }
        for row in products
    ]
    parsed_sales = [
        {
            "id": row["sale_id"],
            "date": row["sale_date"],
            "productId": row["product_id"],
            "units": int(row["units_sold"]),
        }
        for row in sales
    ]
    product_ids = {product["id"] for product in parsed_products}
    unknown = [sale["id"] for sale in parsed_sales if sale["productId"] not in product_ids]
    if unknown:
        raise SystemExit(f"Sales reference unknown products: {', '.join(unknown)}")

    payload = {"products": parsed_products, "sales": parsed_sales}
    output = DASHBOARD / "data.json"
    output.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"Wrote {output.relative_to(ROOT)} with {len(products)} products and {len(sales)} sales.")


if __name__ == "__main__":
    main()
