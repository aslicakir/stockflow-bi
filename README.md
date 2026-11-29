# StockFlow BI

Small inventory analysis project built with Python and SQL. It loads sample product and sales data into SQLite, checks the data, and creates CSV reports for stock levels, reorder needs, sales, and inventory value.

## Run

Python 3.10 or newer is required. No extra packages are needed.

```bash
python src/analyze_inventory.py
```

Reports are saved in `output/`.

## Reports

- `stock_summary.csv`: current stock and stock value by product
- `reorder_alerts.csv`: products at or below their reorder point
- `sales_summary.csv`: units sold and revenue by product
- `monthly_sales.csv`: units sold and revenue by month

The sample data is fictional. Edit the CSV files in `data/` to try different values. The script stops with a clear message if required fields are missing or values are invalid.

## Project structure

```text
data/       sample input files
sql/        table definitions and analysis queries
src/        data loading, validation, and report generation
output/     generated reports
```
