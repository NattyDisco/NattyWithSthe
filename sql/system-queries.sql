-- ============================================================
-- MALUTI BUSINESS MANAGEMENT SYSTEM - SQL QUERY REFERENCE
-- Currency: Lesotho Maloti (M)
-- All queries use RLS (Row-Level Security) scoped to user_id
-- ============================================================

-- ************************************************************
-- 1. EMPLOYEES MODULE
-- ************************************************************

-- 1.1 Get all employees for current user
SELECT id, name, department, position, email, phone, salary, join_date, created_at
FROM employees
WHERE user_id = auth.uid()
ORDER BY created_at DESC;

-- 1.2 Insert new employee
INSERT INTO employees (user_id, name, department, position, email, phone, salary, join_date)
VALUES (auth.uid(), 'John Doe', 'Engineering', 'Developer', 'john@example.com', '+266 5800 0000', 15000, '2024-01-15');

-- 1.3 Update employee
UPDATE employees
SET name = 'John Doe', department = 'Engineering', position = 'Senior Developer',
    email = 'john@example.com', phone = '+266 5800 0000', salary = 18000
WHERE id = '<employee_id>' AND user_id = auth.uid();

-- 1.4 Delete employee
DELETE FROM employees
WHERE id = '<employee_id>' AND user_id = auth.uid();

-- 1.5 Search employees by name, email, position, or phone
SELECT * FROM employees
WHERE user_id = auth.uid()
  AND (name ILIKE '%search%' OR email ILIKE '%search%' OR position ILIKE '%search%' OR phone ILIKE '%search%');

-- 1.6 Filter employees by department
SELECT * FROM employees
WHERE user_id = auth.uid() AND department = 'Engineering'
ORDER BY name ASC;

-- 1.7 Employee summary statistics
SELECT
  COUNT(*) AS total_employees,
  COUNT(DISTINCT department) AS total_departments,
  SUM(salary) AS total_payroll,
  ROUND(AVG(salary), 2) AS average_salary,
  MIN(salary) AS min_salary,
  MAX(salary) AS max_salary
FROM employees
WHERE user_id = auth.uid();

-- 1.8 Employees per department
SELECT department, COUNT(*) AS employee_count, SUM(salary) AS dept_payroll
FROM employees
WHERE user_id = auth.uid()
GROUP BY department
ORDER BY employee_count DESC;


-- ************************************************************
-- 2. ATTENDANCE MODULE
-- ************************************************************

-- 2.1 Get attendance for a specific employee and month
SELECT id, date, status
FROM attendance
WHERE user_id = auth.uid()
  AND employee_id = '<employee_id>'
  AND date >= '2024-01-01' AND date <= '2024-01-31'
ORDER BY date ASC;

-- 2.2 Mark attendance (upsert)
INSERT INTO attendance (user_id, employee_id, date, status)
VALUES (auth.uid(), '<employee_id>', '2024-01-15', 'P')
ON CONFLICT (user_id, employee_id, date)
DO UPDATE SET status = EXCLUDED.status;

-- 2.3 Bulk mark attendance for multiple employees
INSERT INTO attendance (user_id, employee_id, date, status)
VALUES
  (auth.uid(), '<emp_id_1>', '2024-01-15', 'P'),
  (auth.uid(), '<emp_id_2>', '2024-01-15', 'A'),
  (auth.uid(), '<emp_id_3>', '2024-01-15', 'L')
ON CONFLICT (user_id, employee_id, date)
DO UPDATE SET status = EXCLUDED.status;

-- 2.4 Delete attendance record
DELETE FROM attendance
WHERE id = '<attendance_id>' AND user_id = auth.uid();

-- 2.5 Attendance report for an employee (uses database function)
SELECT * FROM get_attendance_report(
  auth.uid(),          -- p_user_id
  '<employee_id>',     -- p_employee_id
  '2024-01-01',        -- p_start_date
  '2024-01-31'         -- p_end_date
);

-- 2.6 Attendance summary view (all employees)
SELECT * FROM attendance_summary
WHERE user_id = auth.uid();

-- 2.7 Monthly attendance overview
SELECT
  e.name AS employee_name,
  COUNT(*) FILTER (WHERE a.status = 'P') AS days_present,
  COUNT(*) FILTER (WHERE a.status = 'A') AS days_absent,
  COUNT(*) FILTER (WHERE a.status = 'L') AS days_leave,
  COUNT(*) FILTER (WHERE a.status = 'H') AS days_holiday,
  COUNT(*) FILTER (WHERE a.status = 'HD') AS days_half_day,
  COUNT(*) FILTER (WHERE a.status = 'S') AS days_sick,
  COUNT(*) AS total_days
