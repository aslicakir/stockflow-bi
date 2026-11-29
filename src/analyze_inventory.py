"""Load sample inventory data into SQLite and export basic BI reports."""

import csv
import sqlite3
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
OUTPUT = ROOT / "output"
DB_PATH = OUTPUT / "stockflow.db"


def read_rows(path: Path, required_columns: set[str]) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        missing = required_columns - set(reader.fieldnames or [])
        if missing:
            raise ValueError(f"{path.name} is missing columns: {', '.join(sorted(missing))}")
        return list(reader)


def validate_data(products: list[dict[str, str]], sales: list[dict[str, str]]) -> None:
    product_ids = set()
    for row in products:
        product_ids.add(row["product_id"])
        for field in ("unit_cost", "unit_price"):
            if float(row[field]) < 0:
                raise ValueError(f"{row['product_id']}: {field} cannot be negative")
        for field in ("current_stock", "reorder_point"):
            if int(row[field]) < 0:
                raise ValueError(f"{row['product_id']}: {field} cannot be negative")

    sale_ids = set()
    for row in sales:
        if row["sale_id"] in sale_ids:
            raise ValueError(f"Duplicate sale_id: {row['sale_id']}")
        sale_ids.add(row["sale_id"])
        if row["product_id"] not in product_ids:
            raise ValueError(f"{row['sale_id']}: unknown product_id {row['product_id']}")
        if int(row["units_sold"]) <= 0:
            raise ValueError(f"{row['sale_id']}: units_sold must be greater than zero")
        # ISO date format sorts correctly by month in the SQL report.
        date.fromisoformat(row["sale_date"])


def write_report(connection: sqlite3.Connection, query: str, filename: str) -> None:
    cursor = connection.execute(query)
    rows = cursor.fetchall()
    path = OUTPUT / filename
    with path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow([column[0] for column in cursor.description])
        writer.writerows(rows)
    print(f"Created {path.relative_to(ROOT)} ({len(rows)} rows)")


def main() -> int:
    OUTPUT.mkdir(exist_ok=True)
    try:
        products = read_rows(DATA / "products.csv", {
            "product_id", "product_name", "category", "unit_cost", "unit_price",
            "current_stock", "reorder_point",
        })
        sales = read_rows(DATA / "sales.csv", {
            "sale_id", "sale_date", "product_id", "units_sold",
        })
        validate_data(products, sales)

        with sqlite3.connect(DB_PATH) as connection:
            connection.executescript((ROOT / "sql" / "schema.sql").read_text(encoding="utf-8"))
            connection.executemany(
                "INSERT INTO products VALUES (?, ?, ?, ?, ?, ?, ?)",
                [(r["product_id"], r["product_name"], r["category"], float(r["unit_cost"]),
                  float(r["unit_price"]), int(r["current_stock"]), int(r["reorder_point"]))
                 for r in products],
            )
            connection.executemany(
                "INSERT INTO sales VALUES (?, ?, ?, ?)",
                [(r["sale_id"], r["sale_date"], r["product_id"], int(r["units_sold"]))
                 for r in sales],
            )

            queries = [
                ("stock_summary.csv", """SELECT product_id, product_name, category,
                    current_stock, unit_cost,
                    ROUND(current_stock * unit_cost, 2) AS stock_value
                    FROM products ORDER BY stock_value DESC"""),
                ("reorder_alerts.csv", """SELECT product_id, product_name,
                    current_stock, reorder_point FROM products
                    WHERE current_stock <= reorder_point ORDER BY current_stock"""),
                ("sales_summary.csv", """SELECT p.product_id, p.product_name,
                    SUM(s.units_sold) AS units_sold,
                    ROUND(SUM(s.units_sold * p.unit_price), 2) AS revenue
                    FROM sales s JOIN products p ON p.product_id = s.product_id
                    GROUP BY p.product_id, p.product_name ORDER BY revenue DESC"""),
                ("monthly_sales.csv", """SELECT substr(s.sale_date, 1, 7) AS month,
                    SUM(s.units_sold) AS units_sold,
                    ROUND(SUM(s.units_sold * p.unit_price), 2) AS revenue
                    FROM sales s JOIN products p ON p.product_id = s.product_id
                    GROUP BY month ORDER BY month"""),
            ]
            for filename, query in queries:
                write_report(connection, query, filename)
        return 0
    except (OSError, ValueError, sqlite3.Error) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
