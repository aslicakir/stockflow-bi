-- Current stock and its cost value by product.
SELECT product_id, product_name, category, current_stock,
       unit_cost, ROUND(current_stock * unit_cost, 2) AS stock_value
FROM products
ORDER BY stock_value DESC;

-- Products at or below their reorder point.
SELECT product_id, product_name, current_stock, reorder_point
FROM products
WHERE current_stock <= reorder_point
ORDER BY current_stock ASC;

-- Units sold and revenue by product.
SELECT p.product_id, p.product_name,
       SUM(s.units_sold) AS units_sold,
       ROUND(SUM(s.units_sold * p.unit_price), 2) AS revenue
FROM sales s
JOIN products p ON p.product_id = s.product_id
GROUP BY p.product_id, p.product_name
ORDER BY revenue DESC;

-- Units sold and revenue by month.
SELECT substr(s.sale_date, 1, 7) AS month,
       SUM(s.units_sold) AS units_sold,
       ROUND(SUM(s.units_sold * p.unit_price), 2) AS revenue
FROM sales s
JOIN products p ON p.product_id = s.product_id
GROUP BY month
ORDER BY month;