FROM attendance a
JOIN employees e ON e.id = a.employee_id
WHERE a.user_id = auth.uid()
  AND a.date >= '2024-01-01' AND a.date <= '2024-01-31'
GROUP BY e.name
ORDER BY e.name;

-- 2.8 Attendance rate calculation
SELECT
  e.name,
  COUNT(*) FILTER (WHERE a.status = 'P') AS present,
  COUNT(*) AS total,
  ROUND(
    (COUNT(*) FILTER (WHERE a.status = 'P')::numeric / NULLIF(COUNT(*), 0)) * 100, 1
  ) AS attendance_rate_pct
FROM attendance a
JOIN employees e ON e.id = a.employee_id
WHERE a.user_id = auth.uid()
  AND a.date >= '2024-01-01' AND a.date <= '2024-12-31'
GROUP BY e.name
ORDER BY attendance_rate_pct DESC;


-- ************************************************************
-- 3. LEAVE REQUESTS MODULE
-- ************************************************************

-- 3.1 Get all leave requests
SELECT id, employee_name, employee_id, type, start_date, end_date, status, reason, created_at
FROM leave_requests
WHERE user_id = auth.uid()
ORDER BY created_at DESC;

-- 3.2 Create leave request
INSERT INTO leave_requests (user_id, employee_id, employee_name, type, start_date, end_date, reason, status)
VALUES (auth.uid(), '<employee_id>', 'John Doe', 'annual', '2024-03-01', '2024-03-05', 'Family vacation', 'pending');

-- 3.3 Update leave request status (approve/reject)
UPDATE leave_requests
SET status = 'approved'
WHERE id = '<request_id>' AND user_id = auth.uid();

-- 3.4 Delete leave request
DELETE FROM leave_requests
WHERE id = '<request_id>' AND user_id = auth.uid();

-- 3.5 Leave requests by status
SELECT status, COUNT(*) AS count
FROM leave_requests
WHERE user_id = auth.uid()
GROUP BY status;

-- 3.6 Leave requests by type
SELECT type, COUNT(*) AS count
FROM leave_requests
WHERE user_id = auth.uid()
GROUP BY type
ORDER BY count DESC;

-- 3.7 Leave requests for a specific employee
SELECT * FROM leave_requests
WHERE user_id = auth.uid() AND employee_id = '<employee_id>'
ORDER BY start_date DESC;

-- 3.8 Pending leave requests
SELECT * FROM leave_requests
WHERE user_id = auth.uid() AND status = 'pending'
ORDER BY created_at ASC;

-- 3.9 Leave days calculation per employee
SELECT
  employee_name,
  type,
  SUM(end_date - start_date + 1) AS total_days
FROM leave_requests
WHERE user_id = auth.uid() AND status = 'approved'
GROUP BY employee_name, type
ORDER BY employee_name, type;


-- ************************************************************
-- 4. DOCUMENTS MODULE
-- ************************************************************

-- 4.1 Get all documents
SELECT id, name, type, registered_date, expiry_date, file_url, created_at
FROM documents
WHERE user_id = auth.uid()
ORDER BY expiry_date ASC;

-- 4.2 Insert new document
INSERT INTO documents (user_id, name, type, registered_date, expiry_date, file_url)
VALUES (auth.uid(), 'Work Permit', 'permit', '2024-01-01', '2025-01-01', NULL);

-- 4.3 Update document
UPDATE documents
SET name = 'Work Permit Renewed', expiry_date = '2026-01-01'
WHERE id = '<document_id>' AND user_id = auth.uid();

-- 4.4 Delete document
DELETE FROM documents
WHERE id = '<document_id>' AND user_id = auth.uid();

-- 4.5 Get expiring documents (uses database function)
SELECT * FROM get_expiring_documents(10); -- documents expiring within 10 days

