DROP TABLE IF EXISTS sales;
DROP TABLE IF EXISTS products;

CREATE TABLE products (
    product_id TEXT PRIMARY KEY,
    product_name TEXT NOT NULL,
    category TEXT NOT NULL,
    unit_cost REAL NOT NULL CHECK (unit_cost >= 0),
    unit_price REAL NOT NULL CHECK (unit_price >= 0),
    current_stock INTEGER NOT NULL CHECK (current_stock >= 0),
    reorder_point INTEGER NOT NULL CHECK (reorder_point >= 0)
);

CREATE TABLE sales (
    sale_id TEXT PRIMARY KEY,
    sale_date TEXT NOT NULL,
    product_id TEXT NOT NULL REFERENCES products(product_id),
    units_sold INTEGER NOT NULL CHECK (units_sold > 0)
);