-- 4.6 Document summary statistics
SELECT
  COUNT(*) AS total_documents,
  COUNT(*) FILTER (WHERE expiry_date > CURRENT_DATE + INTERVAL '30 days') AS valid,
  COUNT(*) FILTER (WHERE expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days') AS expiring_soon,
  COUNT(*) FILTER (WHERE expiry_date < CURRENT_DATE) AS expired
FROM documents
WHERE user_id = auth.uid();

-- 4.7 Documents by type
SELECT type, COUNT(*) AS count
FROM documents
WHERE user_id = auth.uid()
GROUP BY type
ORDER BY count DESC;

-- 4.8 Search documents
SELECT * FROM documents
WHERE user_id = auth.uid()
  AND (name ILIKE '%search%' OR type ILIKE '%search%')
ORDER BY expiry_date ASC;


-- ************************************************************
-- 5. TASKS MODULE
-- ************************************************************

-- 5.1 Get all tasks
SELECT id, title, description, category, priority, completed, assigned_to, due_date, created_at
FROM tasks
WHERE user_id = auth.uid()
ORDER BY created_at DESC;

-- 5.2 Create task
INSERT INTO tasks (user_id, title, description, category, priority, assigned_to, due_date)
VALUES (auth.uid(), 'Complete report', 'Finish quarterly report', 'general', 'high', 'John Doe', '2024-03-15');

-- 5.3 Update task
UPDATE tasks
SET title = 'Updated title', priority = 'high', completed = false
WHERE id = '<task_id>' AND user_id = auth.uid();

-- 5.4 Toggle task completion
UPDATE tasks
SET completed = NOT completed
WHERE id = '<task_id>' AND user_id = auth.uid();

-- 5.5 Delete task
DELETE FROM tasks
WHERE id = '<task_id>' AND user_id = auth.uid();

-- 5.6 Task summary statistics
SELECT
  COUNT(*) AS total_tasks,
  COUNT(*) FILTER (WHERE completed = true) AS completed_tasks,
  COUNT(*) FILTER (WHERE completed = false) AS pending_tasks,
  COUNT(*) FILTER (WHERE due_date < CURRENT_DATE AND completed = false) AS overdue_tasks,
  ROUND(
    (COUNT(*) FILTER (WHERE completed = true)::numeric / NULLIF(COUNT(*), 0)) * 100, 1
  ) AS completion_rate_pct
FROM tasks
WHERE user_id = auth.uid();

-- 5.7 Tasks by priority
SELECT priority, COUNT(*) AS count,
  COUNT(*) FILTER (WHERE completed = true) AS done
FROM tasks
WHERE user_id = auth.uid()
GROUP BY priority;

-- 5.8 Tasks by category
SELECT category, COUNT(*) AS count
FROM tasks
WHERE user_id = auth.uid()
GROUP BY category
ORDER BY count DESC;

-- 5.9 Overdue incomplete tasks
SELECT * FROM tasks
WHERE user_id = auth.uid()
  AND completed = false
  AND due_date < CURRENT_DATE
ORDER BY due_date ASC;


-- ************************************************************
-- 6. POS / PRODUCTS MODULE
-- ************************************************************

-- 6.1 Get all products
SELECT id, name, sku, category, price, stock, created_at
FROM products
WHERE user_id = auth.uid()
ORDER BY name ASC;

-- 6.2 Insert new product
INSERT INTO products (user_id, name, sku, category, price, stock)
VALUES (auth.uid(), 'Widget A', 'SKU-001', 'Electronics', 150.00, 100);

-- 6.3 Update product
UPDATE products
SET name = 'Widget A v2', price = 175.00, stock = 80
WHERE id = '<product_id>' AND user_id = auth.uid();

-- 6.4 Delete product
DELETE FROM products
WHERE id = '<product_id>' AND user_id = auth.uid();

-- 6.5 Update stock (increment/decrement)
UPDATE products
SET stock = stock - 5
WHERE id = '<product_id>' AND user_id = auth.uid();

-- 6.6 Product inventory summary
SELECT
  COUNT(*) AS total_products,
  SUM(stock) AS total_stock_units,
  SUM(price * stock) AS total_inventory_value_maloti,
  COUNT(*) FILTER (WHERE stock = 0) AS out_of_stock,
  COUNT(*) FILTER (WHERE stock > 0 AND stock <= 10) AS low_stock
FROM products
WHERE user_id = auth.uid();

-- 6.7 Products by category
SELECT category, COUNT(*) AS count, SUM(stock) AS total_stock, SUM(price * stock) AS category_value
FROM products
WHERE user_id = auth.uid()
GROUP BY category
ORDER BY category_value DESC;

-- 6.8 Low stock alert (stock <= 10)
SELECT name, sku, stock, price
FROM products
WHERE user_id = auth.uid() AND stock <= 10
ORDER BY stock ASC;

-- 6.9 Search products
SELECT * FROM products
WHERE user_id = auth.uid()
  AND (name ILIKE '%search%' OR sku ILIKE '%search%' OR category ILIKE '%search%')
ORDER BY name ASC;


-- ************************************************************
-- 7. ANNOUNCEMENTS MODULE
-- ************************************************************

-- 7.1 Get all announcements
SELECT id, title, content, priority, created_at
FROM announcements
WHERE user_id = auth.uid()
ORDER BY created_at DESC;

-- 7.2 Create announcement
INSERT INTO announcements (user_id, title, content, priority)
VALUES (auth.uid(), 'Office Closure', 'Office will be closed on Friday.', 'high');

-- 7.3 Update announcement
UPDATE announcements
SET title = 'Updated Title', content = 'Updated content', priority = 'normal'
WHERE id = '<announcement_id>' AND user_id = auth.uid();

-- 7.4 Delete announcement
DELETE FROM announcements
WHERE id = '<announcement_id>' AND user_id = auth.uid();

-- 7.5 Announcements by priority
SELECT priority, COUNT(*) AS count
FROM announcements
WHERE user_id = auth.uid()
GROUP BY priority;


-- ************************************************************
-- 8. PROFILES MODULE
-- ************************************************************

-- 8.1 Get current user profile
SELECT id, user_id, display_name, email, avatar_url, created_at, updated_at
FROM profiles
WHERE user_id = auth.uid();

-- 8.2 Update profile
UPDATE profiles
SET display_name = 'New Name', avatar_url = 'https://example.com/avatar.jpg'
WHERE user_id = auth.uid();


-- ************************************************************
-- 9. PAYROLL QUERIES (derived from employees table)
-- ************************************************************

-- 9.1 Monthly payroll summary
SELECT
  department,
  COUNT(*) AS headcount,
  SUM(salary) AS department_payroll_maloti,
  ROUND(AVG(salary), 2) AS avg_salary_maloti
FROM employees
WHERE user_id = auth.uid()
GROUP BY department
ORDER BY department_payroll_maloti DESC;

-- 9.2 Total payroll cost
SELECT SUM(salary) AS total_monthly_payroll_maloti
FROM employees
WHERE user_id = auth.uid();

-- 9.3 Salary distribution ranges (in Maloti)
SELECT
  CASE
    WHEN salary < 5000 THEN 'Under M5,000'
    WHEN salary BETWEEN 5000 AND 10000 THEN 'M5,000 - M10,000'
    WHEN salary BETWEEN 10001 AND 20000 THEN 'M10,001 - M20,000'
    WHEN salary BETWEEN 20001 AND 50000 THEN 'M20,001 - M50,000'
    ELSE 'Over M50,000'
  END AS salary_range,
  COUNT(*) AS employee_count
FROM employees
WHERE user_id = auth.uid()
GROUP BY salary_range
ORDER BY MIN(salary);


-- ************************************************************
-- 10. CROSS-MODULE DASHBOARD QUERIES
-- ************************************************************

-- 10.1 Dashboard KPI overview
SELECT
  (SELECT COUNT(*) FROM employees WHERE user_id = auth.uid()) AS total_employees,
  (SELECT SUM(salary) FROM employees WHERE user_id = auth.uid()) AS monthly_payroll_maloti,
  (SELECT COUNT(*) FROM tasks WHERE user_id = auth.uid() AND completed = false) AS pending_tasks,
  (SELECT COUNT(*) FROM documents WHERE user_id = auth.uid() AND expiry_date < CURRENT_DATE) AS expired_documents,
  (SELECT COUNT(*) FROM leave_requests WHERE user_id = auth.uid() AND status = 'pending') AS pending_leaves,
  (SELECT COUNT(*) FROM announcements WHERE user_id = auth.uid()) AS total_announcements;

-- 10.2 Recent activity feed
(SELECT 'employee' AS type, name AS title, created_at FROM employees WHERE user_id = auth.uid() ORDER BY created_at DESC LIMIT 5)
UNION ALL
(SELECT 'task' AS type, title, created_at FROM tasks WHERE user_id = auth.uid() ORDER BY created_at DESC LIMIT 5)
UNION ALL
(SELECT 'document' AS type, name AS title, created_at FROM documents WHERE user_id = auth.uid() ORDER BY created_at DESC LIMIT 5)
UNION ALL
(SELECT 'announcement' AS type, title, created_at FROM announcements WHERE user_id = auth.uid() ORDER BY created_at DESC LIMIT 5)
ORDER BY created_at DESC
LIMIT 20;


-- ************************************************************
-- 11. EXISTING DATABASE FUNCTIONS REFERENCE
-- ************************************************************

-- 11.1 get_attendance_report(p_user_id, p_employee_id, p_start_date, p_end_date)
-- Returns: days_present, days_absent, days_leave, days_holiday, days_half_day, total_records

-- 11.2 get_expiring_documents(days_ahead DEFAULT 10)
-- Returns: id, name, type, expiry_date, user_id

-- 11.3 handle_new_user() - Trigger function
-- Auto-creates profile on new auth.users signup

-- 11.4 update_updated_at_column() - Trigger function
-- Auto-updates updated_at timestamp on row modification


-- ============================================================
-- END OF QUERY REFERENCE
-- ============================================================
